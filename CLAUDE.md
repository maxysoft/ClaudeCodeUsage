# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Communication style

**This rule is mandatory and applies from the very first message of every session, including new sessions, compacted sessions, and resumed sessions.**

At the start of every session, invoke `/caveman wenyan` automatically — do not wait for the user to ask.

**Internal reasoning**: always use caveman wenyan — 思考用文言，精簡不失技術。

**Intermediate updates** (tool-call narration, progress notes, mid-task status): always use caveman ultra — maximum compression, no articles, abbreviate prose words, arrows for causality.

**Final response / summary**: always write in normal mode — full sentences, standard English, no caveman compression. The closing summary visible to the user must be clear and professional regardless of active caveman level.

**Enforcement**: if the session hook activates a different caveman level, the project CLAUDE.md takes precedence.

## Project policy

Compatibility entry point for Claude Code. `AGENTS.md` is the canonical repository policy;
read and follow it before changing this repository. The
faithful maintainer review copy is `AGENTS.zh-CN.md`.
For PR integration, follow its [Git and release discipline](AGENTS.md#git-and-release-discipline):
default to Squash and merge, one commit per PR on `main`, while retaining local
stage commits until merge for verification and rollback. Normal or rebase merges
require an explicit maintainer exception; preserve original PRs and truthful credit.
Use its task-scoped documentation routes rather than loading every historical
plan. Verify the actual checkout/branch and current local handoff before a
version-specific task; a source manifest version is not proof of publication.

Follow the expanded `.jsonl` / `.jsonl.zst` usage allowlist in `AGENTS.md`; source logs remain read-only.

Claude-specific compatibility notes:

- From v2.3.0 the product monitors more than one provider: Claude is the
  primary provider; Codex ships as a beta provider using local logs and clearly
  labelled API-equivalent cost estimates, never a bill or subscription charge.
  Codex is also a development tool for this repository — do not conflate the
  two roles.
- Claude conversation JSONL is read-only. Claude OAuth credentials are
  read-only too: this fork never refreshes or writes them (an expired token
  leaves the quota unavailable until Claude Code refreshes it). Do not
  reintroduce a refresh or credential write path.
  The existing opt-in, exactly confirmed single-log move to OS trash is separate
  from read-only usage ingestion and derived-data clearing, not an agent permission.
- Claude runtime usage refreshes go through `claudeIncrementalIndex.ts`; do not
  restore the old full-corpus read and full-record aggregation path after each
  watcher event.
- JSONL activity may tune the quota-cache TTL, but polling always follows
  `refreshInterval`; do not restore a hidden active polling override.
- Do not create a second policy source here. Update `AGENTS.md` and its Chinese
  review copy when repository rules change.
- F5 and installed-VSIX smoke tests use fully isolated writable state. A separate
  window is insufficient; follow `tests/native/README.md` without replacing daily Code.

## Fork-exclusive features

This fork (`maxysoft/ClaudeCodeUsage`) retains features on top of upstream
(`jack21/ClaudeCodeUsage`) that are not part of the canonical `AGENTS.md`
policy. When merging upstream changes, these must survive:

- "This Week" tab, Claude only (`tab-week`, `renderWeekData()` in
  `src/webview/panels/weekPanel.ts`, `week-reset-banner` in
  `src/webview/styles/dashboard.css`, `weekData`/`weekResetsAt` plumbing in
  `src/webview.ts`). `weekData` and `weekResetsAt` are the last two `updateData`
  parameters, after every upstream parameter; new upstream parameters go before
  them. The tab follows the billing week, not the global time range.
- OpenRouter provider tab (`src/providers/openrouter/`, `openrouter.enabled`,
  `openrouter.apiKey` in SecretStorage).
- `src/statusBar.ts` — three cost segments shown together in the status bar:
  today's total (`$(pulse)`), this workspace's cost today (`$(folder)`), and
  the current session's cost (`$(history)`), each with its own tooltip column
  in `createTooltip()`.
- `src/webview/**` — "Get AI Advice" button and its Insights-tab shortcut use an
  inline SVG lightbulb icon, never the `✨` emoji.
- `package.json` — `"publisher": "maxysoft"` and fork-specific
  `description`/`author`/`contributors`/`repository` fields.
- `CHANGELOG.md` — this fork keeps its own changelog framed as changes to this
  fork compared to upstream; do not replace it with upstream's raw
  `CHANGELOG.md` content.

See `CHANGELOG.md` for the version this fork is currently aligned with upstream.

## Documentation Maintenance

**IMPORTANT**: When updating README.md, you MUST simultaneously update all language versions
(see `AGENTS.md` for the authoritative list, currently `README.md`, `README-en.md`,
`README-zh-TW.md`, `README-zh-CN.md`, `README-ja.md`, `README-ko.md`, `README-id.md`,
`README-de-DE.md`, `README-pt-BR.md`, `README-tr.md`, and `README-fr.md`).
This ensures consistency across all documentation and maintains the multi-language support
that users expect.
