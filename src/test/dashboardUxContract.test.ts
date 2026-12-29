import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import Module = require('node:module');
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { getDashboardRefreshClientScript } from '../dashboardRefreshClient';

const { freezeClock } = require(path.resolve(__dirname, '../../tests/ui/support/frozen-clock.cjs')) as {
  freezeClock: (now: number) => () => void;
};

let handler: (message: Record<string, unknown>) => Promise<void>;
let saveDialogs = 0;
const writes: string[] = [];
const writtenFiles = new Map<unknown, Uint8Array>();
const readUris: unknown[] = [];
const posted: Record<string, any>[] = [];
let panelOptions: any;
const vscode = {
  ColorThemeKind: { Light: 1, Dark: 2, HighContrast: 3, HighContrastLight: 4 },
  ViewColumn: { One: 1 },
  Uri: { file: (fsPath: string) => ({ fsPath }) },
  env: { language: 'en', uriScheme: 'vscode' },
  commands: { executeCommand: async () => undefined },
  extensions: { getExtension: () => undefined },
  window: {
    activeColorTheme: { kind: 1 },
    createWebviewPanel: (_type: string, _title: string, _column: number, options: unknown) => (panelOptions = options, {
      webview: {
        html: '',
        onDidReceiveMessage: (value: typeof handler) => { handler = value; return { dispose() {} }; },
        postMessage: async (message: Record<string, unknown>) => { posted.push(message); return true; },
      },
      reveal() {}, onDidDispose: () => ({ dispose() {} }),
    }),
    showSaveDialog: async () => { saveDialogs++; return { fsPath: '/synthetic/export.svg' }; },
    showWarningMessage: async () => undefined,
    showInformationMessage: async () => undefined,
    showErrorMessage: async () => undefined,
  },
  workspace: {
    workspaceFolders: [],
    getConfiguration: () => ({ get: (_key: string, fallback: unknown) => fallback, update: async () => undefined }),
    fs: {
      writeFile: async (uri: unknown, bytes: Uint8Array) => {
        writes.push(Buffer.from(bytes).toString('utf8')); writtenFiles.set(uri, Uint8Array.from(bytes));
      },
      readFile: async (uri: unknown): Promise<Uint8Array> => {
        readUris.push(uri);
        const bytes = writtenFiles.get(uri);
        if (!bytes) throw new Error('synthetic-file-not-written');
        return Uint8Array.from(bytes);
      },
    },
  },
};
const originalLoad = (Module as any)._load;
(Module as any)._load = function(request: string, parent: unknown, isMain: boolean) {
  return request === 'vscode' ? vscode : originalLoad.call(this, request, parent, isMain);
};
const { UsageWebviewProvider } = require('../webview') as typeof import('../webview');
const { SETTINGS, settingAppliesToProvider } = require('../settings') as typeof import('../settings');
const { I18n } = require('../i18n') as typeof import('../i18n');
const { getPricingBackend, setPricingBackend } = require('../pricing') as typeof import('../pricing');
const { ClaudeCodeUsageExtension } = require('../extension') as typeof import('../extension');
const { createClaudeUsageIndex } = require('../claudeIncrementalIndex') as typeof import('../claudeIncrementalIndex');
const { RefreshSingleFlight } = require('../refreshPolicy') as typeof import('../refreshPolicy');
const { ClaudeDataLoader } = require('../dataLoader') as typeof import('../dataLoader');
const { ACHIEVEMENT_IMAGE_FILES, achievementImagePath } = require('../achievementIcons') as typeof import('../achievementIcons');
(Module as any)._load = originalLoad;

function provider(): any {
  posted.length = 0; writes.length = 0; saveDialogs = 0; writtenFiles.clear(); readUris.length = 0;
  const value = new UsageWebviewProvider({ globalState: { get: () => undefined, update: async () => undefined } } as any) as any;
  value.show();
  value.allRecords = [{ timestamp: '2026-09-01T12:00:00Z' }];
  return value;
}

test('ready handshake synchronizes a valid restored tab without recording an achievement action', async () => {
  const p = provider();
  await new Promise<void>(resolve => setImmediate(resolve));
  p.providerAvailability = { claude: true, codex: true, codexData: true };
  p.currentProvider = 'codex';
  let actions = 0, ready = 0;
  p.recordAchievementFeature = () => { actions++; };
  p.onLocalDataClientReady = () => { ready++; };
  await handler({ command: 'localDataClientReady', provider: 'codex', activeTab: 'achievements', documentId: p.dashboardDocumentId });
  assert.equal(p.currentTab, 'achievements');
  assert.equal(p.webviewClientReady, true);
  assert.equal(actions, 0, 'restoring UI is not a fresh gallery visit');
  await handler({ command: 'localDataClientReady', provider: 'codex', activeTab: 'month', documentId: p.dashboardDocumentId });
  assert.equal(p.currentTab, 'overview');
  assert.equal(p.globalTimeRange, '30d');
  assert.equal(actions, 0);
  assert.equal(ready, 2);
});

test('ready and tab messages reject unknown tabs, a different provider and disabled achievements', async () => {
  const p = provider();
  await new Promise<void>(resolve => setImmediate(resolve));
  p.currentProvider = 'codex';
  p.webviewClientReady = false;
  let ready = 0, actions = 0;
  p.onLocalDataClientReady = () => { ready++; };
  p.recordAchievementFeature = () => { actions++; };
  for (const message of [
    { command: 'localDataClientReady', provider: 'claude', activeTab: 'achievements' },
    { command: 'localDataClientReady', provider: 'codex', activeTab: '../private-path' },
    { command: 'localDataClientReady', provider: 'codex', activeTab: 'branches' },
    { command: 'localDataClientReady', provider: 'codex' },
    { command: 'localDataClientReady', activeTab: 'today' },
    { command: 'tabChanged', tab: '../private-path' },
    { command: 'tabChanged', tab: 'branches' },
  ]) await handler({ ...message, documentId: p.dashboardDocumentId });
  assert.equal(p.webviewClientReady, false);
  assert.equal(p.currentTab, 'overview');
  assert.equal(ready, 0);
  p.settings = { get: (key: string, fallback: unknown) => key === 'enableAchievements' ? false : fallback };
  await handler({ command: 'localDataClientReady', provider: 'codex', activeTab: 'achievements', documentId: p.dashboardDocumentId });
  await handler({ command: 'tabChanged', tab: 'achievements', documentId: p.dashboardDocumentId });
  assert.equal(p.currentTab, 'overview');
  assert.equal(p.webviewClientReady, false);
  assert.equal(actions, 0);
});

test('compare readiness accepts only its real all-time panel and does not change provider', async () => {
  const p = provider();
  await new Promise<void>(resolve => setImmediate(resolve));
  p.currentProvider = 'compare'; p.currentTab = 'all'; p.webviewClientReady = false;
  await handler({ command: 'localDataClientReady', provider: 'compare', activeTab: 'achievements', documentId: p.dashboardDocumentId });
  assert.equal(p.webviewClientReady, false);
  await handler({ command: 'localDataClientReady', provider: 'compare', activeTab: 'all', documentId: p.dashboardDocumentId });
  assert.equal(p.webviewClientReady, true);
  assert.equal(p.currentTab, 'all');
  assert.equal(p.currentProvider, 'compare');
});

test('retired document ready and tab messages cannot revive a replacement document', async () => {
  const p = provider();
  await new Promise<void>(resolve => setImmediate(resolve));
  const retiredId = p.dashboardDocumentId;
  p.renewDashboardDocument('<script type="application/json" id="ccu-bootstrap">{"documentId":"' + retiredId + '"}</script>');
  p.currentTab = 'overview'; p.webviewClientReady = false;
  let actions = 0, ready = 0;
  p.recordAchievementFeature = () => { actions++; };
  p.onLocalDataClientReady = () => { ready++; };
  for (const documentId of [retiredId, undefined]) {
    await handler({ command: 'localDataClientReady', provider: 'claude', activeTab: 'achievements', documentId });
    await handler({ command: 'tabChanged', tab: 'achievements', documentId });
  }
  assert.equal(p.currentTab, 'overview');
  assert.equal(p.webviewClientReady, false);
  assert.equal(actions, 0); assert.equal(ready, 0);
  await handler({ command: 'localDataClientReady', provider: 'claude', activeTab: 'achievements', documentId: p.dashboardDocumentId });
  assert.equal(p.currentTab, 'achievements');
  assert.equal(p.webviewClientReady, true); assert.equal(ready, 1);
});

test('share export rejects an unpreviewed configuration before opening a save dialog', async () => {
  const p = provider();
  p.buildShareCardSvgFor = () => '<svg>accepted</svg>';
  await handler({ command: 'buildShareCard', range: 'last30', scope: 'all', sections: { projectName: false } });
  const preview = posted.find((m) => m.command === 'shareCardResult');
  await handler({ command: 'exportShareCard', previewId: preview!.previewId, range: 'last30', scope: 'all', sections: { projectName: true } });
  assert.equal(saveDialogs, 0);
});

test('share export writes the accepted immutable SVG, not a newly calculated artifact', async () => {
  const p = provider();
  let builds = 0;
  p.buildShareCardSvgFor = () => '<svg>build-' + (++builds) + '</svg>';
  const cfg = { range: 'last30', scope: 'all', sections: { projectName: false } };
  await handler({ command: 'buildShareCard', ...cfg });
  const preview = posted.find((m) => m.command === 'shareCardResult');
  assert.equal(typeof preview!.previewId, 'string');
  await handler({ command: 'exportShareCard', previewId: preview!.previewId, ...cfg });
  assert.deepEqual(writes, [preview!.svg]);
  assert.equal(builds, 1);
  await handler({ command: 'buildShareCard', ...cfg });
  await handler({ command: 'exportShareCard', previewId: preview!.previewId, ...cfg });
  assert.equal(saveDialogs, 1, 'superseded previews cannot export');
});

test('achievement export captures its exact accepted SVG; restored UI never silently rebuilds it', async () => {
  const p = provider();
  p.earnedAchievements = () => [{ id: 'astra-regular', group: 'codex', progress: 1, target: 1, unlocked: true }];
  let builds = 0;
  p.achievementShareSvg = () => '<svg>achievement-' + (++builds) + '</svg>';
  const request = { ids: ['astra-regular'], clientId: 'synthetic-client', requestId: 1 };
  await handler({ command: 'previewAchievementShare', ...request });
  const preview = posted.find(message => message.command === 'achievementShareResult')!;
  assert.equal(preview.clientId, request.clientId);
  assert.equal(preview.requestId, 1);
  await handler({ command: 'restoreAchievementShare', ...request, requestId: 2 });
  assert.equal(builds, 1, 'auto-refresh display hydration reuses the accepted artifact');
  await handler({ command: 'exportAchievementShare', ids: ['sol-regular'], previewId: preview.previewId });
  assert.equal(saveDialogs, 0, 'unpreviewed selection cannot open the save dialog');
  await handler({ command: 'exportAchievementShare', ids: request.ids, previewId: preview.previewId });
  assert.deepEqual(writes, [preview.svg]);
  assert.equal(builds, 1);
  await handler({ command: 'previewAchievementShare', ...request, requestId: 3 });
  await handler({ command: 'exportAchievementShare', ids: request.ids, previewId: preview.previewId });
  assert.equal(saveDialogs, 1, 'superseded handle stays invalid');
  p.clearSharingRuntimeState();
  const latest = posted.filter(message => message.command === 'achievementShareResult');
  await handler({ command: 'exportAchievementShare', ids: request.ids, previewId: latest[latest.length - 1]!.previewId });
  assert.equal(saveDialogs, 1, 'reset cannot resurrect an accepted preview');
});

test('achievement preview messages require an owned client token and safe request counter', async () => {
  const p = provider();
  p.achievementShareSvg = () => '<svg>unexpected</svg>';
  for (const invalid of [{}, { requestId: 0, clientId: 'client' }, { requestId: 1, clientId: '../path' },
    { requestId: Number.POSITIVE_INFINITY, clientId: 'client' }]) {
    await handler({ command: 'previewAchievementShare', ids: [], ...invalid });
  }
  assert.equal(posted.some(message => message.command === 'achievementShareResult'), false);
});

test('achievement sharing refreshes its language before saving but a started save keeps the captured bytes', async () => {
  const locale = I18n.getLocale();
  const originalDialog = vscode.window.showSaveDialog;
  try {
    I18n.setLanguage('en');
    const p = provider();
    p.earnedAchievements = () => [{ id: 'astra-regular', group: 'codex', progress: 1, target: 1, unlocked: true }];
    p.achievementShareSvg = () => '<svg>' + I18n.getLocale() + '</svg>';
    const request = { ids: ['astra-regular'], clientId: 'client', requestId: 1 };
    await handler({ command: 'previewAchievementShare', ...request });
    const old = posted.find(message => message.command === 'achievementShareResult')!;
    I18n.setLanguage('zh-CN');
    await handler({ command: 'exportAchievementShare', ids: request.ids, previewId: old.previewId });
    assert.equal(saveDialogs, 0);
    await handler({ command: 'restoreAchievementShare', ...request, requestId: 2 });
    const replies = posted.filter(message => message.command === 'achievementShareResult');
    const current = replies[replies.length - 1];
    assert.equal(current.svg, '<svg>zh-CN</svg>');
    let finish: (uri: any) => void = () => undefined;
    vscode.window.showSaveDialog = () => new Promise<any>(resolve => { finish = resolve; });
    const saving = handler({ command: 'exportAchievementShare', ids: request.ids, previewId: current.previewId });
    I18n.setLanguage('en');
    await handler({ command: 'previewAchievementShare', ...request, requestId: 3 });
    assert.equal(posted.filter(message => message.command === 'achievementShareResult').slice(-1)[0].svg, '<svg>en</svg>');
    finish({ fsPath: '/synthetic/export.svg' });
    await saving;
    assert.deepEqual(writes, ['<svg>zh-CN</svg>']);
    assert.equal(readUris.length, 1);
    assert.equal(posted.filter(message => message.command === 'achievementShareExportResult').slice(-1)[0].ok, true,
      'a replacement preview during the dialog does not retire the already captured artifact');
  } finally { I18n.setLanguage(locale as Parameters<typeof I18n.setLanguage>[0]); vscode.window.showSaveDialog = originalDialog; }
});

test('an achievement preview build failure invalidates its old handle and replies without private diagnostics', async () => {
  const p = provider();
  p.earnedAchievements = () => [{ id: 'astra-regular', group: 'codex', progress: 1, target: 1, unlocked: true }];
  p.achievementShareSvg = () => '<svg>accepted</svg>';
  const request = { ids: ['astra-regular'], clientId: 'synthetic-client', requestId: 1 };
  await handler({ command: 'previewAchievementShare', ...request });
  const old = posted.find(message => message.command === 'achievementShareResult')!;
  p.achievementShareSvg = () => { throw new Error('/private/synthetic-path'); };
  await assert.doesNotReject(handler({ command: 'previewAchievementShare', ...request, requestId: 2 }));
  const replies = posted.filter(message => message.command === 'achievementShareResult');
  assert.deepEqual(replies[replies.length - 1], {
    command: 'achievementShareResult', requestId: 2, clientId: request.clientId, ids: [], svg: '', error: true,
  });
  await handler({ command: 'exportAchievementShare', ids: request.ids, previewId: old.previewId });
  assert.equal(saveDialogs, 0);
  assert.equal(JSON.stringify(posted).includes('synthetic-path'), false);
});

test('turning achievements off resolves an already-owned preview request without remaining busy', async () => {
  const p = provider();
  p.settings = { get: (key: string, fallback: unknown) => key === 'enableAchievements' ? false : fallback };
  await handler({ command: 'previewAchievementShare', ids: ['astra-regular'], clientId: 'client', requestId: 1 });
  assert.deepEqual(posted.find(message => message.command === 'achievementShareResult'), {
    command: 'achievementShareResult', ids: [], svg: '', error: true, clientId: 'client', requestId: 1,
  });
});

test('achievement export uses one save dialog at a time and acknowledges success, cancellation and write failure', async () => {
  const p = provider();
  p.earnedAchievements = () => [{ id: 'astra-regular', group: 'codex', progress: 1, target: 1, unlocked: true }];
  p.achievementShareSvg = () => '<svg>accepted</svg>';
  await handler({ command: 'previewAchievementShare', ids: ['astra-regular'], clientId: 'client', requestId: 1 });
  const preview = posted.find(message => message.command === 'achievementShareResult')!;
  const message = { command: 'exportAchievementShare', ids: ['astra-regular'], previewId: preview.previewId };
  const originalDialog = vscode.window.showSaveDialog;
  const originalWrite = vscode.workspace.fs.writeFile;
  let finish: (uri: any) => void = () => undefined;
  vscode.window.showSaveDialog = () => { saveDialogs++; return new Promise<any>(resolve => { finish = resolve; }); };
  try {
    const first = handler(message);
    await handler(message);
    assert.equal(saveDialogs, 1);
    finish({ fsPath: '/synthetic/export.svg' });
    await first;
    const exportReplies = posted.filter(reply => reply.command === 'achievementShareExportResult');
    assert.deepEqual(exportReplies[exportReplies.length - 1], {
      command: 'achievementShareExportResult', previewId: preview.previewId, ok: true,
    });
    vscode.window.showSaveDialog = async () => undefined as any;
    await handler(message);
    assert.equal(posted[posted.length - 1]!.cancelled, true);
    vscode.window.showSaveDialog = originalDialog;
    vscode.workspace.fs.writeFile = async () => { throw new Error('/private/synthetic-write-error'); };
    await assert.doesNotReject(handler(message));
    assert.equal(posted[posted.length - 1]!.ok, false);
    assert.equal(posted[posted.length - 1]!.stale, false);
    assert.equal(JSON.stringify(posted).includes('synthetic-write-error'), false);
  } finally {
    vscode.window.showSaveDialog = originalDialog;
    vscode.workspace.fs.writeFile = originalWrite;
  }
});

for (const failure of ['mismatch', 'read-failure'] as const) {
  test(`achievement export verifies saved bytes before success: ${failure}`, async () => {
    const p = provider();
    p.earnedAchievements = () => [{ id: 'astra-regular', group: 'codex', progress: 1, target: 1, unlocked: true }];
    const accepted = '<svg>accepted</svg>';
    p.achievementShareSvg = () => accepted;
    await handler({ command: 'previewAchievementShare', ids: ['astra-regular'], clientId: 'client', requestId: 1 });
    const preview = posted.find(message => message.command === 'achievementShareResult')!;
    const actions: string[] = [];
    p.recordAchievementFeature = (feature: string) => { actions.push(feature); };
    const originalRead = vscode.workspace.fs.readFile;
    vscode.workspace.fs.readFile = async uri => {
      await originalRead(uri); // Also proves the exact written URI is read back.
      if (failure === 'read-failure') throw new Error('/private/synthetic-readback-error');
      const changed = Buffer.from(accepted, 'utf8'); changed[5] ^= 1;
      return changed; // Same length, different bytes.
    };
    const message = { command: 'exportAchievementShare', ids: ['astra-regular'], previewId: preview.previewId };
    try {
      await assert.doesNotReject(handler(message));
      assert.deepEqual(writes, [accepted]);
      assert.equal(readUris.length, 1);
      assert.deepEqual(actions, [], 'unverified bytes cannot grant the local-export milestone');
      assert.deepEqual(posted[posted.length - 1], {
        command: 'achievementShareExportResult', previewId: preview.previewId, ok: false, stale: false,
      });
      assert.equal(p.achievementExportPending, false);
      assert.equal(JSON.stringify(posted).includes('synthetic-readback-error'), false);
      vscode.workspace.fs.readFile = originalRead;
      await handler(message);
      assert.deepEqual(actions, ['localShareExport'], 'a verified retry records exactly one successful export');
      assert.equal(posted[posted.length - 1].ok, true);
    } finally { vscode.workspace.fs.readFile = originalRead; }
  });
}

test('ordinary reset-all preserves secrets even if the client explicitly includes their keys', async () => {
  const p = provider();
  const reset: string[] = [];
  p.settings = { get: (key: string) => SETTINGS.find(row => row.key === key)?.default,
    reset: async (key: string) => { reset.push(key); } };
  await handler({ command: 'resetAllSettings', keys: ['dashboardAutoRefresh', 'advice.apiKey'] });
  assert.deepEqual(reset, ['dashboardAutoRefresh']);
});

test('Codex directory recovery remains visible to both providers after unavailable fallback', () => {
  const directory = SETTINGS.find((d) => d.key === 'codex.dataDirectory')!;
  assert.equal(settingAppliesToProvider(directory, 'claude'), true);
  assert.equal(settingAppliesToProvider(directory, 'codex'), true);
  const p = provider();
  p.settings = { snapshot: () => [{ ...directory, value: '/synthetic/missing' }], get: (_k: string, fallback: unknown) => fallback };
  p.currentProvider = 'codex';
  p.providerSelectionInitialized = true;
  p.updateProviderData(null, {}, { claude: true, codex: false });
  assert.equal(p.currentProvider, 'claude');
  assert.match(p.renderSettingsPanel('claude'), /codex\.dataDirectory/);
});

test('unchanged dashboard renders skip hidden data panels and reuse active cached panels until inputs change', () => {
  const p = provider();
  p.todayData = { totalInputTokens: 1 };
  p.panel = undefined;
  for (const name of ['renderTodayData', 'renderMonthData', 'renderSessionData', 'renderProjectData', 'renderBranchData', 'renderWorkflowData']) p[name] = () => '';
  let allTimeRenders = 0;
  p.renderAllTimeData = () => '<p>history-' + (++allTimeRenders) + '</p>';
  p.currentTab = 'today';
  p.getMainContent();
  p.getMainContent();
  assert.equal(allTimeRenders, 0, 'hidden All Time panel must not render while Today is active');
  p.currentTab = 'all';
  p.getMainContent();
  p.getMainContent();
  assert.equal(allTimeRenders, 1);
  p.allRecords = [...p.allRecords];
  p.getMainContent();
  assert.equal(allTimeRenders, 2);
  p.settings = { get: (_k: string, fallback: unknown) => fallback, snapshot: () => [{ key: 'displayCurrency', value: 'EUR' }] };
  p.getMainContent();
  assert.equal(allTimeRenders, 3);
});

test('identical quota observations preserve cache references instead of invalidating hidden panels', () => {
  const p = provider();
  p.panel = undefined;
  const quota = { seven_day: { utilization: 25, resets_at: '2026-10-07T12:00:00Z' } };
  const history = [{ provider: 'claude', observedAt: 1_000, usedFraction: 0.25, resetsAt: 2_000 }];
  p.updateQuota(quota);
  p.updateWeeklyQuotaHistory(history);
  const quotaReference = p.usageLimits;
  const historyReference = p.claudeWeeklyQuotaHistory;
  let renders = 0;
  p.cachedDataPanel('all', 'claude', () => String(++renders));
  p.updateQuota(structuredClone(quota));
  p.updateWeeklyQuotaHistory(structuredClone(history));
  p.cachedDataPanel('all', 'claude', () => String(++renders));
  assert.equal(p.usageLimits, quotaReference);
  assert.equal(p.claudeWeeklyQuotaHistory, historyReference);
  assert.equal(renders, 1);
  p.updateQuota({ seven_day: { ...quota.seven_day, utilization: 30 } });
  p.cachedDataPanel('all', 'claude', () => String(++renders));
  assert.equal(renders, 2, 'changed quota still invalidates the render contract');
});

test('unchanged Content attribution is cached without freezing dynamic advice or optimizer controls', () => {
  const p = provider();
  p.panel = undefined;
  const original = ClaudeDataLoader.getUsageAttribution;
  const originalNow = Date.now;
  const timezone = I18n.getTimezone();
  I18n.setTimezone('UTC');
  let now = Date.parse('2026-09-30T23:59:40Z');
  Date.now = () => now;
  let calculations = 0, adviceRevision = 1;
  (ClaudeDataLoader as any).getUsageAttribution = (...args: Parameters<typeof original>) => {
    calculations++;
    return original.call(ClaudeDataLoader, ...args);
  };
  p.renderAdviceCard = () => '<p>advice-' + adviceRevision + '</p>';
  p.renderOptimizerCard = () => '<p>optimizer-' + adviceRevision + '</p>';
  try {
    p.renderContentData('claude');
    adviceRevision++;
    const changed = p.renderContentData('claude');
    assert.match(changed, /advice-2/);
    assert.match(changed, /optimizer-2/);
    assert.equal(calculations, 1, 'unchanged records must not be rescanned');
    p.allRecords = [...p.allRecords]; p.renderContentData('claude');
    assert.equal(calculations, 2);
    now += 60_000; p.renderContentData('claude');
    assert.equal(calculations, 3, 'the calendar week/day scope must update at midnight');
    I18n.setTimezone('America/New_York'); p.renderContentData('claude');
    assert.equal(calculations, 4);
    assert.ok(p.dataPanelCache.size <= 1, 'one attribution entry, not a history of records');
    p.clearClaudeSource();
    assert.equal(p.dataPanelCache.size, 0, 'revocation releases attribution references');
  } finally {
    (ClaudeDataLoader as any).getUsageAttribution = original;
    Date.now = originalNow;
    I18n.setTimezone(timezone);
  }
});

test('a UI-state sync does not change the OpenRouter page', () => {
  const p = provider();
  p.openRouterView = { enabled: true, keyConfigured: false, credits: null, error: null, observedAt: null,
    observationCount: 0, daily: [], trackingSince: null };
  p.currentProvider = 'openrouter';
  const render = (): string => p.getWebviewContent();
  const before = render();
  p.uiStateMirror = { ...p.uiStateMirror, scroll: { openrouter: 120 } };
  assert.equal(render(), before, 'equal HTML is what stops the next refresh from reloading the page');
});

test('Today attribution survives minute ticks but expires with its day, timezone, inputs and pricing', () => {
  const p = provider();
  p.panel = undefined;
  const originalAttribution = ClaudeDataLoader.getUsageAttribution;
  const timezone = I18n.getTimezone();
  const backend = getPricingBackend();
  let now = Date.parse('2026-09-30T23:57:20Z');
  let restoreClock = freezeClock(now);
  const advance = () => { restoreClock(); now += 60_000; restoreClock = freezeClock(now); };
  I18n.setTimezone('UTC');
  p.allRecords = [{ timestamp: new Date(now).toISOString(), _workflowId: 'synthetic-workflow',
    message: { model: 'claude-opus-5-5', usage: { input_tokens: 200, output_tokens: 20 } } }];
  let calculations = 0;
  (ClaudeDataLoader as any).getUsageAttribution = (...args: Parameters<typeof originalAttribution>) => {
    calculations++;
    return originalAttribution.call(ClaudeDataLoader, ...args);
  };
  try {
    const first = p.renderUsageTracking({ kind: 'day' });
    assert.ok(first.length > 0, 'the fixture must render real usage characteristics');
    advance(); assert.equal(p.renderUsageTracking({ kind: 'day' }), first);
    advance(); assert.equal(p.renderUsageTracking({ kind: 'day' }), first);
    assert.equal(calculations, 1, 'minute ticks must not traverse unchanged records');
    advance();
    assert.equal(p.renderUsageTracking({ kind: 'day' }), '', 'configured midnight excludes the previous day');
    assert.equal(calculations, 2);
    I18n.setTimezone('America/New_York');
    assert.equal(p.renderUsageTracking({ kind: 'day' }), first, 'a timezone change restores the matching civil day');
    assert.equal(calculations, 3);
    p.allRecords = [...p.allRecords]; p.renderUsageTracking({ kind: 'day' });
    assert.equal(calculations, 4, 'new record identity invalidates attribution');
    p.contentAnalysis = { skillUses: [] }; p.renderUsageTracking({ kind: 'day' });
    assert.equal(calculations, 5, 'new analysis identity invalidates attribution');
    setPricingBackend(backend === 'anthropic' ? 'aws-bedrock-in-region' : 'anthropic');
    p.renderUsageTracking({ kind: 'day' });
    assert.equal(calculations, 6, 'pricing must never leave stale cost-weighted shares');
    p.invalidateShareCardPreview(); p.renderUsageTracking({ kind: 'day' });
    assert.equal(calculations, 7, 'explicit price/display invalidation releases the cached result');
    assert.equal(p.todayAttributionCache.records, p.allRecords, 'only one current source is retained');
    p.clearClaudeSource();
    assert.equal(p.todayAttributionCache, undefined, 'source revocation releases old references');
    assert.equal(p.renderUsageTracking({ kind: 'day' }), '');
    assert.equal(calculations, 7, 'empty and Codex views do not scan Claude records');
    // Fork divergence: renderUsageTracking takes a scope, not a provider. Codex
    // is gated at the call sites (every codex branch returns before the card),
    // so the unchanged calculations count above is what proves a Codex view
    // never scans Claude records.
    p.allRecords = [{ timestamp: new Date(now).toISOString(), _workflowId: 'synthetic-replacement',
      message: { model: 'claude-opus-5-5', usage: { input_tokens: 20, output_tokens: 2 } } }];
    p.renderUsageTracking({ kind: 'day' });
    assert.ok(p.todayAttributionCache);
    p.dispose();
    assert.equal(p.todayAttributionCache, undefined, 'disposal releases the single cached attribution');
  } finally {
    (ClaudeDataLoader as any).getUsageAttribution = originalAttribution;
    restoreClock(); I18n.setTimezone(timezone); setPricingBackend(backend);
  }
});

test('week, month and all-time attribution reuse unchanged inputs per scope', () => {
  const p = provider();
  p.panel = undefined;
  const originalAttribution = ClaudeDataLoader.getUsageAttribution;
  p.allRecords = [{ timestamp: '2026-09-01T12:00:00Z', _workflowId: 'synthetic-workflow',
    message: { model: 'claude-opus-5-5', usage: { input_tokens: 200, output_tokens: 20 } } }];
  let calculations = 0;
  (ClaudeDataLoader as any).getUsageAttribution = (...args: Parameters<typeof originalAttribution>) => {
    calculations++;
    return originalAttribution.call(ClaudeDataLoader, ...args);
  };
  try {
    const sinceTs = Date.parse('2026-08-30T00:00:00Z');
    const scopes = [{ kind: 'week', sinceTs }, { kind: 'month', sinceTs }, { kind: 'all' }];
    const first = scopes.map((scope) => p.renderUsageTracking(scope));
    assert.ok(first[2].length > 0, 'the fixture must render real usage characteristics');
    assert.deepEqual(scopes.map((scope) => p.renderUsageTracking(scope)), first);
    assert.equal(calculations, 3, 'each scope is computed once while its inputs are unchanged');
    p.renderUsageTracking({ kind: 'week', sinceTs: sinceTs + 1 });
    assert.equal(calculations, 4, 'a new window start recomputes');
    p.allRecords = [...p.allRecords]; p.renderUsageTracking({ kind: 'all' });
    assert.equal(calculations, 5, 'new record identity invalidates attribution');
    p.dispose();
    assert.equal(p.usageAttributionCache.size, 0, 'disposal releases cached attributions');
  } finally {
    (ClaudeDataLoader as any).getUsageAttribution = originalAttribution;
  }
});

test('production coordinator minute-spaced polls preserve accepted previews without rescanning unchanged attribution', async (t) => {
  const p = provider();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ccu-production-preview-'));
  let now = Date.parse('2026-09-30T12:00:20Z');
  let restoreClock = freezeClock(now);
  t.after(() => { restoreClock(); fs.rmSync(root, { recursive: true, force: true }); });
  const project = path.join(root, 'projects', '-fixture');
  fs.mkdirSync(project, { recursive: true });
  fs.writeFileSync(path.join(project, 'session.jsonl'), JSON.stringify({ type: 'assistant',
    timestamp: new Date(now).toISOString(), requestId: 'preview', message: { id: 'preview',
      model: 'claude-opus-5-5', usage: { input_tokens: 10, output_tokens: 1 } } }) + '\n');
  const e = Object.create(ClaudeCodeUsageExtension.prototype) as any;
  Object.assign(e, {
    configurationGeneration: 0, disposed: false,
    settings: { get: () => false }, refreshGate: new RefreshSingleFlight(),
    providerRefreshStates: { claude: { failed: false }, codex: { failed: false } }, deliveredRefreshStates: {},
    cache: { records: [], contentAnalysis: null, manifest: null, claudeIndex: createClaudeUsageIndex(),
      lastUpdate: new Date(0), dataDirectory: null, usageLimits: null },
    webviewProvider: p, outputChannel: { appendLine: () => undefined },
    statusBar: { updateContext() {}, updateUsageData() {}, updateQuota() {}, setProvider() {}, setLoading() {} },
    getConfiguration: () => ({ dataDirectory: root, dashboardAutoRefresh: true, statusBarProvider: 'claude',
      enableContentAnalysis: true, advicePromptWindowDays: 30, projectGroupingMode: 'flat', contextWindowOverride: 0 }),
    maybeFetchUsageLimits: async () => null, refreshCodexData: async () => undefined,
  });
  await e.refreshData(true, 'manual');
  const cfg = { range: 'last30', scope: 'all', sections: { projectName: false } };
  await handler({ command: 'buildShareCard', ...cfg });
  const preview = posted.find((m) => m.command === 'shareCardResult')!;
  assert.ok(preview.previewId);
  const methods = ['renderTodayData', 'renderMonthData', 'renderAllTimeData',
    'renderSessionData', 'renderProjectData', 'renderBranchData', 'renderWorkflowData',
    'renderContentData', 'renderAchievementData', 'renderSettingsPanel', 'buildShareCardSvgFor'];
  let renders = 0, todayRenders = 0;
  for (const name of methods) {
    const original = p[name];
    p[name] = function (...args: unknown[]) {
      if (name === 'renderTodayData') todayRenders++; else renders++;
      return original.apply(this, args);
    };
  }
  p.updateWebview(); // Prime the default presentation after the explicit preview.
  const originalAttribution = ClaudeDataLoader.getUsageAttribution;
  let attributionCalculations = 0;
  const attributionScopes: string[] = [];
  (ClaudeDataLoader as any).getUsageAttribution = (...args: Parameters<typeof originalAttribution>) => {
    attributionCalculations++;
    attributionScopes.push(args[2].kind);
    return originalAttribution.call(ClaudeDataLoader, ...args);
  };
  t.after(() => { (ClaudeDataLoader as any).getUsageAttribution = originalAttribution; });
  renders = 0; todayRenders = 0;
  posted.length = 0;
  for (const trigger of ['poll', 'poll', 'poll', 'focus'] as const) {
    restoreClock(); now += 60_000; restoreClock = freezeClock(now);
    await e.refreshData(false, trigger);
  }
  assert.equal(renders, 0, 'no hidden history panel or artifact rebuild');
  assert.ok(todayRenders >= 4, 'Today countdowns still expire each minute');
  assert.equal(attributionCalculations, 0, 'default content analysis must not scan records on minute-spaced polls');
  assert.equal(posted.filter((m) => m.command === 'dashboardDataPatch').length, 0);
  assert.equal(p.shareCardPreviewCache.previewId, preview.previewId);
  restoreClock(); now = Date.parse('2026-09-30T12:59:20Z'); restoreClock = freezeClock(now);
  await e.refreshData(false, 'poll');
  renders = 0; todayRenders = 0; attributionCalculations = 0; attributionScopes.length = 0;
  for (let minute = 0; minute < 2; minute++) {
    restoreClock(); now += 60_000; restoreClock = freezeClock(now);
    await e.refreshData(false, 'poll');
    assert.equal(attributionCalculations, 0, 'hidden Content tab must not scan records at the hour boundary');
    assert.deepEqual(attributionScopes, [], 'Today attribution survives the hour boundary without hidden-tab scans');
    assert.equal(renders, 0, 'hour rollover while viewing Today must trigger 0 hidden-panel renders');
    assert.equal(p.shareCardPreviewCache.previewId, preview.previewId);
  }
  assert.equal(posted.filter((m) => m.command === 'dashboardDataPatch').length, 0);
  await handler({ command: 'exportShareCard', previewId: preview.previewId, ...cfg });
  assert.deepEqual(writes, [preview.svg], 'the accepted artifact remains exportable after unchanged polls');
});

test('Claude source revocation clears previews and source-owned data without clearing Codex', async () => {
  const p = provider();
  p.panel = undefined;
  const codexView = { limits: [] };
  p.codexView = codexView;
  p.usageLimits = { seven_day: { utilization: 20 } };
  p.claudeWeeklyQuotaHistory = [{ observedAt: 1 }];
  p.weeklyUsageCache = { records: p.allRecords };
  p.shareCardPreviewCache = { previewId: 'retired', svg: '<svg>retired</svg>' };
  p.preparedOptimizerRequests.set('retired', {});
  p.todayData = { totalInputTokens: 100 };
  p.sessionBreakdown = [{}];
  p.projectBreakdown = [{}];
  p.contentAnalysis = {};
  p.clearClaudeSource();
  assert.equal(p.codexView, codexView);
  assert.equal(p.todayData, null);
  assert.deepEqual(p.allRecords, []);
  assert.deepEqual(p.sessionBreakdown, []);
  assert.deepEqual(p.projectBreakdown, []);
  assert.equal(p.contentAnalysis, null);
  assert.equal(p.usageLimits, null);
  assert.deepEqual(p.claudeWeeklyQuotaHistory, []);
  assert.equal(p.weeklyUsageCache, undefined);
  assert.equal(p.shareCardPreviewCache, undefined);
  assert.equal(p.preparedOptimizerRequests.size, 0);
});

test('progress distinguishes hourly backfill and waiting from completed primary log coverage', () => {
  const p = provider();
  const text = p.codexProgressText({ scannedFiles: 30, totalFiles: 30, indexedBytes: 100, totalBytes: 100,
    reason: 'hourly-history', workState: { status: 'cooldown', pausedReason: 'failure-backoff', nextEligibleAt: Date.now() + 60_000 } });
  assert.match(text, /retry|Retry|waiting|Waiting/);
  assert.doesNotMatch(text, /\(100%\)/, 'primary coverage is not overall hourly backfill progress');
});

test('panel caching expires today countdowns by minute while retaining unchanged history', () => {
  const p = provider();
  const originalNow = Date.now;
  let now = Date.parse('2026-09-30T12:00:20Z');
  Date.now = () => now;
  let today = 0, history = 0;
  const render = () => {
    p.cachedDataPanel('today', 'codex', () => String(++today));
    p.cachedDataPanel('all', 'codex', () => String(++history));
  };
  try {
    render(); render();
    assert.equal(today, 1);
    now += 60_000;
    render();
    assert.equal(today, 2, 'relative quota reset countdowns cannot stay stale for an hour');
    assert.equal(history, 1, 'a minute tick cannot force unrelated hidden history work');
    now += 3_600_000;
    render();
    assert.equal(history, 2);
  } finally { Date.now = originalNow; }
});

test('steady Codex refresh loading without backfill does not recalculate hidden verified panels', () => {
  const p = provider();
  p.codexView = { limits: [] };
  let renders = 0;
  const render = () => p.cachedDataPanel('all', 'codex', () => String(++renders));
  render();
  p.codexLoading = true;
  render();
  p.codexLoading = false;
  render();
  assert.equal(renders, 1);
});

test('display, pricing, calendar and expired quota boundaries invalidate cached panels', () => {
  const p = provider();
  const originalNow = Date.now;
  const timezone = I18n.getTimezone();
  const currency = I18n.getCurrencyDisplay().code;
  const backend = getPricingBackend();
  I18n.setTimezone('UTC');
  let now = Date.parse('2026-09-30T23:59:40Z');
  Date.now = () => now;
  let renders = 0;
  const render = () => p.cachedDataPanel('all', 'claude', () => String(++renders));
  try {
    render(); render();
    assert.equal(renders, 1);
    now += 60_000; render();
    assert.equal(renders, 2, 'calendar midnight cannot reuse previous-day HTML');
    I18n.setCurrencyDisplay(currency === 'EUR' ? 'USD' : 'EUR'); render();
    assert.equal(renders, 3);
    setPricingBackend(backend === 'anthropic' ? 'aws-bedrock-in-region' : 'anthropic'); render();
    assert.equal(renders, 4);
    p.codexView = { limits: [{ resetsAt: now + 10_000 }] };
    let codexRenders = 0;
    const renderCodex = () => p.cachedDataPanel('all', 'codex', () => String(++codexRenders));
    renderCodex(); now += 20_000; renderCodex();
    assert.equal(codexRenders, 2, 'Codex reset expiry cannot wait for a source-log mutation');
  } finally {
    Date.now = originalNow;
    I18n.setTimezone(timezone);
    I18n.setCurrencyDisplay(currency);
    setPricingBackend(backend);
  }
});

test('refresh-failure feedback is anonymous and does not replace verified usage panels', () => {
  const p = provider();
  let renders = 0;
  p.updateWebview = () => { renders++; };
  p.updateRefreshState('claude', { failed: true, lastSuccessfulAt: 1_000 });
  p.updateRefreshState('claude', { failed: true, lastSuccessfulAt: 1_000 });
  assert.equal(renders, 0);
  const messages = posted.filter((m) => m.command === 'dashboardRefreshState');
  assert.equal(messages.length, 1, 'identical failures are coalesced');
  assert.match(messages[0].text, /last verified|previous data|refresh failed/i);
  assert.doesNotMatch(messages[0].text, /\/synthetic/);
  p.updateRefreshState('claude', { failed: false, lastSuccessfulAt: 2_000 });
  const states = posted.filter((m) => m.command === 'dashboardRefreshState');
  assert.equal(states[states.length - 1].text, '');
});

test('record replacement releases the old weekly corpus even when Claude is hidden', () => {
  const p = provider();
  p.panel = undefined;
  p.allRecords = [{ timestamp: '2026-09-01T12:00:00Z', message: {
    model: 'claude-sonnet-4-5-20250929', usage: {
      input_tokens: 100, output_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 50,
    },
  } }];
  p.weeklyValuePoints('claude');
  assert.equal(p.weeklyUsageCache.records, p.allRecords);
  p.currentProvider = 'codex';
  p.updateData(null, null, null, null, [], [], [], undefined, undefined, []);
  assert.equal(p.allRecords.length, 0);
  assert.equal(p.weeklyUsageCache, undefined, 'hidden weekly rendering cannot retain the replaced corpus');
});

test('unchanged data with a new theme invalidates the outer cached Auto share preview', () => {
  const p = provider();
  const theme = vscode.window.activeColorTheme.kind;
  p.lastShareCardConfig = { theme: 'auto' };
  p.buildShareCardSvgFor = () => '<svg>theme-' + vscode.window.activeColorTheme.kind + '</svg>';
  const render = () => p.cachedDataPanel('all', 'claude', () => p.renderShareCardPanel('claudeShareCard'));
  try {
    vscode.window.activeColorTheme.kind = 1;
    assert.match(render(), /<svg>theme-1<\/svg>/);
    vscode.window.activeColorTheme.kind = 2;
    assert.match(render(), /<svg>theme-2<\/svg>/);
  } finally { vscode.window.activeColorTheme.kind = theme; }
});

test('a failed replacement preview cannot expose a previous accepted export ID', () => {
  const p = provider();
  p.buildShareCardSvgFor = () => '<svg>accepted</svg>';
  p.renderShareCardPanel('claudeShareCard');
  assert.ok(p.shareCardPreviewCache.previewId);
  p.lastShareCardConfig = { theme: 'auroraDark' };
  p.buildShareCardSvgFor = () => { throw new Error('synthetic failure'); };
  assert.match(p.renderShareCardPanel('claudeShareCard'), /id="scPreview" data-preview-id=""/);
  assert.equal(p.shareCardPreviewCache, undefined);
});

const weekUsage = {
  totalInputTokens: 1_200, totalOutputTokens: 300, totalCacheCreationTokens: 200, totalCacheReadTokens: 800,
  totalCost: 1.25, costBreakdown: { input: 0.3, output: 0.4, cacheWrite: 0.25, cacheRead: 0.3 }, messageCount: 4,
  modelBreakdown: { 'claude-sonnet-4-5': { inputTokens: 1_200, outputTokens: 300, cacheCreationTokens: 200,
    cacheReadTokens: 800, cost: 1.25, count: 4 } },
};

test('the Claude week tab survives a live patch and a reload while Codex never keeps it', async () => {
  const p = provider();
  await new Promise<void>(resolve => setImmediate(resolve));
  p.providerAvailability = { claude: true, codex: true, codexData: false };
  p.currentProvider = 'claude';
  p.allRecords = [];
  p.todayData = p.rolling30DayData = p.allTimeData = weekUsage;
  p.updateWebview();
  await handler({ command: 'localDataClientReady', provider: 'claude', activeTab: 'overview', documentId: p.dashboardDocumentId });
  await handler({ command: 'tabChanged', tab: 'week', documentId: p.dashboardDocumentId });
  assert.equal(p.currentTab, 'week', 'selecting This Week reaches the host');
  const livePatchTab = async (totalCost: number) => {
    posted.length = 0;
    p.weekData = { ...weekUsage, totalCost };
    p.updateWebview();
    await new Promise<void>(resolve => setImmediate(resolve));
    return posted.find((message) => message.command === 'dashboardDataPatch')?.tab;
  };
  assert.equal(await livePatchTab(2), 'week', 'a live refresh keeps the selected week tab');

  p.webviewClientReady = false;
  await handler({ command: 'localDataClientReady', provider: 'claude', activeTab: 'week', documentId: p.dashboardDocumentId });
  assert.equal(p.webviewClientReady, true, 'a reload that restores week keeps live patching');
  assert.equal(await livePatchTab(3), 'week');

  await handler({ command: 'providerChanged', provider: 'codex', tab: 'week' });
  assert.equal(p.currentProvider, 'codex');
  assert.equal(p.currentTab, 'overview', 'Codex has no week tab');
  p.webviewClientReady = false;
  for (const message of [
    { command: 'tabChanged', tab: 'week' },
    { command: 'localDataClientReady', provider: 'codex', activeTab: 'week' },
  ]) await handler({ ...message, documentId: p.dashboardDocumentId });
  assert.equal(p.currentTab, 'overview');
  assert.equal(p.webviewClientReady, false);
  await handler({ command: 'providerChanged', provider: 'claude', tab: 'week' });
  assert.equal(p.currentTab, 'week', 'switching back to Claude may request week');
});

test('client live patches and scroll keys accept the week tab for Claude only', () => {
  const panel = { innerHTML: '' };
  const sandbox: Record<string, any> = {
    document: { getElementById: (id: string) => id === 'provider-panel' ? panel : null },
    vscode: { postMessage() {} },
    window: { addEventListener() {} },
    providerName: 'claude',
    restoredTabs: [] as string[],
    __ccuScrollSaveTimer: 0,
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(getDashboardRefreshClientScript() +
    '\nfunction ccuProviderName() { return providerName; }' +
    '\nccuCaptureRefreshContext = function() { return {}; };' +
    '\nccuRestoreDashboardUiAfterPatch = function(context, panel, tab) { restoredTabs.push(tab); };', context);
  const patch = (provider: string, revision: number): boolean => {
    sandbox.providerName = provider;
    return sandbox.ccuApplyDashboardDataPatch({ revision, provider, tab: 'week', html: '', claudeLast30HoursByDay: {} });
  };
  assert.equal(patch('claude', 1), true);
  assert.equal(patch('codex', 2), false, 'Codex has no week panel');
  assert.deepEqual([...sandbox.restoredTabs], ['week']);

  const scope = { id: 'week', hasAttribute: () => false, parentElement: panel };
  const scroller = {
    matches: (selector: string) => selector === '.daily-table-container',
    closest: () => scope, hasAttribute: () => false, parentElement: scope,
  };
  assert.equal(sandbox.ccuRefreshScrollerBaseKey(scroller, panel), 'week|table|');
});

test('Settings renders the local data panel and answers its inventory request', async () => {
  const p = provider();
  await new Promise<void>(resolve => setImmediate(resolve));
  const html = p.renderSettingsPanel('claude');
  assert.match(html, /<h3 id="localDataTitle">/);
  assert.match(html, /<tbody id="localDataInventoryBody">/);
  assert.match(html, /data-action="requestLocalDataInventory"/);
  const inventory = { schemaVersion: 1, generatedAt: 1, rows: [], quotaScopes: [], exclusions: ['provider logs'] };
  let summary: unknown;
  p.onRequestLocalDataInventory = async (client: unknown) => { summary = client; return inventory; };
  await handler({ command: 'requestLocalDataInventory',
    clientSummary: { uiPreferenceKeys: 2, webviewStateFields: -1, sharingPreferenceKeys: 1.5 } });
  assert.deepEqual(summary, { uiPreferenceKeys: 2, webviewStateFields: 0, sharingPreferenceKeys: 0 });
  assert.deepEqual(posted[posted.length - 1], { command: 'localDataInventoryResult', ok: true, inventory });
  p.onRequestLocalDataInventory = async () => { throw new Error('synthetic'); };
  await handler({ command: 'requestLocalDataInventory' });
  assert.deepEqual(posted[posted.length - 1], { command: 'localDataInventoryResult', ok: false });
});

test('an inventory refresh keeps the selected quota scope while it still exists', () => {
  const script = fs.readFileSync(path.resolve(__dirname, '../../src/webview/client/dashboardRuntime.js'), 'utf8');
  const start = script.indexOf('function ccuRenderLocalDataInventory(inventory) {');
  assert.ok(start >= 0);
  const options: any[] = [];
  const select = {
    options,
    get firstChild() { return options[0] ?? null; },
    removeChild(option: any) { options.splice(options.indexOf(option), 1); },
    appendChild(option: any) { options.push(option); },
    get selectedOptions() { return options.filter((option) => option.selected).slice(-1).concat(options).slice(0, 1); },
    get value() { return this.selectedOptions[0]?.value ?? ''; },
    set value(token: string) { for (const option of options) option.selected = option.value === token; },
  };
  const sandbox: Record<string, any> = { document: {
    getElementById: (id: string) => id === 'localDataQuotaScope' ? select
      : id === 'localDataInventoryBody' ? { firstChild: null } : null,
    createElement: () => ({ dataset: {}, selected: false }),
  } };
  vm.runInNewContext(script.slice(start, script.indexOf('\n}\n', start) + 2), sandbox);
  const render = (suffix: string, epochs: number[], keys: string[] = epochs.map((_, index) => `claude:e${index}`)): void => {
    sandbox.ccuRenderLocalDataInventory({ schemaVersion: 1, generatedAt: 1, rows: [], exclusions: [], quotaScopes: [
      { token: 'all' + suffix, key: 'all', label: 'All', provider: 'all', itemCount: 3, oldestAt: 1, newestAt: 9 },
      { token: 'claude' + suffix, key: 'claude', label: 'Claude', provider: 'claude', itemCount: 3, oldestAt: 1, newestAt: 9 },
      ...epochs.map((oldestAt, index) => ({ token: `epoch${index}${suffix}`, key: keys[index], label: `Claude epoch ${index + 1}`,
        provider: 'claude', itemCount: 1, oldestAt, newestAt: 9 })),
    ] });
  };
  render('-a', [1, 5]);
  select.value = 'epoch1-a';
  render('-b', [1, 5]);
  assert.equal(select.value, 'epoch1-b');
  select.value = 'claude-b';
  render('-c', [1, 5]);
  assert.equal(select.value, 'claude-c', 'the provider scope is not confused with its oldest epoch');
  select.value = 'epoch1-c';
  render('-d', [1]);
  assert.equal(select.value, 'all-d', 'a vanished scope falls back to all observations');
  render('-e', [1, 5]);
  select.value = 'epoch1-e';
  render('-f', [1, 99]);
  assert.equal(select.value, 'epoch1-f', 'an epoch whose oldestAt moved keeps its stable key');
});

test('the local data panel has its own copy in every UI locale', () => {
  const p = provider();
  const language = I18n.getCurrentLanguage();
  const panels = new Map<string, string>();
  try {
    for (const locale of ['en', 'de-DE', 'zh-TW', 'zh-CN', 'ja', 'ko', 'pt-BR', 'id', 'tr', 'fr'] as const) {
      I18n.setLanguage(locale);
      panels.set(locale, p.renderSettingsPanel('claude'));
    }
  } finally { I18n.setLanguage(language); }
  const titles = [...panels.values()].map((html) => /<h3 id="localDataTitle">([^<]*)<\/h3>/.exec(html)?.[1]);
  assert.equal(new Set(titles).size, 10, titles.join(' | '));
  for (const [locale, html] of panels) {
    if (locale === 'en') continue;
    for (const english of ['Refresh inventory', 'Clear advice data', 'Reset UI state', 'Safe clearing and rebuild']) {
      assert.ok(!html.includes(english), `${locale} still shows "${english}"`);
    }
  }
});

test('the dashboard panel may load local resources only from the bundled asset directories', () => {
  const extensionPath = path.resolve(__dirname, '../..');
  new UsageWebviewProvider({ extensionPath, globalState: { get: () => undefined, update: async () => undefined } } as any).show();
  const roots = panelOptions.localResourceRoots.map((uri: { fsPath: string }) => uri.fsPath);
  const badges = path.join(extensionPath, 'assets', 'achievements');
  assert.deepEqual(roots, [path.join(extensionPath, 'out', 'webview-assets'), badges]);
  for (const id of Object.keys(ACHIEVEMENT_IMAGE_FILES)) {
    assert.equal(path.dirname(achievementImagePath(id as keyof typeof ACHIEVEMENT_IMAGE_FILES)), badges, id);
  }
});

test('clearQuota withdraws the previous account quota that a failed fetch keeps', () => {
  const p = provider();
  p.panel = undefined;
  p.updateQuota({ seven_day: { utilization: 25, resets_at: '2026-10-07T12:00:00Z' } });
  p.updateQuota(null);
  assert.notEqual(p.usageLimits, null, 'a failed fetch keeps the last value');
  p.clearQuota();
  assert.equal(p.usageLimits, null);
});

test('time range accepts only current-document civil dates and preserves the selected domain', async () => {
  const p = provider();
  p.currentTab = 'sessions';
  const documentId = p.dashboardDocumentId;
  p.updateWebview = () => undefined;
  const range = { kind: 'custom', startDate: '2026-02-28', endDate: '2026-03-02' };
  for (const message of [
    { documentId: 'stale', timeRange: range },
    { documentId, timeRange: { ...range, startDate: '2026-02-29' } },
    { documentId, timeRange: { ...range, startDate: '2026-03-03' } },
  ]) await handler({ command: 'setTimeRange', ...message });
  assert.equal(p.globalTimeRange, 'today');

  await handler({ command: 'setTimeRange', documentId, timeRange: range });
  assert.deepEqual(p.globalTimeRange, range);
  assert.deepEqual(p.uiStateMirror?.timeRange, range);
  assert.equal(p.currentTab, 'sessions');

  await handler({ command: 'openTab', documentId, tab: 'branches' });
  assert.equal(p.currentTab, 'workspaces');
  assert.equal(p.workspaceTab, 'branches');
  assert.deepEqual(p.globalTimeRange, range);
  await handler({ command: 'openTab', documentId, tab: 'month' });
  assert.equal(p.currentTab, 'overview');
  assert.equal(p.globalTimeRange, '30d');
});

test('a failed share preview retires its previous export and distinguishes missing records', async () => {
  const p = provider();
  const cfg = { range: 'last30', scope: 'all', sections: {} };
  p.buildShareCardSvgFor = () => '<svg>accepted</svg>';
  await handler({ command: 'buildShareCard', ...cfg });
  const prior = posted.find(m => m.command === 'shareCardResult')!;
  p.buildShareCardSvgFor = () => { throw new Error('private details'); };
  await handler({ command: 'buildShareCard', ...cfg, requestId: 2 });
  assert.equal(posted.find(m => m.requestId === 2)?.error, I18n.sharingWorkspace.cardBuildFailed);
  await handler({ command: 'exportShareCard', ...cfg, previewId: prior.previewId });
  assert.equal(saveDialogs, 0);
  p.allRecords = [];
  await handler({ command: 'buildShareCard', ...cfg, requestId: 3 });
  assert.equal(posted.find(m => m.requestId === 3)?.error, I18n.sharingWorkspace.noClaudeData);
});

test('share card saving uses localized actions and reports a failed open separately from an export failure', async t => {
  const p = provider();
  const locale = I18n.getLocale();
  t.after(() => I18n.setLanguage(locale as Parameters<typeof I18n.setLanguage>[0]));
  I18n.setLanguage('zh-CN');
  const dialog = t.mock.method(vscode.window, 'showSaveDialog');
  const info = t.mock.method(vscode.window, 'showInformationMessage', async (_text: string, open: string) => open);
  const errors = t.mock.method(vscode.window, 'showErrorMessage');
  t.mock.method(vscode.commands, 'executeCommand', async () => { throw new Error('private details'); });
  p.buildShareCardSvgFor = () => '<svg>accepted</svg>';
  await handler({ command: 'buildShareCard' });
  const preview = posted.find(m => m.command === 'shareCardResult')!;
  await handler({ command: 'exportShareCard', previewId: preview.previewId });
  assert.deepEqual(writes, [preview.svg]);
  assert.equal((dialog.mock.calls[0].arguments as any)[0].saveLabel, '导出 SVG');
  assert.deepEqual(info.mock.calls[0].arguments, ['SVG 已保存。', '打开文件']);
  assert.deepEqual(errors.mock.calls[0].arguments, ['文件已保存，无法自动打开。']);
});

test('empty and failed dashboards can open directory settings or retry without provider data', async (t) => {
  const p = provider();
  const directories = ['dataDirectory', 'codex.dataDirectory', 'antigravity.dataDirectory'];
  p.settings = {
    snapshot: () => SETTINGS.filter(d => directories.includes(d.key)).map(d => ({ ...d, value: '' })),
    get: (_k: string, fallback: unknown) => fallback,
  };
  const commands: string[] = [];
  t.mock.method(vscode.commands, 'executeCommand', async (command: string) => {
    commands.push(command);
    if (command === 'claudeCodeUsage.openSettings') p.show('settings');
  });
  for (const error of [undefined, I18n.t.statusBar.refreshFailed]) {
    p.currentTab = 'overview';
    p.updateData(null, null, null, null, [], [], [], error);
    const body = p.panel.webview.html.split('<body>')[1].split('<script')[0];
    assert.match(body, /data-action="refresh"/);
    assert.match(body, /data-action="openSettings"/);
    if (error) assert.ok(body.includes(error));
    else {
      assert.match(body, /Claude Code.*Codex.*Antigravity/);
      assert.ok(!body.includes(I18n.t.popup.noDataMessage));
    }
    await handler({ command: 'refresh' });
    await handler({ command: 'openSettings' });
    assert.deepEqual(commands.splice(0), ['claudeCodeUsage.refresh', 'claudeCodeUsage.openSettings']);
    assert.equal(p.currentTab, 'settings');
    for (const key of directories) assert.ok(p.panel.webview.html.includes('data-setting-key="' + key + '"'), key);
  }
});

test('first refresh failure never claims to preserve data until a source has a successful refresh', () => {
  const p = provider();
  for (const source of ['claude', 'codex', 'antigravity']) {
    p.updateRefreshState(source, { failed: true });
    assert.equal(p.refreshStateText(source), I18n.t.statusBar.refreshFailed);
    p.updateRefreshState(source, { failed: true, lastSuccessfulAt: 1_000 });
    assert.ok(p.refreshStateText(source).includes(I18n.dashboardFeedback.lastSuccess));
    assert.ok(p.refreshStateText(source).includes(I18n.dashboardFeedback.refreshFailed));
  }
});
