// Seed test for the project's test suite (see issue #25).
//
// Approach: Node's built-in test runner (`node:test` + `node:assert`) against
// the *compiled* output — zero new runtime/dev dependencies. Tests live in
// `src/test/` so `tsc` (rootDir: src) emits them to `out/test/`, then the
// `test` script runs `node --test out/test/*.test.js` — a shell-expanded glob,
// so it works on Node 20 too (node's own glob support only landed in 21).
//
// Only pure, dependency-free modules belong here — anything importing the
// `vscode` API needs the heavier @vscode/test-electron harness instead. This
// one file is intentionally a single illustrative example; follow the same
// pattern to cover aggregation, quota-window handling, and i18n next.

import { EventEmitter } from 'node:events';
import * as https from 'node:https';
import { test } from 'node:test';
import * as assert from 'node:assert/strict';

import {
  calculateCostBreakdown,
  calculateCostFromPricing,
  fetchLatestPricing,
  getExactModelPricing,
  getModelPricing,
  getModelRatesPerMillion,
  setPricingBackend,
} from '../pricing';
import { calculateCostFromTokens } from './helpers/costTotal';

test('calculateCostFromTokens prices a known model from its per-token rates', () => {
  // Opus current tier: $5 / $25 / $6.25 / $0.50 per million in/out/write/read.
  const cost = calculateCostFromTokens(
    {
      input_tokens: 1_000_000,
      output_tokens: 1_000_000,
      cache_creation_input_tokens: 1_000_000,
      cache_read_input_tokens: 1_000_000,
    },
    'claude-opus-4-8'
  );

  // 5 + 25 + 6.25 + 0.5 = 36.75. Use a tolerance — per-token rates are floats.
  assert.ok(Math.abs(cost - 36.75) < 1e-9, `expected ~36.75, got ${cost}`);
});

test('cache-write pricing bills 1-hour writes at 2x input, 5-minute at 1.25x', () => {
  // Opus current tier: base input $5/MTok, so a 5m write is $6.25/MTok and a
  // 1h write is $10/MTok. Split 1M tokens evenly across the two TTLs.
  const breakdown = calculateCostBreakdown(
    {
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_input_tokens: 1_000_000,
      cache_read_input_tokens: 0,
      cache_creation: {
        ephemeral_1h_input_tokens: 500_000,
        ephemeral_5m_input_tokens: 500_000,
      },
    },
    'claude-opus-4-8'
  );
  // 0.5M * 10 + 0.5M * 6.25 = 5 + 3.125 = 8.125 (vs 6.25 if lumped at 5m).
  assert.ok(Math.abs(breakdown.cacheWrite - 8.125) < 1e-9, `expected ~8.125, got ${breakdown.cacheWrite}`);
});

test('cache-write pricing falls back to the 5-minute rate when no TTL split is present', () => {
  // Backward-compatible: a record with only the flat cache_creation_input_tokens
  // (older logs / proxies) is billed entirely at the 5-minute rate.
  const breakdown = calculateCostBreakdown(
    {
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_input_tokens: 1_000_000,
      cache_read_input_tokens: 0,
    },
    'claude-opus-4-8'
  );
  assert.ok(Math.abs(breakdown.cacheWrite - 6.25) < 1e-9, `expected ~6.25, got ${breakdown.cacheWrite}`);
});

test('getModelPricing resolves Opus 5 from the exact table, long-context variant included', () => {
  for (const model of ['claude-opus-5', 'claude-opus-5[1m]']) {
    const pricing = getModelPricing(model);
    assert.ok(pricing, `expected pricing for ${model}, got null`);
    assert.equal(pricing!.input_cost_per_token, 5 / 1_000_000, model);
    assert.equal(pricing!.output_cost_per_token, 25 / 1_000_000, model);
  }
});

test('getModelPricing falls back to the right family for an unknown snapshot', () => {
  // An unreleased Opus snapshot isn't in the exact table; it should still
  // resolve to the current Opus tier ($5/MTok input) rather than a wrong rate.
  const pricing = getModelPricing('claude-opus-4-9-20990101');
  assert.ok(pricing, 'expected a fallback pricing object, got null');
  assert.equal(pricing!.input_cost_per_token, 5 / 1_000_000);
});

test('Sonnet 5 keeps $2/$10 after the cancelled 2026-09-01 increase', () => {
  const usage = { input_tokens: 1_000_000, output_tokens: 1_000_000 };
  for (const day of ['2026-07-15', '2026-09-01', '2026-12-29']) {
    const cost = calculateCostFromTokens(usage, 'claude-sonnet-5', Date.parse(`${day}T00:00:00Z`));
    assert.ok(Math.abs(cost - 12) < 1e-9, `${day}: expected ~12, got ${cost}`);
  }
});

test('fast mode swaps Opus 4.8 to its premium $10/$50 tier', () => {
  const usage = { input_tokens: 1_000_000, output_tokens: 1_000_000, speed: 'fast' };
  const fast = calculateCostFromTokens(usage, 'claude-opus-4-8');
  // 10 + 50 = 60 vs standard 5 + 25 = 30.
  assert.ok(Math.abs(fast - 60) < 1e-9, `expected ~60, got ${fast}`);
  // Unknown-fast-tier models keep standard rates (no fabricated premium).
  const noFastTier = calculateCostFromTokens(
    { input_tokens: 1_000_000, output_tokens: 0, speed: 'fast' },
    'claude-haiku-4-5'
  );
  assert.ok(Math.abs(noFastTier - 1) < 1e-9, `expected ~1, got ${noFastTier}`);
});

test('fast mode bills each current model at its published premium', () => {
  const usage = {
    input_tokens: 1_000_000, output_tokens: 1_000_000, cache_read_input_tokens: 1_000_000, speed: 'fast',
  };
  for (const [model, input, output, cacheRead] of [
    ['claude-fable-5-2', 16, 80, 0.4],
    ['claude-mythos-5-2', 16, 80, 0.4],
    ['claude-opus-5-6', 8, 40, 0.4],
    ['claude-opus-5-6[1m]', 8, 40, 0.4],
    ['claude-opus-5-5', 8, 40, 0.4],
    ['claude-opus-5', 10, 50, 1],
    ['claude-opus-4-7', 30, 150, 3],
  ] as const) {
    const cost = calculateCostBreakdown(usage, model);
    for (const [actual, expected] of [[cost.input, input], [cost.output, output], [cost.cacheRead, cacheRead]]) {
      assert.ok(Math.abs(actual - expected) < 1e-9, `${model}: expected ${expected}, got ${actual}`);
    }
  }
});

test('Haiku 5.5 bills the whole request 5x once its prompt passes 100K tokens', () => {
  const at = (usage: Parameters<typeof calculateCostFromTokens>[0]) =>
    calculateCostFromTokens(usage, 'claude-haiku-5-5');
  const near = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 1e-12, `expected ${expected}, got ${actual}`);

  near(at({ input_tokens: 100_000, output_tokens: 1_000 }), 0.01 + 0.0005);
  near(at({ input_tokens: 100_001, output_tokens: 1_000 }), 5 * (0.0100001 + 0.0005));
  near(at({ input_tokens: 1_000, output_tokens: 0, cache_read_input_tokens: 100_000 }), 5 * (0.0001 + 0.001));
  near(at({ input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0,
    cache_creation: { ephemeral_1h_input_tokens: 100_001 } }), 5 * 0.0200002);
  near(at({ input_tokens: 1_000, output_tokens: 1_000_000 }), 0.0001 + 0.5);

  const usage = { input_tokens: 200_000, output_tokens: 1_000 };
  near(calculateCostFromPricing(usage, getExactModelPricing('claude-haiku-5-5')!), at(usage));
  near(calculateCostFromTokens(usage, 'claude-haiku-4-5'), 0.2 + 0.005);
  assert.equal(getModelRatesPerMillion('claude-haiku-5-5')!.over100kMultiplier, 5);
  assert.equal('over100kMultiplier' in getModelRatesPerMillion('claude-haiku-4-5')!, false);
  setPricingBackend('aws-bedrock-in-region');
  try {
    near(at(usage), 5 * 1.1 * (0.02 + 0.0005));
  } finally {
    setPricingBackend('anthropic');
  }
});

test('inference_geo "us" applies the 1.1x multiplier to every component', () => {
  const base = calculateCostFromTokens(
    { input_tokens: 1_000_000, output_tokens: 1_000_000, inference_geo: 'global' },
    'claude-opus-4-8'
  );
  const us = calculateCostFromTokens(
    { input_tokens: 1_000_000, output_tokens: 1_000_000, inference_geo: 'us' },
    'claude-opus-4-8'
  );
  assert.ok(Math.abs(us - base * 1.1) < 1e-9, `expected ${base * 1.1}, got ${us}`);
});

test('Fable 5.1 uses its reduced cache-read rate without changing Fable 5 history', () => {
  for (const model of ['claude-fable-5-1', 'claude-mythos-5-1', 'claude-fable-5-1[1m]']) {
    const pricing = getModelPricing(model);
    assert.ok(pricing, `expected pricing for ${model}, got null`);
    assert.equal(pricing!.input_cost_per_token, 10 / 1_000_000, model);
    assert.equal(pricing!.output_cost_per_token, 50 / 1_000_000, model);
    assert.equal(pricing!.cache_creation_input_token_cost, 12.5 / 1_000_000, model);
    assert.equal(pricing!.cache_creation_1h_input_token_cost, 20 / 1_000_000, model);
    assert.equal(pricing!.cache_read_input_token_cost, 0.25 / 1_000_000, model);
  }

  assert.equal(
    getModelPricing('claude-fable-5')!.cache_read_input_token_cost,
    1 / 1_000_000,
    'historical Fable 5 cache reads keep their original price',
  );
});

test('GPT-6 Astra uses official Standard short-context rates', () => {
  for (const model of ['gpt-6-astra', 'openai/gpt-6-astra']) {
    const pricing = getModelPricing(model);
    assert.ok(pricing, `expected pricing for ${model}, got null`);
    assert.equal(pricing!.input_cost_per_token, 10 / 1_000_000, model);
    assert.equal(pricing!.output_cost_per_token, 50 / 1_000_000, model);
    assert.equal(pricing!.cache_creation_input_token_cost, 12.5 / 1_000_000, model);
    assert.equal(pricing!.cache_read_input_token_cost, 1 / 1_000_000, model);
  }
});

test('AWS Bedrock mode prices Claude 5 models with in-region rates', () => {
  setPricingBackend('aws-bedrock-in-region');
  try {
    for (const model of [
      'claude-sonnet-5',
      'us.anthropic.claude-sonnet-5-v1:0',
      'claude-sonnet-5[1m]',
    ]) {
      const pricing = getModelPricing(model);
      assert.ok(pricing, `expected Bedrock pricing for ${model}, got null`);
      assert.equal(pricing!.input_cost_per_token, 3.3 / 1_000_000, model);
      assert.equal(pricing!.output_cost_per_token, 16.5 / 1_000_000, model);
      assert.equal(pricing!.cache_creation_input_token_cost, 4.125 / 1_000_000, model);
      assert.equal(pricing!.cache_creation_1h_input_token_cost, 6.6 / 1_000_000, model);
      assert.equal(pricing!.cache_read_input_token_cost, 0.33 / 1_000_000, model);
    }

    const cost = calculateCostFromTokens(
      {
        input_tokens: 1_000_000,
        output_tokens: 1_000_000,
        cache_creation_input_tokens: 1_000_000,
        cache_read_input_tokens: 1_000_000,
      },
      'claude-sonnet-5',
    );
    assert.ok(Math.abs(cost - 24.255) < 1e-9, `expected ~24.255, got ${cost}`);
  } finally {
    setPricingBackend('anthropic');
  }
});

test('AWS Bedrock mode prices Claude Opus 4.5-4.8 with in-region rates', () => {
  setPricingBackend('aws-bedrock-in-region');
  try {
    for (const model of [
      'claude-opus-4-8',
      'claude-opus-4-7',
      'claude-opus-4-6',
      'claude-opus-4-5-20251101',
      'us.anthropic.claude-opus-4-8-v1:0',
    ]) {
      const pricing = getModelPricing(model);
      assert.ok(pricing, `expected Bedrock pricing for ${model}, got null`);
      assert.equal(pricing!.input_cost_per_token, 5.5 / 1_000_000, model);
      assert.equal(pricing!.output_cost_per_token, 27.5 / 1_000_000, model);
      assert.equal(pricing!.cache_creation_input_token_cost, 6.875 / 1_000_000, model);
      assert.equal(pricing!.cache_creation_1h_input_token_cost, 11 / 1_000_000, model);
      assert.equal(pricing!.cache_read_input_token_cost, 0.55 / 1_000_000, model);
    }
  } finally {
    setPricingBackend('anthropic');
  }
});

test('AWS Bedrock mode prices Claude Sonnet 4.5 and 4.6 with in-region rates', () => {
  setPricingBackend('aws-bedrock-in-region');
  try {
    for (const model of [
      'claude-sonnet-4-6',
      'claude-sonnet-4-5-20250929',
      'claude-sonnet-4-5',
      'us.anthropic.claude-sonnet-4-6-v1:0',
      'us.anthropic.claude-sonnet-4-5-20250929-v1:0',
      'claude-sonnet-4.5',
      'claude_sonnet_4_5',
    ]) {
      const pricing = getModelPricing(model);
      assert.ok(pricing, `expected Bedrock pricing for ${model}, got null`);
      assert.equal(pricing!.input_cost_per_token, 3.3 / 1_000_000, model);
      assert.equal(pricing!.output_cost_per_token, 16.5 / 1_000_000, model);
      assert.equal(pricing!.cache_creation_input_token_cost, 4.125 / 1_000_000, model);
      assert.equal(pricing!.cache_creation_1h_input_token_cost, 6.6 / 1_000_000, model);
      assert.equal(pricing!.cache_read_input_token_cost, 0.33 / 1_000_000, model);
    }

    const cost = calculateCostFromTokens(
      {
        input_tokens: 1_000_000,
        output_tokens: 1_000_000,
        cache_creation_input_tokens: 1_000_000,
        cache_read_input_tokens: 1_000_000,
      },
      'claude-sonnet-4-5-20250929',
    );
    assert.ok(Math.abs(cost - 24.255) < 1e-9, `expected ~24.255, got ${cost}`);
  } finally {
    setPricingBackend('anthropic');
  }
});

test('Claude Sonnet 4.5 switches between direct and Bedrock rates for the same model id', () => {
  const model = 'claude-sonnet-4-5-20250929';

  setPricingBackend('anthropic');
  const direct = getModelPricing(model);
  assert.ok(direct);
  assert.equal(direct.input_cost_per_token, 3 / 1_000_000);
  assert.equal(direct.output_cost_per_token, 15 / 1_000_000);

  setPricingBackend('aws-bedrock-in-region');
  try {
    const bedrock = getModelPricing(model);
    assert.ok(bedrock);
    assert.equal(bedrock.input_cost_per_token, 3.3 / 1_000_000);
    assert.equal(bedrock.output_cost_per_token, 16.5 / 1_000_000);
  } finally {
    setPricingBackend('anthropic');
  }
});

test('an unknown model is reported once, not once per priced record', () => {
  const warnings: unknown[][] = [];
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args); };
  try {
    for (let index = 0; index < 3; index += 1) {
      assert.ok(getModelPricing('claude-opus-99-test-once'));
      assert.ok(getModelPricing('unlabelled-model-test-once'));
    }
  } finally {
    console.warn = originalWarn;
  }
  assert.deepEqual(warnings, [
    ['Unknown model: claude-opus-99-test-once, using Opus (current tier) pricing as fallback'],
    ['Unknown model: unlabelled-model-test-once, using Sonnet pricing as fallback'],
  ]);
});

const LAST_BEFORE_CUT_MS = Date.parse('2026-10-06T23:59:59Z');
const CACHE_CUT_MS = Date.parse('2026-10-07T00:00:00Z');
const cacheRead = (label: string, atMs?: number) =>
  Math.round(getModelPricing(label, atMs)!.cache_read_input_token_cost! * 1e9) / 1e3;

test('Sonnet 5.5 cache reads follow the 2026-10-07 price cut for every label form', () => {
  const labels = [
    'claude-sonnet-5-5',
    'claude-sonnet-5-5[1m]',
    'sonnet-5-5',
    'claude-sonnet-5.5',
    'anthropic/claude-sonnet-5.5',
    'claude-sonnet-5-5-latest',
    'anthropic/claude-sonnet-5-5',
    'openrouter/anthropic/claude-sonnet-5-5',
    'claude-sonnet-5-5@20260928',
    'us.anthropic.claude-sonnet-5-5-v1:0',
  ];
  for (const label of labels) {
    assert.equal(cacheRead(label, LAST_BEFORE_CUT_MS), 0.2, label);
    assert.equal(cacheRead(label, CACHE_CUT_MS), 0.1, label);
    assert.equal(cacheRead(label), 0.1, label);
  }
  assert.equal(getExactModelPricing('claude-sonnet-5-5', LAST_BEFORE_CUT_MS)!.cache_read_input_token_cost, 0.2 / 1_000_000);
  assert.equal(getExactModelPricing('claude-sonnet-5-5', CACHE_CUT_MS)!.cache_read_input_token_cost, 0.1 / 1_000_000);
  for (const label of ['claude-sonnet-5', 'claude-sonnet-5-6']) {
    assert.equal(cacheRead(label, LAST_BEFORE_CUT_MS), cacheRead(label, CACHE_CUT_MS), label);
  }
  setPricingBackend('aws-bedrock-in-region');
  try {
    for (const label of labels) {
      assert.equal(cacheRead(label, LAST_BEFORE_CUT_MS), 0.22, label);
      assert.equal(cacheRead(label, CACHE_CUT_MS), 0.11, label);
    }
  } finally {
    setPricingBackend('anthropic');
  }
});

// Keep last: LiteLLM overrides are module state for the rest of this file.
test('a LiteLLM override cannot reprice Sonnet 5.5 usage from before the cache cut', async (context) => {
  class Response extends EventEmitter { statusCode = 200; headers = {}; setEncoding() {} resume() {} destroy() {} }
  class Request extends EventEmitter { destroy() {} }
  const response = new Response();
  context.mock.method(https, 'get', (_url: unknown, _options: unknown, callback: (r: Response) => void) => {
    queueMicrotask(() => callback(response));
    return new Request();
  });
  const fetched = fetchLatestPricing();
  await Promise.resolve();
  response.emit('data', JSON.stringify({
    'claude-sonnet-5-5': { input_cost_per_token: 7 / 1_000_000, cache_read_input_token_cost: 6 / 1_000_000 },
    'claude-opus-5': { input_cost_per_token: 9 / 1_000_000 },
    'claude-haiku-5-5': { input_cost_per_token: 1 / 1_000_000 },
    'openrouter/anthropic/claude-haiku-5-5': { input_cost_per_token: 1 / 1_000_000 },
  }));
  response.emit('end');
  await fetched;

  assert.equal(cacheRead('claude-sonnet-5-5', LAST_BEFORE_CUT_MS), 0.2);
  assert.equal(cacheRead('claude-sonnet-5-5', CACHE_CUT_MS), 6, 'overrides apply after the cut');
  assert.equal(getModelPricing('claude-opus-5')!.input_cost_per_token, 9 / 1_000_000, 'other overrides still apply');
  for (const model of ['claude-haiku-5-5', 'openrouter/anthropic/claude-haiku-5-5']) {
    for (const [prompt, expected] of [[100_000, 0.1], [200_000, 1]]) {
      const cost = calculateCostFromTokens({ input_tokens: prompt, output_tokens: 0 }, model);
      assert.ok(Math.abs(cost - expected) < 1e-9, `${model} ${prompt}: expected ${expected}, got ${cost}`);
    }
  }
});
