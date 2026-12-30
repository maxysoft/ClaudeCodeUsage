# Audit record: ClaudeCodeUsage fork

Repo `maxysoft/ClaudeCodeUsage`. Current version v2.19.3. Rounds: 2026-10-04, 2026-10-18, 2026-10-20, 2026-11-01, 2026-11-14, 2026-11-15, 2026-12-29 (four rounds: 2.18.2 patch, upstream v2.6.3 merge, 2.19.1 fixes, 2.19.2 fixes), 2026-12-30 (2.19.3 fix). This file replaces every earlier `.audit/` working file.

## Header

| Round | Scope | Baseline | Fix commits |
| --- | --- | --- | --- |
| 2026-10-04 | Review of the upstream v2.4.0 merge (v2.15.0), Opus + Fable | `51d81ed` (pre-merge backup `669c8cd`), HEAD `7f06554` | `7f06554` (week tab tests, memo, Node 26), `bcc2aac` (nine findings, v2.15.1 line); the two HIGH loader/index fixes landed before `bcc2aac` (not pinned to one commit) |
| 2026-10-18 | Whole-repo audit (14 reader slots, 5 denied) at v2.17.0, plus review of the upstream v2.5.0 merge, plus review round 1 of the fix branch (`2c07bd4`) | `29af3f7` | Builder commits (e.g. `669b17f`, `e9578c8`, `c2fbbca`, `41bc9f8`, `484c5ef`, `9974ea7`, `9568eda`) squashed into `4291292` |
| 2026-10-20 | Delta review `2c07bd4..027304d` (Opus only, Fable denied) | `2c07bd4` | `64c8f2b`, `68a51d9`, `027304d`, then the 2026-11-01 builders; squashed into `4291292` |
| 2026-11-01 | Fix round for 2026-10-20 items, review `027304d..820f0a2`, final verify at `fa5dad0`, review of the upstream v2.5.1 merge | `027304d`, merge `c5a18f4` | `f9db6ce`, `a62a602`, `5dfdd1f`, `820f0a2`, `55a2b90`, `fa5dad0`, `399c4e8`, `48566dc` squashed into `4291292`; merge F1/F2 fixed by `a185731` |
| 2026-11-14 | Webview security surface (handler 2640-3341 and sinks, `miniMarkdown.ts`) never read before, plus status of all older ids at HEAD. Audit only, no code changed | `a185731` | none |
| 2026-11-15 | Fix of the 12 issues from 2026-11-14 plus review of the fix branch | `33d5a29` | `406dedb`, `a27c86c`, `c30d06d`, `b659146`, `5437149`, `fb73adb`, `5f170c4`, `753ec45`, `0dbb364`, `8f76b2f`, `73968b7`, `0961643`, `acf7228`, `3a56763`, `9a5363d`, `d7631ff`, `dd6307b`, `8c37baf`, `6658137`, `0dba2e2`, `6c24e00`, `baf8c5b`; release `2a474ef` (v2.18.1) |
| 2026-12-29 | Review of the 2.18.2 patch (prices, empty lock directories, packaging-tool CVEs), Opus + Fable, 8 + 5 mutation proofs, Jev for 11 findings, no Astra call | `47cbae3` | `55ea48a`, `1088a39`, `89c9e4c`, `d97a4f8` on `fix/pricing-2.18.2`, squashed into the v2.18.2 commit on `main` |
| 2026-12-29 | Merge of upstream v2.6.3 (`0340693`), release 2.19.0; 5 builders by area, Opus + Fable readers (data, host, webview), Fable only for codex, Jev 2 calls, Astra 1 call | `7f43f43` (v2.18.2) | `0467529` (merge), `86f8596` (review fixes), `6a3b533` (test fixture) |
| 2026-12-29 | 2.19.1: open items `1229-17` (Haiku part), `1018-B17`, `1018-merge-S1`, `1018-merge-S2`; one Fable reader, 12 mutation proofs, Jev 2 calls, no Astra call | `1f8d645` (v2.19.0) | `7e80cf1`, `1764a7c`, `8dc38b5`, `4515d3c`, `a41b9a9` |
| 2026-12-29 | 2.19.2: open items `1115-5` and `1229-17`; Opus + Fable readers, 10 mutation proofs, Jev 1 call (9 findings), Astra 2 calls | `a34e757` (v2.19.1) | `103ee08`, `cf75a03`, `a15f0ab` |
| 2026-12-30 | 2.19.3: keyboard focus race in the dashboard refresh, found by the GitHub test run of 2.19.2; one Fable reader, 2 mutation proofs, Jev 1 call, no Astra call | `982f9db` (v2.19.2) | `3383683`, `f6af07d` |

Process: each unit read by an Opus and a Fable reader (some slots denied by the auto-mode classifier), arbitration by a fresh Opus agent, TypeSafe (Jev) for severity and fix-now, Astra for security-sensitive hunks, main verified every finding in code. 2026-11-15: four builders in worktrees (Opus: markdown, webview security, quota; Sonnet: dead code), one Sonnet risk hunt, Opus + Fable readers on markdown, webview and quota, Fable only on the dead-code deletion, Jev for 12 findings plus the version choice, Astra twice (round 1 and fix-round final look). Maintainer decision on issue 3: keep API-key entry in the dashboard, with an extension-side modal on advice.apiUrl host change and on secret delete/replace. Machine checks (tsc, node suite in Docker, osv-scanner) ran first. Outcomes below follow the 2026-11-14 status check (`open-items.md`) and its triage.

Ids are prefixed by round (`2026-12-29/` is the upstream v2.6.3 merge round, `1229-` the 2.18.2 patch, `2191-` the 2.19.1 fixes, `2192-` the 2.19.2 fixes, `2193-` the 2.19.3 fix). Round-1 findings of the fix-branch review are `1018-R*` (Jev's F1-F13 numbering cannot be mapped one-to-one from the files, so they are keyed by location). `1018-A*` and `1018-B*` come from ledgers A and B. Raised-by codes in `1018-A*`/`1018-B*`: CD claude-data-opus, CX codex-fable, WV webview-a-fable, AO/AF achievements opus/fable, HO/HF host opus/fable, AdO/AdF advice opus/fable (verbatim from the ledgers; `BOTH` means both readers of the unit). Severity is the final one after arbiter and Jev; Fable-vs-Opus differences are noted in the column.

### Outcome counts

| Round | fixed | deferred | rejected-noise | won't fix | total |
| --- | --- | --- | --- | --- | --- |
| 1004 | 10 | 2 | 0 | 0 | 12 |
| 1018 | 84 | 85 | 4 | 2 | 175 |
| 1020 | 8 | 0 | 0 | 0 | 8 |
| 1101 | 11 | 1 | 1 | 0 | 13 |
| 1114 | 8 | 0 | 0 | 0 | 8 |
| 1115 | 10 | 3 | 1 | 0 | 14 |
| 1229 | 9 | 6 | 1 | 1 | 17 |
| 2026-12-29 merge | 24 | 6 | 3 | 2 | 35 |
| 2.19.1 | 2 | 1 | 1 | 0 | 4 |
| 2.19.2 | 3 | 2 | 4 | 1 | 10 |
| 2.19.3 | 2 | 0 | 0 | 0 | 2 |
| all | 171 | 106 | 15 | 6 | 298 |

The 1018 count is 175: 153 ledger ids (7 HIGH, 39 MEDIUM, 107 LOW), 4 merge rows, 15 round-1 review rows and 3 builder open notes (`1018-N*`, not reader findings). The 1101 row counts the 2026-11-01 review (7) and the v2.5.1 merge review (6). The 1114 and 1115 rows count the 2026-11-14 audit (8) and the 2026-11-15 round (14). On 2026-11-15 the 12 issues of 2026-11-14 flipped 14 existing rows to fixed: all 8 `1114-*`, plus `1018-B26`, `1018-B31`, `1018-B55`, `1101-merge-F3`, `1101-merge-F4`, `1101-merge-F5` (issue 8 matches both `1114-L1` and `1018-B55`; issue 9 matches `1114-L2` and `1101-merge-F4`). No issue lacked a row.

## Findings

Outcome is one of fixed, deferred, rejected-noise, won't fix. Gone (code deleted) counts as fixed. "Undecided status" means the 2026-11-14 checker could not trace the item.

| id | path:line | final severity | raised by | outcome | reason |
| --- | --- | --- | --- | --- | --- |
| 1004-1 | src/dataLoader.ts:100 (compactUsageRecord) | HIGH | Fable | fixed | compactUsageRecord dropped speed, inference_geo, output_tokens_details so fast-mode, US-geo and thinking-token features were dead at runtime; carried through now (src/dataLoader.ts:149-156). |
| 1004-2 | src/claudeIncrementalIndex.ts:1475 | HIGH | Fable | fixed | Index parser did not stamp _mcpServer/_mcpTool/_effort, so effort and MCP attribution rows never rendered; stamped now (src/claudeIncrementalIndex.ts:1733-1735). |
| 1004-3 | tests/perf/measure-dashboard-reuse.cjs:25 | HIGH | Opus | fixed | Benchmark wrote the corpus into the wrong updateData slot; slot is index 9 under the current contract and an assertion on provider.allRecords now guards it. |
| 1004-4 | src/extension.ts:4728,4875 (weekAggregate) | MEDIUM | Opus, Fable | fixed | weekAggregate returned a fresh object each poll, busting all Claude panel caches; memoised with identity-preserving equality, released on corpus replacement (bcc2aac, 7f06554). |
| 1004-5 | src/webview.ts:3573 (week panel cache) | MEDIUM | Opus | fixed | Week panel cached hourly while its countdown is per minute; bucketed per minute (bcc2aac). |
| 1004-6 | tests/ui/support/render-harness.cjs:329 | MEDIUM | Opus | fixed | Harness never passed weekResetsAt and no spec opened the week tab; fixture and week-tab specs added (7f06554, bcc2aac). |
| 1004-7 | src/dataLoader.ts:2822 (skillUses filter) | MEDIUM | Fable | fixed | All-time scope dropped every analysis skill use; filter now returns true without scopeDayKeys (src/dataLoader.ts:2340). |
| 1004-8 | src/webview.ts:13102 (restoreClaudeDrilldownDetails) | LOW | Opus | deferred | Saved week-tab drilldown can restore onto the month tab; pre-existing, not re-verified at HEAD. |
| 1004-9 | .github/workflows/publish.yml:130 (vsce version/Node) | LOW | Opus, Fable | fixed | Release and CI used different vsce/Node pairs; both now run the pinned build-tools vsce and Node 26. |
| 1004-10 | CLAUDE.md (README edition list) | LOW | Opus | fixed | Documentation list now names all nine editions. |
| 1004-11 | src/extension.ts:4657 (first publish, quota null) | LOW | Fable | deferred | Week tab shows "not available" until the next poll after first publish; pre-existing, not re-verified at HEAD. |
| 1004-12 | README.md:463, README-zh-CN.md:194 | LOW | Fable | fixed | README no longer contains the sparkles glyph (grep count 0). |
| 1018-A1 | src/webview.ts:3701 | HIGH | WV | fixed | Fork "This Week" tab ('week') missing from isDashboardTabAllowed, tabChanged (2905),... Fixed in 4291292. |
| 1018-A2 | src/claudeIncrementalIndex.ts:1523 | HIGH | CD | fixed | One unreadable JSONL blocks every Claude commit: scanCodexJsonlLines -> createReadStream... Fixed in 4291292. |
| 1018-A3 | src/weeklyValue.ts:258 | HIGH | CD | fixed | claudeWeeklyEquivalentUsage (production caller webview.ts:7852) prices via getExactModelPricing... Fixed in 4291292. |
| 1018-A4 | src/claudeIncrementalIndex.ts:2149 | MEDIUM | CD | fixed | titleForSession loops all index.files with parseSessionInfo per affected session; on cold... Fixed in 4291292. |
| 1018-A5 | src/claudeIncrementalIndex.ts:2305 | MEDIUM | CD | fixed | workflowRows call getWorkflowBreakdown only on visibleKeysByWorkflow records; workflow key derives... Fixed in 4291292. |
| 1018-A6 | src/claudeIncrementalIndex.ts:2404 | MEDIUM | CD | fixed | Workspace match is raw startsWith with no separator boundary (:2404, :2412 sessionMatchesWorkspace,... Fixed in 4291292. |
| 1018-A7 | src/pricing.ts:706 | MEDIUM | CD | fixed | Runtime LiteLLM overrides (only after user runs fetch latest pricing, extension.ts:2118) are... Fixed in 4291292. |
| 1018-A8 | src/claudeIncrementalIndex.ts:2277 | MEDIUM | CD | fixed | recomputeDerivedRows re-collects and re-prices (calculateUsageData) every record of each dirty... Fixed in 4291292. |
| 1018-A9 | src/claudeIncrementalIndex.ts:1921 | MEDIUM | CD | fixed | Each visible add/remove calls membershipKeys twice (addVisibleMembership :1929 and markDirty... Fixed in 4291292. |
| 1018-A10 | src/claudeIncrementalIndex.ts:2163 | MEDIUM | CD | fixed | refreshSessionTitle stores a spread copy of every record of a titled session in visibleRecords... Fixed in 4291292. |
| 1018-A11 | src/claudeIncrementalIndex.ts:1550 | MEDIUM | CD | fixed | analysisAllUuids.add runs for every line regardless of analyzeContent (:1551), is copied per append... Fixed in 4291292. |
| 1018-A12 | src/claudeIncrementalIndex.ts:2170 | MEDIUM | CD | fixed | cloneIndexForCommit copies files, candidatesByMessage, candidatesByDirectIdentity, visibleRecords,... Fixed in 4291292. |
| 1018-A13 | src/dataLoader.ts:1642 | MEDIUM | CD | fixed | This Week: getThisWeekData scans all records (new Date each) per refresh; weekMemo... Fixed in 4291292. |
| 1018-A14 | src/achievementHours.ts:28 | MEDIUM | AO | fixed | collectClaudeOutputHours Date.parses the whole Claude corpus; cache at webview.ts:5605-5608 keys on... Fixed in 4291292. |
| 1018-A15 | src/claudeIncrementalIndex.ts:2345 | MEDIUM | CD | fixed | buildProjectGroups creates a new gitCache per materialization (:2324) and default mode is 'git'... Fixed in 4291292. |
| 1018-A16 | src/claudeUsageFiles.ts:79 | MEDIUM | CD | fixed | io.stat without {bigint:true}; Windows NTFS file IDs (sequence<<48 / MFT index) above 2^53 lose low... Fixed in 4291292. |
| 1018-A17 | src/providers/codex/codexIndexClient.ts:78 | MEDIUM | CX | fixed | Queued foreground refresh chains `this.active.promise.then(() => this.refresh(...))` with no... Fixed in 4291292. |
| 1018-A18 | src/providers/codex/codexIndexWorker.ts:41 | MEDIUM | CX | fixed | A terminal zstd failure contribution is flagged stale-reset-required and excluded from indexedFiles... Fixed in 4291292. |
| 1018-A19 | src/providers/codex/codexIndexWorker.ts:121 | MEDIUM | CX | fixed | Fixed per-refresh cost dominated by index bookkeeping: worker terminated after every terminal reply... Fixed in 4291292. |
| 1018-A20 | src/webview.ts:6436 | MEDIUM | WV | fixed | renderLocalDataControls is never called (tsc TS6133; 1 occurrence), so the Local data and privacy... Fixed in 4291292. |
| 1018-A21 | src/achievements.ts:484 | MEDIUM | AO+AF | fixed | codexModelSignals computes ~10 fields (modelCount, efforts, familyRootCounts, effortRootCounts,... Fixed in 4291292. |
| 1018-A22 | src/achievementCalendar.ts:92 | MEDIUM | AO+AF | fixed | YYYY-MM-DD validator/ordinal written ~11 times (achievementCalendar.ts:92,... Fixed in 4291292. |
| 1018-A23 | src/achievementHistoryRegistry.ts:11 | MEDIUM | AO+AF | fixed | 140-line hand-maintained manifest duplicates catalog shapes and is checked at runtime; a maintainer... Fixed in 4291292. |
| 1018-A24 | src/achievementSnapshot.ts:1 | MEDIUM | AO(LOW)+AF(MEDIUM) | fixed | Whole 157-line module (buildAchievementEvidence, buildCommunityBenchmarkCandidate, band tables)... Fixed in 4291292. |
| 1018-A25 | src/combinedHeatmap.ts:77 | MEDIUM | AO(LOW)+AF(MEDIUM)+WV(LOW, imports) | fixed | claudeDailyPointsFromUsage, codexDailyPointsFromUsage, deduplicatePoints, mergeCombinedDailyUsage,... Fixed in 4291292. |
| 1018-A26 | src/achievementIcons.ts:145-158 | MEDIUM | AO | fixed | Partial: 12-entry LRU, localResourceRoots narrowed; sync readFileSync on miss remains (accepted partial) |
| 1018-A27 | src/dataLoader.ts:839 | MEDIUM | CD(LOW) | fixed | ClaudeDataLoader.loadUsageRecords (839-1263) has no production caller (grep: tests only), nor... Fixed in 4291292. |
| 1018-A28 | src/providers/claudeProvider.ts:11 | MEDIUM | CD(LOW) | fixed | buildClaudeProviderSnapshot (whole file), pricing.ts:833 calculateCostFromTokens and... Fixed in 4291292. |
| 1018-A29 | src/weeklyValue.ts:973 | MEDIUM | CD(LOW) | fixed | buildWeeklyValueTrend (973-1085), appendWeeklyQuotaObservations (116-144), mergeWeeklyValuePoints... Fixed in 4291292. |
| 1018-A30 | src/claudeIncrementalIndex.ts:187,198,1942 | LOW | CD(MEDIUM) | deferred | byDay/byWorkflow written per record, no non-test reader |
| 1018-A31 | src/providers/codex/codexIndexLease.ts:153,206 | LOW | CX(MEDIUM) | deferred | lease stale by age with createdAt never refreshed; long backfill reapable |
| 1018-A32 | src/webview.ts:3963 | LOW | WV(MEDIUM) | rejected-noise | Arbiter DISAGREE: getErrorContent interpolates this.error unescaped, but every production error value is a constant:... (A32 still latent at HEAD, constant callers only) |
| 1018-A33 | src/webview.ts:402,696,1031 | LOW | WV(MEDIUM)+AO(LOW, achievementConditions.ts:16) | deferred | combinedHeatmap/projectMatrix/localData locale copy still in webview.ts |
| 1018-A34 | src/achievementCollaboration.ts:70; achievementEffortStatistics.ts:142; achievem | LOW | AO(MEDIUM)+AF(LOW, achievementEffortStatistics.ts:142) | deferred | root resolver triplicated |
| 1018-A35 | src/achievementMoney.ts:145; achievementMoneyOrigin.ts:18; achievementMoneyScope | LOW | AO(MEDIUM)+AF(LOW) | deferred | SCALE and decimal parser triplicated |
| 1018-A36 | src/achievementMoney.ts:173 | LOW | AO(LOW)+AF(MEDIUM) | fixed | calculateAchievementMicroUsd, achievementMoneyEvidenceFromBuckets, mergeAchievementMoneyEvidence,... Fixed in 4291292. |
| 1018-A37 | src/heatmap.ts:51 | LOW | AO(LOW)+AF(MEDIUM) | fixed | buildMonthHeatmap, daysInMonth, HeatCell/MonthHeatmap test-only (machine-checks). ~45-55 lines. Fixed in 4291292. |
| 1018-A38 | src/achievementHours.ts:83 | LOW | AF(MEDIUM) | rejected-noise | Arbiter DISAGREE: Reader's "two years = 44k formatToParts" is wrong: input is codex.last30DaysHourlyByDay (webview.ts:5611), so... |
| 1018-A39 | src/achievementHistoryDates.ts:49 | LOW | AF(MEDIUM) | rejected-noise | Arbiter DISAGREE: claudeAchievementSessionHistory's only production call (webview.ts:4875) sits inside the explicit calibration... |
| 1018-A40 | src/dataLoader.ts:771-800 | LOW | CD | deferred | findSessionFiles matches any dir named sessionId at any depth; delete trashes all |
| 1018-A41 | src/projectUsageMatrix.ts:128 | LOW | CD | deferred | bucketScale linear findIndex per cell |
| 1018-A42 | src/claudeIncrementalIndex.ts:805 | LOW | CD | deferred | cloneFile copies full recentPrompts map, no pruning |
| 1018-A43 | src/conversationLog.ts:143 | LOW | CD | deferred | viewer splits whole transcript, no size cap |
| 1018-A44 | src/providers/codex/codexIndex.ts:3646 | LOW | CX | deferred | manifest.files.sort in place |
| 1018-A45 | src/providers/codex/codexIndex.ts:4973 | LOW | CX | deferred | loadCodexIndex readFile no size guard |
| 1018-A46 | src/codexProvider.ts:460 | LOW | CX | deferred | Undecided status at 2026-11-14: quarantine path not located |
| 1018-A47 | src/providers/codex/codexJsonlScanner.ts:54 | LOW | CX | deferred | plain jsonl createReadStream, no O_NOFOLLOW recheck |
| 1018-A48 | src/codexProvider.ts:645 | LOW | CX | deferred | Undecided status at 2026-11-14: cancelAndWait now exists; dispose lease release not traced |
| 1018-A49 | src/providers/codex/codexIndexLease.ts:73,346 | LOW | CX | deferred | Windows EPERM rename not in isPublishConflict path |
| 1018-A50 | src/providers/codex/codexManifest.ts:151 | LOW | CX | deferred | sequential lstat per file each refresh |
| 1018-A51 | src/providers/codex/codexIndexStorage.ts:13,43,81 | LOW | CX | deferred | unused/passthrough timeZone param; all-keys checkpoint adoption (unverified) |
| 1018-A52 | src/providers/codex/codexInsights.ts:193 | LOW | CX | fixed | pasteReadyConstraint test-only; deleted in 9a5363d (2026-11-15) |
| 1018-A53 | src/codexView.ts | LOW | CX | deferred | re-export shim remains |
| 1018-A54 | src/providers/codex/codexIndex.ts:3804,3843 | LOW | CX | deferred | schema 1/2 migration types remain |
| 1018-A55 | src/codexIndex.ts | LOW | CX | fixed | no sequential/parallel duplicate loops remain |
| 1018-A56 | src/providers/codex/codexIndexLease.ts:26,149,227 | LOW | CX | deferred | legacy single-file lock shim remains |
| 1018-A57 | src/providers/codex/codexIdentity.ts:450 | LOW | CX | fixed | loadCodexSessionTitles test-only; deleted in 9a5363d (2026-11-15) |
| 1018-A58 | src/providers/codex/codexFilePassPool.ts:270 | LOW | CX | deferred | terminate failure plumbing remains (unverified) |
| 1018-A59 | src/providers/codex/codexProvider.ts:398-399 | LOW | CX | deferred | unverified branch computes full proof snapshot then discards hours |
| 1018-A60 | src/webview.ts:3947,3969,3993,4381,4491 | LOW | WV | deferred | CSP script-src unsafe-inline on all documents |
| 1018-A61 | src/webview.ts:17292,18406,18758 | LOW | WV | deferred | bindChartTabEvents duplicate handler |
| 1018-A62 | src/webview.ts:17675,19150 | LOW | WV | deferred | syncChartBarSelection / dailyData_ write-only globals |
| 1018-A63 | src/webview.ts:17644 | LOW | WV | deferred | [DEBUG] console.log on metric switch |
| 1018-A64 | src/webview.ts:3189 | LOW | WV | deferred | redundant dynamic import of ClaudeDataLoader |
| 1018-A65 | src/webview.ts:3657 area | LOW | WV | deferred | static styles/script rebuilt and hashed per updateWebview (unverified) |
| 1018-A66 | src/dashboardRefreshClient.ts:356-367 | LOW | WV | deferred | getBoundingClientRect per candidate |
| 1018-A67 | src/webview.ts:3061 | LOW | WV | deferred | exportShareCard has no in-flight guard (unverified) |
| 1018-A68 | src/webview.ts:17847 | LOW | WV | deferred | Undecided status at 2026-11-14: client regex present; template-literal escape not traced |
| 1018-A69 | src/webview.ts | LOW | WV | deferred | Undecided status at 2026-11-14: month-detail code not located |
| 1018-A70 | src/webview.ts:1563-1573 | LOW | WV | deferred | legacy globalState grants branch remains |
| 1018-A71 | src/webview.ts:1585-1594 | LOW | WV | deferred | achievement migrations each activation |
| 1018-A72 | src/webview.ts:18438-18440 | LOW | WV | deferred | per-date chartMetrics keys never pruned |
| 1018-A73 | src/webview.ts:18972-18974 | LOW | WV | deferred | I18n strings interpolated raw into JS single-quoted literals |
| 1018-A74 | src/achievementCalendar.ts:326 | LOW | AO+AF | fixed | codexAchievementDayEvidence + validCanonicalFiles test-only; ~40 lines. Upstream-owned. Fixed in 4291292. |
| 1018-A75 | src/providers/codex/codexHourProof.ts:44 | LOW | AO+AF | fixed | addCodexOutputHour test-only copy; deleted in 9a5363d (2026-11-15) |
| 1018-A76 | src/achievementMoneyScopes.ts:245-250 | LOW | AO | deferred | per-date signature map remains |
| 1018-A77 | src/achievementRecordStore.ts:19 | LOW | AO+AF (apiHeatmap.ts:411) | deferred | V2 constant duplicate remains |
| 1018-A78 | src/heatmapSvg.ts:137; combinedHeatmapSvg.ts:121 | LOW | AO+AF (achievementShare.ts:57) | deferred | compactNum duplicate |
| 1018-A79 | src/achievementCalendar.ts | LOW | AO | deferred | Undecided status at 2026-11-14: validators renamed; not traced |
| 1018-A80 | src/achievementEvidence.ts:8,42 | LOW | AF | deferred | Codex/Claude crossing loops duplicated |
| 1018-A81 | src/codexAchievementRevision.ts | LOW | AF | deferred | Undecided status at 2026-11-14: freeze/copy path not traced |
| 1018-A82 | src/achievementMoney.ts:126 | LOW | AF | deferred | openaiPrices merged into every book |
| 1018-A83 | src/shareCard.ts:232 | LOW | AF | deferred | range string untyped in default filename (unverified) |
| 1018-A84 | src/shareCardSvg.ts:257-262 | LOW | AF | deferred | avatarDataUri only attribute-escaped, no data:image check |
| 1018-A85 | src/providers/codex/codexAchievementOrigin.ts:138 | LOW | AF | deferred | requires dev/ino > 0 |
| 1018-A86 | src/achievementRecordStore.ts:572 | LOW | AF | deferred | Undecided status at 2026-11-14: ENOENT race not traced |
| 1018-A87 | src/achievementHistoryDates.ts:107,186 | LOW | AF | deferred | pricebook mismatch path unchanged (unreachable) |
| 1018-A88 | src/apiHeatmap.ts:176 | LOW | AF | deferred | addTotal overflow assertion unnamed |
| 1018-A89 | src/achievementCalendar.ts:63 | LOW | AF | deferred | module-load parser state for schemaVersion |
| 1018-B1 | src/quotaObservationStore.ts:825 (+append 958-967) | HIGH | HF1 | fixed | Non-ENOENT readFile error (EACCES, EMFILE, Windows EBUSY/EPERM from AV lock) yields an empty store... Fixed in 4291292. |
| 1018-B2 | src/claudeApiClient.ts:181-238 (refreshAccessToken 211-238, saveCredentials 181- | HIGH | HO1, HF2 | fixed | Extension refreshes with Claude Code's own refresh_token, keeps only access_token/expires_in (drops... Fixed in 4291292. |
| 1018-B3 | src/httpClient.ts:85-87 | HIGH | HO3, HF5, AO1, AF1 | fixed | requestViaCurl puts every header on argv: the OAuth Bearer access token on every quota fetch once... Fixed in 4291292. |
| 1018-B4 | src/adviceEffectiveness/remoteAdvice.ts:17 | HIGH | AO14 | fixed | Structured "Get AI Advice" cannot produce a usable result: the model receives only... Fixed in 4291292. |
| 1018-B5 | src/extension.ts:5002-5100 + src/claudeApiClient.ts:302 | MEDIUM | HO2, HF4 | fixed | maybeFetchUsageLimits has no in-flight guard (cache/lastUpdate change only after the response) and... Fixed in 4291292. |
| 1018-B6 | src/extension.ts:5094-5099, 3096-3142, 5292-5297 | MEDIUM | HF3 | fixed | Cold-start quota retry never fetches: first failure sets failStreak=1 and backoffUntil=now+60 s... Fixed in 4291292. |
| 1018-B7 | src/extension.ts:3914, 3956-4031 | MEDIUM | HO8, HF7 | fixed | Every panel setting outside three small sets (presentation toggles, advice.*, openrouter.apiKey,... Fixed in 4291292. |
| 1018-B8 | src/claudeApiClient.ts:161 | MEDIUM | HO5, HF8 | fixed | On Keychain-only macOS installs every quota fetch runs execFileSync('/usr/bin/security... Fixed in 4291292. |
| 1018-B9 | src/claudeApiClient.ts:185 | MEDIUM | HO4 (HF2 mentions l.185) | fixed | Keychain write passes the full credentials JSON (access + refresh token) as `security -w <json>`... Fixed in 4291292. |
| 1018-B10 | src/settings.ts:966 (catch 966-972, activation wrapper 1007-1016) | MEDIUM | HO6 | fixed | initializeSecrets loads all secret definitions in one try; any advice.apiKey migration error... Fixed in 4291292. |
| 1018-B11 | src/extension.ts:5567, 5386 (weekAggregate 5187-5215) | MEDIUM | HO9 | fixed | weekAggregate runs ClaudeDataLoader.getThisWeekData over the full records array plus... Fixed in 4291292. |
| 1018-B12 | src/claudeApiClient.ts:23,164 | MEDIUM | HO10 | won't fix | No stable account id exists in the credentials JSON or usage response, so identity stays HMAC(refresh token); re-login resets weekly history. The "verified" Claude quota identity is HMAC(salt,... |
| 1018-B13 | src/extension.ts:2774-2835 (called 2705; materializeClaudeDashboard 5221-5232) | MEDIUM | HO14, HF9 | fixed | With advice.effectiveness.enabled, every syncProviderUi (several per Claude refresh, ~5 per Codex... Fixed in 4291292. |
| 1018-B14 | src/advisor.ts:48-58 | MEDIUM | AO2, AF2 | fixed | send() retries the paid, non-idempotent model POST on any fetch throw, including the 120 s timeout... Fixed in 4291292. |
| 1018-B15 | src/adviceEffectiveness/preparedRequest.ts:104 | MEDIUM | AO3, AF3 | fixed | Endpoint normalization accepts http: for any host, so a typed `http://` endpoint sends the BYOK... Fixed in 4291292. |
| 1018-B16 | src/adviceDemoSample.ts, src/adviceSummary.ts, src/adviceEffectiveness/{legacyBr | MEDIUM | AO4-AO10, AF11-AF14, AF21 | fixed | Seven modules with zero non-test importers (grep-verified): 443+162+131+276+125+166+166 = 1469... Fixed in 4291292. |
| 1018-B17 | src/adviceEffectiveness/comparisonProduction.ts:311-314 | MEDIUM | AO15, AF18 | fixed | 2.19.1: Codex logs hold no quality signal, so pairs are stored as unmeasured (rubric `quality-not-measured-v1`, profile `codex-task-structural-v2`) and the guardrail is skipped for that rubric only; older pairs are dropped at load |
| 1018-B18 | src/extension.ts:337 | LOW | HF6 | deferred | fingerprint salt first-writer-wins in globalState; two windows can diverge |
| 1018-B19 | src/extension.ts:3602 | LOW | HO16, HF10 | deferred | Undecided status at 2026-11-14: double merge not traced |
| 1018-B20 | src/resourceOwnership.ts:193 | LOW | HO22, HF11 | deferred | registry read only by snapshotForTests |
| 1018-B21 | src/dataContribution.ts:1-79 | LOW | HO23, HF12 | fixed | No production importer (grep-verified); no-op scaffold. 79 lines + test, below "large". Fixed in 4291292. |
| 1018-B22 | src/statusBar/quotaPace | LOW | HF13 | fixed | previousPace plumbing gone |
| 1018-B23 | src/adviceEffectiveness/versionedPersistence.ts:236,324,352,457 | LOW | AO17, AF5 | deferred | every mutation helper re-runs full parseCurrentState |
| 1018-B24 | src/httpClient.ts:47 / src/advisor.ts:51 (redirect) | LOW | AO3, AF4 | fixed | requestViaFetch uses default redirect:'follow'; undici strips Authorization but not x-api-key on... Fixed in 4291292. |
| 1018-B25 | src/settings.ts:938,956 | LOW | HO7 | deferred | empty workspace advice.apiKey plus legacy key throws legacy-secret-conflict forever |
| 1018-B26 | src/extension.ts:4546-4551 | LOW | HO11 | fixed | handleCredentialsChange keeps cache.usageLimits and redisplays it via statusBar.updateQuota Fixed 2026-11-15 in 753ec45, 0dbb364: dashboard `clearQuota()` on credentials change; webview keeps last value on fetch failure by design. |
| 1018-B27 | src/extension.ts / preparedRequest.ts | LOW | HO12 | fixed | recordClaudeQuotaObservation rejection no longer drops fresh quota (now swallowed, see F3) |
| 1018-B28 | src/extension.ts:2406,2416 | LOW | HO13, HF20 | deferred | onDidChangeConfiguration/onDidChangeWorkspaceFolders disposables not pushed to subscriptions |
| 1018-B29 | src/statusBar.ts:113 | LOW | HO15 | deferred | setProvider re-renders on every call, no unchanged early return |
| 1018-B30 | src/extension.ts:1536 | LOW | HO17 | deferred | Undecided status at 2026-11-14: codex re-derive not traced |
| 1018-B31 | src/quotaObservationStore.ts:788-799 | LOW | HO18 | fixed | one bad row makes parseStore return null, quarantining all history Fixed 2026-11-15 in 8f76b2f, 73968b7: invalid rows dropped, rest of history kept. |
| 1018-B32 | src/extension.ts:878 | LOW | HO19 | deferred | Undecided status at 2026-11-14: clear flag ordering not traced |
| 1018-B33 | src/statusBar.ts:434,648,775 | LOW | HO20, HF17 | deferred | Undecided status at 2026-11-14: label escaped; display_name/surface not traced |
| 1018-B34 | src/extension.ts:4704 | LOW | HO21 | deferred | Undecided status at 2026-11-14: blur watcher recreate not traced |
| 1018-B35 | src/quotaObservationStore.ts:635 | LOW | HO24 | fixed | deriveQuotaResetEvents + helpers have no production caller (machine check). ~75 lines. Fixed in 4291292. |
| 1018-B36 | src/backgroundWorkState.ts:451 (+58-69, 293-295, 325-333; resourceOwnership.ts:3 | LOW | HO25, HF26 | fixed | pauseBackgroundWork / 'user' pause / 'user-pause' stop condition unreachable;... Fixed in 4291292. |
| 1018-B37 | src/localDataControls.ts:250 | LOW | HO26, HF22 | fixed | shouldClearQuotaObservation test-only; deleted in 9a5363d (2026-11-15) |
| 1018-B38 | src/statusBar.ts:61, 379, 383, 427, 445-465, 471-475 + quotaPaceAdapters.ts:60-7 | LOW | HO27, HF14, HF15 | fixed | previousPace never supplied, adapters' continuous() always true; hasRawClaudePaceNumber duplicates... Fixed in 4291292. |
| 1018-B39 | src/claudeApiClient.ts:283-286 | LOW | HO28, HF19 | fixed | getAccessToken() has no caller; only public method returning the raw OAuth token. Delete. Fixed in 4291292. |
| 1018-B40 | src/extension.ts:673-674 | LOW | HO29 | deferred | settings?/quotaRuntime? optional fallbacks test-only |
| 1018-B41 | src/refreshPolicy.ts:167,178 | LOW | HO30, HF27 | deferred | one-caller wrappers remain |
| 1018-B42 | src/statusBar.ts:228 | LOW | HF16 | deferred | updateUsageData usageLimits param still optional/unused |
| 1018-B43 | src/quotaWindows.ts:53,58 | LOW | HF18 | deferred | QuotaCredits.limit/percent computed, unread |
| 1018-B44 | src/quotaObservationStore.ts | LOW | HF21 | fixed | Repository.state no longer present |
| 1018-B45 | src/extension.ts:451 | LOW | HF23 | deferred | 2.3.x/2.5.0 announcements unreachable on fork versions (memory rule: alias per merge) |
| 1018-B46 | src/currencyDisplay.ts:72 | LOW | HF24 | deferred | legacy 2.3.2 currency migration still present |
| 1018-B47 | src/settings.ts:72-84 | LOW | HF25 | deferred | one-shot migrations with flags still run each activation |
| 1018-B48 | src/refreshDiagnostics.ts:69-74 | LOW | HF28 | deferred | diagnostic logged once per host lifetime per key |
| 1018-B49 | src/extension.ts:1356 | LOW | HF29 | deferred | Undecided status at 2026-11-14: inline copy not traced |
| 1018-B50 | src/extension.ts:411 | LOW | HF30 | deferred | activation awaits scanCodexManifest while P5 flag unset |
| 1018-B51 | src/settings.ts:53 | LOW | HF31 | deferred | maxLength on few settings only; other webview strings unbounded |
| 1018-B52 | src/extension.ts (50 getConfiguration( calls) | LOW | HF32 | deferred | settings read inside hot closures |
| 1018-B53 | src/adviceEffectiveness/remoteAdvice.ts:161 | LOW | AO19, AF6 | deferred | catch discards HTTP status; all failures read "transport failed" |
| 1018-B54 | src/optimizerRequest.ts:58-75 | LOW | AO21, AF8 | deferred | strict parser no CRLF/dash normalisation |
| 1018-B55 | src/advisor.ts:16 | LOW | AO11, AF15 | fixed | Undecided status at 2026-11-14: unused url normalisers not traced Fixed 2026-11-15 in 9a5363d: url normalisers deleted. |
| 1018-B56 | src/versionedPersistence.ts:5 | LOW | AO12, AF16 | deferred | Undecided status at 2026-11-14: unused import not traced |
| 1018-B57 | src/adviceEffectiveness/* | LOW | AO13, AF19 | deferred | guard helpers copy-pasted across modules |
| 1018-B58 | src/preparedRequest.ts:87 | LOW | AO16, AF20 | deferred | Undecided status at 2026-11-14: seal/rehash not traced |
| 1018-B59 | src/httpClient.ts:55,156 | LOW | AO20, AF7 | deferred | response body read without size cap |
| 1018-B60 | src/integration.ts:111 | LOW | AO18 | deferred | Undecided status at 2026-11-14: zero-sample consent not traced |
| 1018-B61 | src/providers/openrouter/openRouterHistory.ts | LOW | AO22 | fixed | 2.19.0 (`2026-12-29/H4`): a new key resets credits and history |
| 1018-B62 | src/extension.ts / preparedRequest.ts | LOW | AF9 | fixed | preparedRequest openai path normalised; not fully checked |
| 1018-B63 | src/adviceEffectiveness/versionedPersistence.ts:457 | LOW | AF10 | deferred | one bad entry invalidates whole advice state |
| 1018-B64 | src/adviceEffectiveness/payload.ts:268-276 | LOW | AF17 | deferred | qualityFlags loop unreachable after throw |
| 1018-merge-F1 | src/extension.ts:912,941 (WHATS_NEW 2.5.0) | MEDIUM | Opus | fixed | Upstream achievements opt-out toast was keyed to literal 2.5.0; fork 2.17.0 entry and ACHIEVEMENT_ANNOUNCEMENT_VERSIONS added. |
| 1018-merge-F2 | .nvmrc:1 | LOW | Fable | fixed | .nvmrc pinned Node 24 while CI uses 26; now 26. |
| 1018-merge-S1 | .github/workflows/publish.yml (build job on workflow_dispatch) | MEDIUM | Astra | fixed | 2.19.1: manual runs build only from the default branch or a `v*` tag |
| 1018-merge-S2 | .github/workflows/publish.yml (tag job if:) | LOW | Fable | fixed | 2.19.1: the tag job runs on push events only |
| 1018-R1 | src/extension.ts:5062 | MEDIUM | security-opus | fixed | Expired token counted as quota failure, backoff up to 1 h; no longer counts (64c8f2b), later 60 s floor (1020-M2). |
| 1018-R2 | src/advisor.ts:147 | MEDIUM | security-opus (LOW), Astra (MEDIUM) | fixed | 400/422 paid resend sent bytes not shown in preview (Jev F2, preview-both); fallback body and SHA-256 now previewed and sealed (64c8f2b). |
| 1018-R3 | src/extension.ts:2778 | LOW | security-opus, claude-index-fable | fixed | Advice reused a render snapshot from an uncommitted index; only committed snapshots reused now (64c8f2b). |
| 1018-R4 | src/claudeApiClient.ts:160 | LOW | security-opus | fixed | Keychain read had no abort signal and could block clear/dispose; signal added (64c8f2b), refined by 1020-M1. |
| 1018-R5 | src/pricing.ts:703 (perf) | LOW | ui-codex-fable | fixed | Family inference ran on every price lookup; direct label match (1d41311, 68a51d9). |
| 1018-R6 | src/pricing.ts:703 (ordering) | LOW | ui-codex-opus | fixed | Cutover ordering priced unlisted Sonnet 5.x labels at Sonnet 5 rates; labels keep own or LiteLLM pricing (68a51d9). |
| 1018-R7 | src/providers/codex/codexIndexClient.ts:82 | LOW | ui-codex-opus, ui-codex-fable | fixed | Late-resolving cancelled pass started queued foreground refresh; guarded (64c8f2b). |
| 1018-R8 | src/providers/codex/codexIndexClient.ts:179 | LOW | ui-codex-fable | fixed | Worker exit without error event left refresh unsettled; fails active refresh, next spawns new worker (64c8f2b). |
| 1018-R9 | src/providers/codex/codexProvider.ts:347 and 4 raw coverage.complete gates | LOW | ui-codex-opus | fixed | Gates now use codexCoverageSettled (9568eda); calibration and codexIndexTrusted left fail-closed on purpose. |
| 1018-R10 | src/webview.ts:7196,7257 (per-model bucket cutover) | LOW | ui-codex-fable | rejected-noise | Bucket priced at today tier; probably the Jev F8 dropped as false positive (F-to-finding mapping not recoverable from files). |
| 1018-R11 | src/extension.ts:1349,1726 (local data copy) | LOW | ui-codex-opus | fixed | Inventory, dialogs and scope labels localized in 8 locales (Jev F10, d199665, 64c8f2b); CHANGELOG claim narrowed (1020-L2). |
| 1018-R12 | src/dashboardRefreshClient.ts:512 | LOW | ui-codex-opus | fixed | Live patch reset the quota-scope select (Jev F11, first deferred, then user said fix all); fixed in 1101 round (a62a602, 55a2b90). |
| 1018-R13 | src/webview.ts:8009,7675 (week rescans) | LOW | claude-index-fable | fixed | Weekly/week-tab rescan per changed refresh (Jev F12); 9974ea7, 820f0a2. |
| 1018-R14 | src/claudeIncrementalIndex.ts:2522 (gitRootCache) | LOW | claude-index-fable | won't fix | Module git-root cache stale for .git created inside a seen project (Jev F13 defer .28); documented ceiling, reload recovers. |
| 1018-R15 | CHANGELOG wording | LOW | main | fixed | Jev F9: changelog wording corrected. |
| 1018-N1 | src/backgroundWorkState.ts:57 | LOW | cleanup builder | deferred | BackgroundWorkBackoffPolicy left in place (cleanup Open note). |
| 1018-N2 | src/extension.ts (usageLimitTracking/language settings) | LOW | host builder | deferred | Those settings still trigger a full reload (host Open note). |
| 1018-N3 | advice structured output | LOW | advice builder | deferred | No DeepSeek fallback if forced tool_choice is rejected; stored comparison envelope unchanged. |
| 1020-M1 | src/claudeApiClient.ts:167 | MEDIUM | Opus | fixed | Window blur killed the Keychain `security` child and dismissed the prompt; caller now races the shared read, kill only on clear/dispose/profile change (4291292). |
| 1020-M2 | src/extension.ts:4998 | MEDIUM | Opus (Astra LOW) | fixed | Unavailable credentials re-ran fetch every refresh; fixed 60 s floor, streak untouched (4291292, refined by 1101-F1). |
| 1020-M3 | src/pricing.ts:675 | MEDIUM | Opus | fixed | SONNET_5_LABEL missed Vertex, Bedrock and proxy labels so cutover skipped; regex widened (4291292). |
| 1020-L1 | src/providers/codex/codexIndexClient.ts:250 | LOW | Opus | fixed | Stale exit of a replaced worker rejected the new refresh; worker identity guard (4291292). |
| 1020-L2 | src/extension.ts:1700 (CHANGELOG claim) | LOW | Opus | fixed | Dialog target prose stays English; CHANGELOG wording narrowed (Jev 0.80). |
| 1020-L3 | src/localDataControls.ts:266 | LOW | Opus | fixed | Dead localDataActionTitle and LOCAL_DATA_SOURCE_EXCLUSIONS removed (4291292). |
| 1020-X1 | src/claudeApiClient.ts:137,178 | MEDIUM | Astra | fixed | Logged raw JSON.parse message of credential JSON; logs error code/name only (4291292). |
| 1020-X2 | src/claudeApiClient.ts:197 | LOW | Astra | fixed | Cached credentials kept after logout; cleared on authoritative absence (4291292). |
| 1101-P1 | src/webview.ts:9269 getUsageAttribution per render | LOW | main (open note of 9974ea7) | fixed | Week/month/all-time attribution memoized per scope kind (820f0a2 -> 4291292). |
| 1101-R1 | tests/perf/measure-v242-money-scope.cjs | LOW | main (builder note) | fixed | Stale version name renamed to measure-money-scope.cjs. |
| 1101-O1 | tests/perf/measure-money-scope.cjs:5,135 | LOW | Opus | fixed | Rename left usage comment and assertion inconsistent; fixed by main (48566dc). |
| 1101-O2 | src/webview.ts:16222 | MEDIUM | Opus (Jev MEDIUM, fix-now .45) | fixed | Scope key provider:oldestAt drifts with 180-day retention; stable host-side keys all/provider/provider:sha256(fp) (55a2b90). |
| 1101-F1 | src/extension.ts:5001 | MEDIUM | Fable (LOW) | fixed | 60 s floor anchored to stale now; counted from fetch end (399c4e8). |
| 1101-F2 | src/webview.ts:9341 | LOW | Fable | rejected-noise | Duplicate memo shape; Jev real .23, no behaviour bug. |
| 1101-AS1 | src/claudeApiClient.ts:125 | MEDIUM | Astra (main rates LOW) | fixed | existsSync before readFile misclassifies absence; read directly, ENOENT = absence (fa5dad0). |
| 1101-merge-F1 | LOCAL-DATA.md:24, LOCAL-DATA.zh-CN.md:42 | HIGH | Fable | fixed | Docs still said expired token is refreshed and written back; corrected (a185731). |
| 1101-merge-F2 | src/claudeApiClient.ts:162 | MEDIUM | Opus, Fable, Astra (LOW) | fixed | currentQuotaIdentitySignal had no abort signal so blur/settings change waited on Keychain prompt; signal forwarded (a185731). |
| 1101-merge-F3 | src/extension.ts:5036 | MEDIUM | Fable (LOW) | fixed | recordClaudeQuotaObservation rejection swallowed with no log; still open at 2026-11-14. Fixed 2026-11-15 in acf7228: quota history write failures logged by error code. |
| 1101-merge-F4 | src/quotaObservationStore.ts:929 | LOW | Opus, Fable | fixed | rememberScopeLabels has no production caller (dead upstream API); still open. Fixed 2026-11-15 in d7631ff: rememberScopeLabels removed. |
| 1101-merge-F5 | src/extension.ts:5076 | MEDIUM | Opus (LOW) | fixed | adoptSharedQuota re-reads credentials every tick on foreign fresh observation; still open. Fixed 2026-11-15 in 0dba2e2: credentials read once per new shared reading. |
| 1101-merge-A1 | src/claudeApiClient.ts (loadCredentials) | LOW | Astra | deferred | Credential file read has no size limit; not triaged by Jev, not fixed. |
| 1114-X1 | src/dataLoader.ts:787 (findSessionFiles via webview.ts:3174) | HIGH (arbiter+Astra MEDIUM) | Fable (MED), Opus (LOW) | fixed | Delete trashes every projects/**/<sessionId> dir, so id memory/subagents trashes auto-memory dirs; report only. Fixed 2026-11-15 in c30d06d: directory match needs UUID id plus sibling `<id>.jsonl`; dialog text and view title come from extension data. |
| 1114-X2 | src/webview.ts:3220-3250 | HIGH (arbiter+Astra MEDIUM) | Opus (MED), Fable (LOW) | fixed | updateSetting/resetSetting accept any key incl. advice.apiUrl and secrets; advice send has no host confirmation; report only. Fixed 2026-11-15 in b659146, 5437149, fb73adb: extension-side modal on advice.apiUrl host change and on secret delete/replace, unknown keys caught, setting messages serialized. |
| 1114-X3 | src/miniMarkdown.ts:63-172 | MEDIUM | Fable | fixed | U+2028/U+2029 in fence/heading line: renderMarkdown never terminates, host OOM (proven by run); report only. Fixed 2026-11-15 in 406dedb, a27c86c: paragraph loop always advances; fence/heading regexes use the `s` flag. |
| 1114-X4 | src/webview.ts:3145 | LOW | Fable | fixed | resumeSession cwd taken from message, not host record. Fixed 2026-11-15 in 3a56763: cwd and sameProject come from extension session data. |
| 1114-X5 | src/miniMarkdown.ts:40-44 | LOW | Opus, Fable | fixed | Emphasis regex rewrites inside generated href. Fixed 2026-11-15 in dd6307b, 8c37baf: emphasis rules no longer touch generated links. |
| 1114-X6 | src/miniMarkdown.ts:47 | LOW | Opus, Fable | fixed | NUL placeholder collision renders "undefined" or duplicates a code span. Fixed 2026-11-15 in 6658137: U+0000 replaced by U+FFFD on input. |
| 1114-L1 | src/advisor.ts:13-37 | LOW | main (tsc strict) | fixed | normalizeOpenAiUrl/normalizeAnthropicUrl unused (same as 1018-B55). Fixed 2026-11-15 in 9a5363d: helpers deleted. |
| 1114-L2 | src/webview.ts:154-155; src/projectUsageMatrix.ts:178,209 | LOW | main | fixed | Unused imports and ~10 production functions only tests call (unused-exports.txt). Fixed 2026-11-15 in 9a5363d, d7631ff: test-only production functions deleted, tests retargeted. |
| 1115-1 | src/settings.ts:869 | MEDIUM | Opus, Fable | fixed | Replace of a stored key needs a modal. 5437149. |
| 1115-2 | src/webview.ts settings handler | LOW/MEDIUM (Jev split, Astra MEDIUM) | Fable, Astra | fixed | Setting messages handled one at a time (race). fb73adb; Astra final look: resolved. |
| 1115-3 | src/webview.ts:2735 | MEDIUM | Opus | fixed | clearAdviceLocalData confirmed by an extension-side local-data modal; client `window.confirm` removed. 5f170c4. |
| 1115-4 | src/quotaObservationStore.ts:752,1042 | MEDIUM | Opus, Fable | fixed | Dropped rows counted and logged; scoped clear rewrites the file. 73968b7; LOCAL-DATA.md in 0961643. |
| 1115-5 | src/extension.ts handleCredentialsChange | MEDIUM (Jev) | Opus | fixed | 2.19.2: the quota stays when the credentials file still holds the same account. Identity = HMAC over `accountUuid` + `organizationUuid` from `claudeAiOauth` (Claude Code 2.1.329 or later writes them at sign-in and copies them on renewal), else over the refresh token. Older logins without ids still go blank on renewal until the next `/login` |
| 1115-6 | src/extension.ts:5084 | LOW | Opus | rejected-noise | Marker keyed on pre-lease observedAt only skips one reuse; own fetch still runs (Jev real 0.23). |
| 1115-7 | src/test/quotaWindowSharing.test.ts | LOW | Opus | deferred | No test for marker reset on generation bump; Fable traced both bump sites (Jev real 0.30). |
| 1115-8 | src/miniMarkdown.ts:33 | LOW | Opus, Fable | fixed | Code span inside a link URL. a27c86c. |
| 1115-9 | src/miniMarkdown.ts:33,100,193 | LOW (Jev 0.67 MEDIUM lean, conf 0.5) | Opus, Fable | deferred | Quadratic link, heading and table regexes; bounded by the 4000-char turn cap (10-12 ms per turn). |
| 1115-10 | src/miniMarkdown.ts:73,100 | LOW | Fable (Opus gave the fix idea) | fixed | U+2028 in fence/heading lines: `s` flag. a27c86c. |
| 1115-11 | src/miniMarkdown.ts:36 | LOW | Fable | fixed | Rejected-scheme URL escaped twice. a27c86c. |
| 1115-12 | src/adviceEffectiveness/versionedPersistence.ts:26 | LOW | Fable | fixed | Test-only toComparableTaskPairs re-export removed. 6c24e00. |
| 1115-13 | src/conversationLog.ts:117 | MEDIUM | Opus | fixed | `/\s+$/` was quadratic (40k spaces 1.06 s, red test 26.9 s); `trimEnd()`. baf8c5b. |
| 1115-14 | src/webview.ts:3190-3199 | LOW | risk hunt (Sonnet) | deferred | Delete loop swallows trash errors; a trash failure shows "not found". |
| 1229-1 | src/pricing.ts parseRuntimePricing | MEDIUM | Opus, Fable | fixed | A LiteLLM price refresh dropped Haiku 5.5's 5x tier for prompts above 100K; the built-in multiplier is carried over. |
| 1229-2 | src/pricing.ts SONNET_55_LABEL | LOW | Opus, Fable | fixed | `5.5` and `-latest` labels missed the price in force before 2026-10-07. |
| 1229-3 | src/webview.ts model row | LOW | Opus, Fable | fixed | Haiku 5.5 rates now show `>100K ×5`. |
| 1229-4 | src/test/pricing.test.ts | LOW | Fable | fixed | Bedrock Haiku 5.5 tier had no test. |
| 1229-5 | CHANGELOG.md | LOW | Opus, Fable | fixed | Wording on Sonnet 5, Haiku 5.5, Codex totals and fast mode. |
| 1229-6 | src/providers/codex/codexIndexLease.ts reapObservedLease | LOW | Fable | fixed | A busy directory after removing a dead owner failed the acquire. |
| 1229-7 | src/providers/codex/codexIndexLease.ts release | LOW | Fable | fixed | Release threw after three busy attempts; the next acquirer reclaims the directory. |
| 1229-8 | src/providers/codex/codexIndexLease.ts acquire | LOW | Fable | fixed | Windows publish retries ran without a pause. Not run on Windows. |
| 1229-9 | src/weeklyValue.ts claudeEquivalentRow | LOW | Fable | deferred | Weekly value ignores `speed` and `inference_geo`; older than this patch (Jev now 0.30). |
| 1229-10 | src/pricing.ts fastModePricing | LOW | Fable | deferred | Fast mode ignores the Bedrock table and prefixed labels; older than this patch (Jev now 0.14). |
| 1229-11 | src/pricing.ts NON_CLAUDE_PRICING | LOW | Fable | deferred | `gpt-5.2-codex`, `gpt-5.1-codex*`, `gpt-5-codex` have no exact price; not on OpenAI's page, upstream carries them, comes with the 2.6.3 merge. |
| 1229-12 | src/pricing.ts getExactModelPricing | LOW | Fable | deferred | Dated ids of new models would be unpriced in weekly value; Anthropic publishes these ids without a date. |
| 1229-13 | src/providers/codex/codexIndexLease.ts observeLease | LOW | Fable | deferred | `lstat` can fail with `EPERM` on a delete-pending directory on Windows; not reproducible here. |
| 1229-14 | src/pricing.ts scaled | LOW | Fable | deferred | Would also scale the long-prompt multiplier; no model has both today. |
| 1229-15 | src/providers/codex/codexIndexLease.ts EMPTY_DIR_STALE_MS | LOW | Fable | won't fix | The 2 s wait is not needed for safety; kept to match upstream. |
| 1229-16 | src/test/claudeIncrementalIndex.test.ts This Week test | LOW | Opus | rejected-noise | Fixture model swapped so the byte-identical check stays strict; the difference is float addition order (max 1.4e-14). |
| 1229-17 | src/dataLoader.ts contextWindowFor | LOW | main | fixed | Haiku 5.5 in 2.19.1 (1M); GPT-6.1 Terra, 6.2 Astra, 6.2 Sol and 6.3 Astra in 2.19.2 (1,050,000, OpenAI model pages) |
| 2026-12-29/H1 | src/extension.ts startCredentialsWatching | HIGH (Jev 2.7/3) | Opus+Fable | fixed | signature compared on restart, dropped debounce counts as change |
| 2026-12-29/H2 | src/extension.ts fetchUsageLimitsNow | MEDIUM | Opus | fixed | fetch without lease when it cannot be created |
| 2026-12-29/H3 | same, force path | LOW-MEDIUM | Opus+Fable | fixed | force skips backoff, does not join an automatic request |
| 2026-12-29/H4 | src/extension.ts refreshOpenRouterCredits | HIGH (Jev 2.9/3) | Fable | fixed | new key resets credits and history; late answer dropped (Astra) |
| 2026-12-29/H5 | refreshClaudeQuotaManually | LOW | Opus | fixed | error caught, cached value kept |
| 2026-12-29/H6 | handleCredentialsChange | LOW | Opus | fixed | old request cancelled |
| 2026-12-29/H7 | src/settings.ts migrateAdviceDefaultFormat | MEDIUM | Opus | fixed | user value only |
| 2026-12-29/H8 | clearClaudeUsageSource | LOW | Opus | fixed | quota times reset too |
| 2026-12-29/H9 | dispose waits for a running agy (30 s) | LOW | Opus | deferred | deferred (Jev 0.37), upstream code, opt-in |
| 2026-12-29/H10 | week data after a late quota | LOW | Fable | fixed | setWeek on a new reset time |
| 2026-12-29/H11 | adoptSharedQuota marker | LOW | Fable | fixed | fixed |
| 2026-12-29/H12 | 2.19.0 announcement lacks v261 | LOW | Fable | fixed | fixed |
| 2026-12-29/H13 | inventory lacks OpenRouter data | LOW | Fable | fixed | row P13 |
| 2026-12-29/C1 | codexIndexLease release unlink | MEDIUM | Fable | fixed | retry on EBUSY/EPERM |
| 2026-12-29/C2 | lease of a dead worker thread | MEDIUM | Fable | fixed | threadId in owner, host reclaims it |
| 2026-12-29/C3 | webview needsManifestVerification | MEDIUM | Fable | fixed | settled coverage |
| 2026-12-29/C4 | annualReview/sources.ts rebuild status | LOW | Fable | fixed | fixed |
| 2026-12-29/C5 | achievement calibration with an unreadable .zst | LOW | Fable | deferred | deferred: the proof needs complete coverage by design; excusing it would record an empty Codex result |
| 2026-12-29/C6 | queued manual Codex refresh fails with `disposed` | LOW | Fable | deferred | deferred: changes worker retirement; next click works |
| 2026-12-29/C7 | agy.cmd timeout kills only cmd.exe | LOW | Fable | deferred | deferred (Jev 0.52): opt-in, cannot be tested without Windows |
| 2026-12-29/C8 | Antigravity model ids outside the label alphabet | LOW | Fable | deferred | deferred (Jev 0.22): no such id known |
| 2026-12-29/D1 | claudeIncrementalIndex.ts manifest of a new unreadable file | MEDIUM | Fable | fixed | fixed |
| 2026-12-29/D2 | worker log line lacks skipped= | LOW | Fable | fixed | fixed |
| 2026-12-29/D3 | telemetry collected twice after hydrate | LOW | Opus+Fable | fixed | fixed |
| 2026-12-29/D4 | restore test lacked week/hour data | LOW | Opus | fixed | fixed |
| 2026-12-29/W1 | local data panel in English in 6 languages | MEDIUM | Opus | fixed | fixed + test |
| 2026-12-29/W2 | dashboardRefreshClient.ts hours overwritten by an Overview patch | MEDIUM | Opus | fixed | fixed |
| 2026-12-29/W3 | attribution Week/Month clipped by the time range | MEDIUM | Opus | won't fix | follow upstream (Jev 0.78), told to the owner, in the changelog |
| 2026-12-29/W4 | OpenRouter page reload after a scroll | LOW | Opus | fixed | fixed + test |
| 2026-12-29/W5 | annualReview/profile.ts:928,964 links to the upstream repository | LOW | Opus+Fable | deferred | deferred (Jev 0.42), told to the owner |
| 2026-12-29/A1 | dashboardSettingRisk compares the host only, not the path | LOW | Astra (HIGH) | won't fix | won't fix now: needs script execution in the webview; https only; every send has its own confirmation |
| 2026-12-29/A2 | first secret set without confirmation | noise | Astra | rejected-noise | nothing is replaced |
| 2026-12-29/A3 | clearing the agy path without confirmation | noise | Astra | rejected-noise | falls back to the default `agy` lookup |
| 2026-12-29/A4 | OpenRouter answer after key removal | LOW | Astra (MEDIUM) | fixed | fixed + test |
| 2026-12-29/A5 | cached Claude credentials after a failed read | noise | Astra | rejected-noise | documented fallback for a short read failure; missing file or Keychain item clears the cache |
| 2191-1 | src/webview.ts scheduleAdviceComparisonProduction | MEDIUM (Jev 2.4/3) | Fable | fixed | a store full of old-profile pairs kept its length, so new pairs were never saved; old-profile entries are dropped at load |
| 2191-2 | src/releaseAnnouncements.ts announcementForUpgrade | LOW (Jev 1.4/3) | Fable | fixed | upgrade straight to a patch release showed no notes; newest unseen notes of the same minor release now show |
| 2191-3 | src/webview.ts scheduleAdviceComparisonProduction | LOW (Jev 1.2/3) | main | deferred | with 200 current pairs stored, newer pairs are not saved; upstream behaviour, saving on every change would redraw on each refresh |
| 2191-4 | .github/workflows/publish.yml release step | LOW | Fable | rejected-noise | a manual run on a `v*` tag replaces the release asset: this is the retry path for a failed release |
| 2192-1 | src/extension.ts handleCredentialsChange | MEDIUM (Jev 1.3/3) | Opus | fixed | a login first seen by a poll kept the previous account's weekly history beside its quota; the branch now switches the fingerprint |
| 2192-2 | src/extension.ts handleCredentialsChange | LOW (Jev 1.5/3) | Fable | fixed | compared with the label from before the file read; now with the current one |
| 2192-3 | CHANGELOG.md 2.19.2 | LOW | Fable, Opus | fixed | names the one-time history restart and limits the claim to logins in the credentials file |
| 2192-4 | src/extension.ts fetchUsageLimitsNow failure path | MEDIUM (Jev 1.8/3) | Opus | deferred | older than this change, macOS Keychain only: no file event, so after a login to another account a rate-limited request keeps the old quota, up to 1 h. Fix-now 0.13: needs new client state and a Mac to test |
| 2192-5 | src/extension.ts handleCredentialsChange | LOW (Jev 0.7/3) | Opus | deferred | older than this change: every rewrite of the file clears the 429 backoff; the client's 60 s pause still applies |
| 2192-6 | src/claudeApiClient.ts quotaIdentity | LOW (Jev 1.2/3, real 0.51) | Fable, Astra (HIGH) | won't fix | a tool that replaces only the tokens and leaves old ids makes the new login look like the old one until the next successful request. No such tool found; writing this file already means control of the login |
| 2192-7 | src/extension.ts commitFetchedQuota | LOW | Fable | rejected-noise | overlapping requests cannot swap labels: tested, separate responses each commit before the next one is read |
| 2192-8 | src/extension.ts credentials watcher | noise | Astra (HIGH) | rejected-noise | 800 ms debounce, same as before, on the user's own screen; the file read adds milliseconds |
| 2192-9 | src/extension.ts existsSync before the read | noise (real 0.13) | Astra, Fable | rejected-noise | a file deleted in between falls back to the Keychain login that is really in use |
| 2192-10 | src/claudeApiClient.ts identity encoding | noise | Astra | rejected-noise | a refresh token never has the form of the `ids` string; forging one needs write access to the credentials file |
| 2193-1 | src/dashboardRefreshClient.ts ccuRestoreRefreshPosition | MEDIUM | main (GitHub UI shard 3/4 of 2.19.2) | fixed | upstream code, older than 2.19.2: a refresh put the focus back two frames later even when the user had moved it, so an arrow key on the tabs could jump back. Failed 8 of 44 repeats without the fix |
| 2193-2 | src/dashboardRefreshClient.ts ccuRestoreRefreshPosition | LOW (Jev 1.02/2, real 0.96) | Fable | fixed | first version of the 2193-1 fix only, never released: with two refreshes inside two frames the focus ended on the earlier control. Overlap test added |

## Open items

Most severe first. Status after the 2.19.3 fix.

1. `2192-4` MEDIUM (macOS Keychain only) `src/extension.ts` fetchUsageLimitsNow: after a login to another account, a rate-limited request keeps the old account's quota.
2. `1101-merge-A1` LOW: unbounded credential file read (`claudeApiClient.ts` loadCredentials).
3. LOW `2191-3`: comparison store stops taking new pairs at 200.
4. `1018-N1..N3`.
5. LOW from 2026-11-15: `1115-7` (no test for marker reset on generation bump), `1115-9` (quadratic link/heading/table regexes, bounded by the 4000-char turn cap), `1115-14` (delete loop swallows trash errors, failure shows "not found").
6. LOW: `1004-8`, `1004-11`, `1018-A73` (latent: no locale string contains an apostrophe today), and the remaining deferred `1018-A*`/`1018-B*` rows. About 4,500 production lines in the 2026-10-18 report were flagged removable or movable to tests; the dead-code blocks not yet deleted are in those rows (unused exports, test-only functions, locale copy in `webview.ts`, duplicated parsers, schema migrations).
7. Sixteen `1018-*` rows have undecided status (not traced at HEAD): A46, A48, A68, A69, A79, A81, A86, B19, B30, B32, B33, B34, B49, B56, B58, B60.
8. Accepted trade-offs from 2026-11-15: link text gets emphasis like plain text; the secret-delete modal shows even when no key is stored; the client still sends dead cwd/title fields; dropped rows found at startup load are logged at the next load.
9. LOW from 2026-12-29: `1229-9` to `1229-14`, and `2192-5`. The Bedrock Sonnet 5 rate stays at $3.30/$16.50 because AWS shows no figure that confirms the cancelled increase.
10. Deferred from the v2.6.3 merge: `2026-12-29/H9`, `2026-12-29/C5`, `2026-12-29/C6`, `2026-12-29/C7`, `2026-12-29/C8`, `2026-12-29/W5`, `2026-12-29/A1`.
11. Also open from the v2.6.3 merge: Antigravity transcripts are read without a size cap; a multi-window lease is stale after 120 s (see `1018-A31`); achievement award price books differ from src/pricing.ts (Sonnet 5 $3/$15, Sonnet 5.5 cache read $0.20, Gemini Flash cache read $0.075) and lack Opus/Sonnet 5.6, GPT-5.1 to 5.3 and Gemini 3.7 Flash; weekly total keeps growing past seven days while an expired token blocks a new reset time.

### Coverage gaps still open

- `webview.ts` outside the message handler (2640-3341) and sink windows: only grep heuristics were applied on 2026-11-14.
- `codexView.ts`, `codexViewComponents.ts`, `i18n.ts` string tables, `webview.ts` CSS (`getStyles`): never read.
- 2026-10-18 denied readers: security-fable, claude-index-opus, refactor-opus; claude-data had only Opus, codex and webview-a only Fable. 2026-10-20 had no Fable reader. Webview-b (`webview.ts` 5799-11413, `conversationViewerHtml.ts`, `miniMarkdown.ts`, `svgEscape.ts`) got its first read on 2026-11-14 for the handler and sinks only.
- Playwright full UI suite not run on 2026-10-18, 2026-11-14 or 2026-11-15; 2026-11-15 ran an 8-spec subset (195 passed). Specs listed but not run: codex-accessibility, achievement-experience.
- Asset downscale of the 11 MB achievement badges (binary assets) not done; `1018-A26` is a partial fix.

## Dependency scan history

| Date | Tool | Lockfiles | Result |
| --- | --- | --- | --- |
| 2026-10-04 | not recorded | n/a | no scan recorded in the round files |
| 2026-10-18 | osv-scanner 2.7.0 (osv-scalibr 0.5.3), image `ghcr.io/google/osv-scanner@sha256:4f3b7e2c64b9d38a5febc5a7e4a3dfef1d1362f726dea7a2ef4762b46469fcd0` | `package-lock.json` (9 packages), `.github/build-tools/package-lock.json` (196) | none |
| 2026-11-01 (fix round, `820f0a2`) | osv-scanner 2.7.0, same image | same two | 2 LOW dev-only, both in `.github/build-tools` (not shipped in the VSIX): GHSA-xcx6-jx8p-x3h5 `@azure/msal-node` 6.0.1 (CVSS 7.5) and GHSA-g3hv-75wg-m249 `minimatch` 10.2.6 (CVSS 6.9). Fixed by user commit `1f4b731` (msal-node 7.1.2 via `@azure/identity` 4.14.1; scoped `minimatch` 11.0.3 override for vsce); proof: `npm audit --audit-level=high` 0, `vsce package` and `verify-vsix.mjs` ok |
| 2026-11-01 (final, `fa5dad0`) | osv-scanner 2.7.0 | both (197 packages in build-tools) | No issues found |
| 2026-11-14 | osv-scanner v2.7.1 | both (9 and 197 packages) | No issues found |
| 2026-11-15 | osv-scanner v2.7.1 | `package-lock.json`, `.github/build-tools/package-lock.json` | No issues found |
| 2026-12-29 (before) | osv-scanner v2.7.1, `npm audit` | same two | 5 in `.github/build-tools` (not shipped): GHSA-cf2h-pxjq-68xw (8.7), GHSA-hqmv-qgp3-jx75, GHSA-c859-jr93-m5j4 `minimatch` 11.0.3; GHSA-wp8c-jm64-5g84 (8.7) `parse5` 8.0.1; GHSA-rfgr-cjwv-66j6 `semver` 7.8.5. The CI audit step exits 1 on them |
| 2026-12-29 (after) | same | same two | No issues found: `minimatch` 11.0.10, `parse5` 8.1.1, `semver` 7.8.6, versions published before 2026-12-15 |
| 2026-12-29 (after v2.6.3 merge) | osv-scanner v2.7.1, `npm audit` | both (36 and 197 packages) | npm audit 0 findings on both lockfiles; osv-scanner: no issues. New dev dependency esbuild 0.28.2 (install script; scripts disabled in CI) |
| 2026-12-29 (2.19.2) | osv-scanner v2.7.1 | both (36 and 197 packages) | No issues found |
| 2026-12-30 (2.19.3) | osv-scanner v2.7.1 | both (36 and 197 packages) | No issues found |

The extension has no runtime dependencies. Supply-chain notes: see `1018-merge-S1` and `1018-merge-S2`.

## UI and test checks history

| Date | Check | Result |
| --- | --- | --- |
| 2026-10-04 | tsc, node suite (also Node 26.10.0), Playwright full suite, perf script | tsc clean, 1260 pass / 0 fail, Playwright 198 passed, `measure-dashboard-reuse.cjs` exit 0 |
| 2026-10-18 | tsc, node suite, tsc strict unused | tsc clean, 2766 tests / 2763 pass / 3 skipped; strict found 21 unused symbols and 1 missing return (`webview.ts:4809`); Playwright not run |
| 2026-10-18 (fix round) | node suite per builder | 2747 to 2783 tests, 0 fail after fixes (3 skipped); week-tab spec and local-data-controls spec added |
| 2026-10-20 | node suite, Playwright week-tab + local-data-controls | 2776 tests / 2773 pass / 0 fail / 3 skipped; Playwright 11 passed (8.6 s) |
| 2026-11-01 | baseline, final node suite, Playwright week-tab + local-data-controls | baseline 2776 / 2773; final 2785 / 2782 / 0 fail / 3 skipped; Playwright 11 passed (10.0 s, final 7.9 s) |
| 2026-11-14 | tsc, node suite in Docker `node:26@sha256:e18c3ccdf7d71619990b0e85639f506e2028a95410999cab24cc373cbd10e0ac`, tsc strict | tsc clean, 2986 tests / 2983 pass / 0 fail / 3 skipped; strict: 16 unused plus 2 missing-return (`webview.ts:5026` intentional); Playwright not run |
| 2026-11-15 (HEAD `2a474ef`) | tsc, node suite in Docker `node:26`, Playwright subset in `mcr.microsoft.com/playwright:v1.64.1-noble` (advice-effectiveness, claude-settings, local-data-controls, project-usage-matrix, api-heatmap, api-heatmap-compact, dashboard-live-refresh, weekly-quota-pace) | tsc clean, 2996 tests / 2993 pass / 0 fail / 3 skipped; Playwright 195 passed (8.2 min) |
| 2026-12-29 | tsc, node suite and `.github/scripts` tests in `mcr.microsoft.com/playwright:v1.66.1-noble` (Node 26.15.1), VSIX build and `verify-vsix.mjs`, Playwright 1.64.1 week-tab, dashboard-live-refresh, local-data-controls (16 passed) | tsc clean; 2879 tests / 2876 pass / 0 fail / 3 skipped; 121 pass; VSIX ok. The baseline had 1 failure: a test with fixed August dates left its 90-day window |
| 2026-12-29 (v2.6.3 merge) | tsc, node suite, VSIX package and verify, UI suite | tsc 0 errors; node suite 3646 pass, 0 fail, 3 skipped (macOS path, 20k-file load test, curl test: run separately, pass); VSIX 2.19.0 packaged and verified (156 files, 9.99 MB). UI suite: 1,259 tests, 1,258 pass; `pricing-catalog.spec.mjs` failed because its fixture called loader methods the fork removed, fixed in `6a3b533` and re-run: pass. All 71 fixtures render for the 4 providers |
| 2026-12-29 (2.19.1) | tsc, node suite as normal user, VSIX package and verify, UI suite | tsc 0 errors; node suite 3,651 pass, 0 fail, 3 skipped (macOS path, 20k-file load test, Azure mock without build tools); VSIX packaged and verified (155 files). UI suite 1,259 of 1,259 pass before the fixes for `2191-1` and `2191-2`; advice, pricing and week-tab specs (40) pass on the final code. GitHub test run for 2.19.0: success |
| 2026-12-30 (2.19.2) | tsc, node suite in `node:26-alpine` as normal user (2 shards plus `.github/scripts`), VSIX package and verify, UI suite in 4 shards with 2 helpers | tsc 0 errors; 3,667 tests, 3,665 pass, 0 fail, 2 skipped; VSIX packaged and verified (155 files); UI suite 1,259 of 1,259 pass. It ran on a copy from before the review fixes; those changed only `extension.js`, which no UI fixture loads |
| 2026-12-30 (2.19.2, GitHub) | run 52635789331 | UI shard 3/4 failed in `v260-navigation-timerange.spec.mjs:17` (333 pass, 1 fail, also on retry) because of `2193-1`; node tests, package and release passed |
| 2026-12-30 (2.19.3) | tsc, node suite in `node:26-alpine` as normal user, VSIX package and verify, UI suite with 4 workers on a shared spec queue (925 s) | tsc 0 errors; 3,667 tests, 3,665 pass, 0 fail, 2 skipped; VSIX packaged and verified (155 files); UI suite 1,261 of 1,261 pass on the committed code |

Astra security passes: 2026-10-18 fix round $0.268, merge-review unlisted; 2026-10-20 $0.172; 2026-11-01 $0.104 (CRED hunks), $0.050 (final look, none), $0.130 (v2.5.1 merge); 2026-11-14 $0.175; 2026-11-15 $0.157 (round 1: markdown none, webview MEDIUM race) + $0.057 (final look, none); 2026-12-29 $0.356 (v2.6.3 merge). 2.19.2: $0.112 (first pass) + $0.107 (final look).
