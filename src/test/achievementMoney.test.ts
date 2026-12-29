import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  getAchievementMoneyPricebook,
  normalizeAchievementMoneyModel,
  priceAchievementModelBucket,
  type AchievementMoneyModelBucket,
} from '../achievementMoney';
import { getModelPricing, setPricingBackend } from '../pricing';
import { isPublishedAchievementReferencePricebook } from '../achievementReferenceBooks';

const backend = 'anthropic' as const;
const claude = (model: string | undefined, usage: {
  input_tokens: number; output_tokens: number;
  cache_read_input_tokens?: number; cache_creation_input_tokens?: number;
  cache_creation?: { ephemeral_5m_input_tokens?: number; ephemeral_1h_input_tokens?: number };
}): AchievementMoneyModelBucket => ({ provider: 'claude', model, usage });
const codex = (model = 'gpt-6.1-sol', inputTotal = 100, cachedInput = 20,
  outputTotal = 10, reasoningOutput = 5): AchievementMoneyModelBucket => ({
  provider: 'codex', model, tokens: { inputTotal, cachedInput, outputTotal, reasoningOutput },
});

test('frozen reference versions include backend and cannot follow dashboard mutations', () => {
  const book = getAchievementMoneyPricebook(backend);
  const aws = getAchievementMoneyPricebook('aws-bedrock-in-region');
  assert.notEqual(book.version, aws.version);
  assert.equal(book.referenceDate, '2026-11-30');
  assert.equal(book.backend, backend);
  assert.ok(Object.isFrozen(book) && Object.isFrozen(book.prices));
  assert.ok(Object.isFrozen(book.prices['claude-opus-5-5']));
  assert.ok(Object.isFrozen(book.aliases));
  assert.throws(() => { (book.prices['claude-opus-5-5'] as any).input = '999'; }, TypeError);
  const bucket = claude('claude-opus-5-5', { input_tokens: 100, output_tokens: 0 });
  const rate = getModelPricing('claude-opus-5-5')!;
  const original = rate.input_cost_per_token;
  try {
    rate.input_cost_per_token = 999; // Existing mutable dashboard table must be isolated.
    setPricingBackend('aws-bedrock-in-region');
    assert.equal(priceAchievementModelBucket(bucket, backend).microUsd, 400);
    assert.equal(priceAchievementModelBucket(bucket, 'aws-bedrock-in-region').microUsd, 440);
    assert.equal(getAchievementMoneyPricebook(backend), book);
  } finally {
    rate.input_cost_per_token = original;
    setPricingBackend(backend);
  }
});

test('December Codex reference prices GPT-6.3 Astra once per token and keeps other books separate', () => {
  const book = getAchievementMoneyPricebook('openai');
  assert.equal(book.version, 'api-reference-2026-12-openai-v1');
  assert.equal(isPublishedAchievementReferencePricebook('codex', book.version), true);
  assert.equal(isPublishedAchievementReferencePricebook('claude', book.version), false);
  assert.equal(book.referenceDate, '2026-12-13');
  assert.deepEqual(book.prices['gpt-6.3-astra'], { input: '8', cacheRead: '0.4', output: '40' });
  assert.ok(Object.isFrozen(book.prices['gpt-6.3-astra']));
  for (const id of ['gpt-6.3-astra', 'openai/gpt-6.3-astra']) {
    const bucket = codex(id, 2_000_000, 1_000_000, 1_000_000, 750_000);
    const result = priceAchievementModelBucket(bucket, 'openai');
    assert.equal(result.canonicalModel, 'gpt-6.3-astra');
    assert.equal(result.microUsd, 48_400_000);
    assert.equal(result.pricedTokens, 3_000_000);
    for (const [other, expectedVersion] of [
      ['anthropic', 'api-reference-2026-11-anthropic-v1'],
      ['aws-bedrock-in-region', 'api-reference-2026-11-aws-bedrock-in-region-v1'],
      ['google', 'api-reference-2026-12-google-v1'],
    ] as const) {
      const otherBook = getAchievementMoneyPricebook(other);
      assert.equal(otherBook.version, expectedVersion);
      assert.equal(otherBook.aliases[id], undefined);
      assert.equal(priceAchievementModelBucket(bucket, other).microUsd, null);
    }
  }
});

test('unverified Astra variants and provider prefixes cannot contribute to monetary achievements', () => {
  for (const id of ['gpt-6.3-astra-fast', 'gpt-6.3-astra-20261212', 'gpt-6.3-astra[1m]',
    'proxy/gpt-6.3-astra', 'openai/openai/gpt-6.3-astra', 'openai/gpt-6.3-astra\n']) {
    const result = priceAchievementModelBucket(codex(id), 'openai');
    assert.equal(result.reason, 'unknown-model', id);
    assert.equal(result.microUsd, null, id);
    assert.equal(result.pricedTokens, 0, id);
    assert.equal(result.totalTokens, 110, id);
  }
});

test('normalization uses only explicit aliases, preserving real generations', () => {
  assert.equal(normalizeAchievementMoneyModel('openai/gpt-6.1-sol'), 'gpt-6.1-sol');
  assert.equal(normalizeAchievementMoneyModel('anthropic/claude-opus-5-5'), 'claude-opus-5-5');
  assert.equal(normalizeAchievementMoneyModel('claude-mythos-5-1'), 'claude-fable-5-1');
  assert.equal(normalizeAchievementMoneyModel('claude-opus-4-5-20251101'), 'claude-opus-4-5');
  assert.notEqual(normalizeAchievementMoneyModel('gpt-6-sol'), normalizeAchievementMoneyModel('gpt-6.1-sol'));
  for (const model of ['my-gpt-6.1-sol', 'gpt-6.1-sol-custom', 'claude-sonnet-99',
    'claude-opus-5-5[anything]', 'claude-opus-5-5-20991231', 'sonnet',
    ' GPT-6.1-SOL ', '__proto__', 'constructor', undefined]) {
    assert.equal(normalizeAchievementMoneyModel(model), null, String(model));
  }
});

test('unknown and invented labels retain observed tokens without a money estimate', () => {
  for (const model of [undefined, '<unknown>', 'my-claude-sonnet-5-5']) {
    const result = priceAchievementModelBucket(claude(model, {
      input_tokens: 2, output_tokens: 3, cache_read_input_tokens: 4,
      cache_creation_input_tokens: 5,
      cache_creation: { ephemeral_5m_input_tokens: 5 },
    }), backend);
    assert.equal(result.totalTokens, 14);
    assert.equal(result.pricedTokens, 0);
    assert.equal(result.microUsd, null);
    assert.equal(result.reason, 'unknown-model');
  }
});

test('Claude prices four independent buckets and each explicitly known write TTL', () => {
  const result = priceAchievementModelBucket(claude('claude-opus-4-8', {
    input_tokens: 1_000_000, output_tokens: 1_000_000, cache_read_input_tokens: 1_000_000,
    cache_creation_input_tokens: 1_000_000,
    cache_creation: { ephemeral_5m_input_tokens: 500_000, ephemeral_1h_input_tokens: 500_000 },
  }), backend);
  assert.equal(result.microUsd, 38_625_000);
  assert.equal(result.pricedTokens, 4_000_000);
  assert.equal(result.reason, null);
  const splitOnly = priceAchievementModelBucket(claude('claude-opus-5-5', {
    input_tokens: 0, output_tokens: 0, cache_creation: { ephemeral_1h_input_tokens: 100 },
  }), backend);
  assert.equal(splitOnly.totalTokens, 100);
  assert.equal(splitOnly.microUsd, 800);
});

test('missing or inconsistent aggregate TTL evidence is pending rather than defaulting to 5m', () => {
  for (const cache_creation of [undefined, { ephemeral_5m_input_tokens: 4 },
    { ephemeral_5m_input_tokens: 11 }]) {
    const result = priceAchievementModelBucket(claude('claude-opus-5-5', {
      input_tokens: 2, output_tokens: 3, cache_creation_input_tokens: 10, cache_creation,
    }), backend);
    assert.equal(result.reason, 'incomplete-cache-ttl');
    assert.equal(result.pricedTokens, 0);
    assert.equal(result.microUsd, null);
    assert.ok(result.totalTokens >= 15);
  }
});

test('missing a nonzero cache rate excludes the entire model', () => {
  // OpenAI publishes cached reads but no independent Claude write TTL prices.
  const result = priceAchievementModelBucket(claude('gpt-6.1-sol', {
    input_tokens: 100, output_tokens: 10, cache_creation_input_tokens: 1,
    cache_creation: { ephemeral_5m_input_tokens: 1 },
  }), backend);
  assert.equal(result.reason, 'missing-rate');
  assert.equal(result.pricedTokens, 0);
  assert.equal(result.totalTokens, 111);
  assert.equal(result.microUsd, null);
});

test('Codex fresh plus cached plus output excludes reasoning from both cost and token total', () => {
  const result = priceAchievementModelBucket(codex(), backend);
  assert.equal(result.microUsd, 262); // 80*2 + 20*0.1 + 10*10
  assert.equal(result.totalTokens, 110);
  assert.equal(result.pricedTokens, 110);
  assert.equal(priceAchievementModelBucket(codex('gpt-6.1-sol', 100, 20, 10, 0), backend).microUsd, 262);
  assert.equal(priceAchievementModelBucket(codex('gpt-6-sol'), backend).microUsd, 264);
});

test('amount overflow never yields a usable rounded number', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const result = priceAchievementModelBucket(codex('gpt-6.1-sol', max, 0, 0, 0), backend);
  assert.equal(result.microUsd, null);
  assert.equal(result.reason, 'overflow');
  assert.equal(result.totalTokens, max);
  assert.equal(result.pricedTokens, 0);
});

test('invalid and overflowing token counters are rejected without silently clamping subsets', () => {
  for (const count of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => priceAchievementModelBucket(codex('gpt-6.1-sol', count), backend), RangeError);
  }
  assert.throws(() => priceAchievementModelBucket(codex('gpt-6.1-sol', 1, 2), backend), RangeError);
  assert.throws(() => priceAchievementModelBucket(codex('gpt-6.1-sol', 1, 0, 1, 2), backend), RangeError);
  assert.throws(() => priceAchievementModelBucket(codex('gpt-6.1-sol', Number.MAX_SAFE_INTEGER, 0, 1, 0), backend), RangeError);
});

test('unsupported backend models remain unpriced without an Anthropic fallback', () => {
  const bucket = claude('claude-fable-5-1', { input_tokens: 100, output_tokens: 10 });
  assert.equal(priceAchievementModelBucket(bucket, backend).microUsd, 1500);
  const result = priceAchievementModelBucket(bucket, 'aws-bedrock-in-region');
  assert.equal(result.totalTokens, 110);
  assert.equal(result.reason, 'missing-rate');
  assert.equal(result.microUsd, null);
  assert.throws(() => getAchievementMoneyPricebook('invented' as any), RangeError);
});

test('Nov 2026 models (GPT-6.2 Astra/Sol, GPT-6.1 Terra, GPT-5.4 mini/nano, Fable 5.2, Haiku 5.5, Gemini 3.6 Flash) use exact frozen rates and retain 2026-10 book compatibility', () => {
  assert.equal(isPublishedAchievementReferencePricebook('codex', 'api-reference-2026-10-openai-v1'), true);
  assert.equal(isPublishedAchievementReferencePricebook('codex', 'api-reference-2026-11-openai-v1'), true);
  assert.equal(isPublishedAchievementReferencePricebook('claude', 'api-reference-2026-10-anthropic-v1'), true);
  assert.equal(isPublishedAchievementReferencePricebook('claude', 'api-reference-2026-11-anthropic-v1'), true);
  assert.equal(isPublishedAchievementReferencePricebook('antigravity', 'api-reference-2026-11-google-v1'), true);

  assert.equal(priceAchievementModelBucket(codex('gpt-6.2-astra', 1_000_000, 500_000, 100_000, 0), 'openai').microUsd, 8_200_000);
  assert.equal(priceAchievementModelBucket(codex('gpt-6.2-sol', 1_000_000, 500_000, 100_000, 0), 'openai').microUsd, 2_050_000);
  assert.equal(priceAchievementModelBucket(codex('gpt-6.1-terra', 1_000_000, 500_000, 100_000, 0), 'openai').microUsd, 1_025_000);
  assert.equal(priceAchievementModelBucket(codex('gpt-5.4-mini', 1_000_000, 0, 100_000, 0), 'openai').microUsd, 1_200_000);
  assert.equal(priceAchievementModelBucket(codex('gpt-5.4-nano', 1_000_000, 0, 1_000_000, 0), 'openai').microUsd, 1_450_000);
  assert.equal(priceAchievementModelBucket(claude('claude-fable-5-2', { input_tokens: 1_000_000, output_tokens: 100_000 }), 'anthropic').microUsd, 12_000_000);
  assert.equal(priceAchievementModelBucket(claude('claude-haiku-5-5', { input_tokens: 1_000_000, output_tokens: 1_000_000 }), 'aws-bedrock-in-region').microUsd, 660_000);
  assert.equal(priceAchievementModelBucket({
    provider: 'antigravity', model: 'gemini-3.6-flash',
    tokens: { inputTotal: 1_000_000, cachedInput: 0, outputTotal: 100_000 },
  }, 'google').microUsd, 2_250_000);
});

test('December Google reference prices Gemini Helium, keeps November book readable, and isolates other books', () => {
  const book = getAchievementMoneyPricebook('google');
  assert.equal(book.version, 'api-reference-2026-12-google-v1');
  assert.equal(book.referenceDate, '2026-12-18');
  assert.equal(isPublishedAchievementReferencePricebook('antigravity', 'api-reference-2026-11-google-v1'), true);
  assert.equal(isPublishedAchievementReferencePricebook('antigravity', 'api-reference-2026-12-google-v1'), true);
  assert.equal(isPublishedAchievementReferencePricebook('claude', 'api-reference-2026-12-google-v1'), false);
  assert.equal(isPublishedAchievementReferencePricebook('codex', 'api-reference-2026-12-google-v1'), false);
  assert.deepEqual(book.prices['gemini-helium'], { input: '1.5', output: '7.5', cacheRead: '0.075' });
  assert.ok(Object.isFrozen(book.prices['gemini-helium']));

  for (const id of ['gemini-helium', 'google/gemini-helium']) {
    const bucket: AchievementMoneyModelBucket = {
      provider: 'antigravity',
      model: id,
      tokens: { inputTotal: 2_000_000, cachedInput: 1_000_000, outputTotal: 1_000_000, reasoningOutput: 500_000 },
    };
    const result = priceAchievementModelBucket(bucket, 'google');
    assert.equal(result.canonicalModel, 'gemini-helium', id);
    // 1M fresh * $1.50 + 1M cached * $0.075 + 1M output * $7.50 = $9.075
    assert.equal(result.microUsd, 9_075_000, id);
    assert.equal(result.pricedTokens, 3_000_000, id);
    for (const other of ['anthropic', 'aws-bedrock-in-region', 'openai'] as const) {
      const otherBook = getAchievementMoneyPricebook(other);
      assert.equal(otherBook.aliases[id], undefined, `${other}:${id}`);
      const otherResult = priceAchievementModelBucket(bucket, other);
      assert.equal(otherResult.reason, 'unknown-model', `${other}:${id}`);
      assert.equal(otherResult.microUsd, null, `${other}:${id}`);
    }
  }

  for (const unverified of [
    'gemini-helium-preview',
    'gemini-helium-fast',
    'gemini-helium-20261218',
    'gemini-helium[1m]',
    'proxy/gemini-helium',
    'google/google/gemini-helium',
    'google/gemini-helium\n',
  ]) {
    const result = priceAchievementModelBucket({
      provider: 'antigravity',
      model: unverified,
      tokens: { inputTotal: 100, cachedInput: 0, outputTotal: 10 },
    }, 'google');
    assert.equal(result.reason, 'unknown-model', unverified);
    assert.equal(result.microUsd, null, unverified);
    assert.equal(result.pricedTokens, 0, unverified);
  }
});
