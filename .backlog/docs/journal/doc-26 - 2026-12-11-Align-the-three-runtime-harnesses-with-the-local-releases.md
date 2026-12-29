---
labels:
  - journal
id: doc-26
title: 2026-12-11 Align the three runtime harnesses with the local releases
type: other
created_date: '2026-12-11T21:55:44Z'
updated_date: '2026-12-11T22:07:04Z'
---
# 2026-12-11 Align the three runtime harnesses with the local releases

[Task](../../tasks/task-30%20-%20Upgrade-the-runtime-harnesses-to-the-locally-installed-releases.md) · [Runtime image](../../../docs/specs/platform/runtime-image.md) · [Telegram milestones](../../../docs/specs/access-surfaces/telegram-notifications.md)

## What changed

The runtime had fallen behind the maintainer’s machine. The image now pins the versions reported by the local executables: OpenCode 2.5.1, Claude Code 2.1.346 and Pi 1.9.1.

The Claude upgrade broke the build check that prevents a fresh workspace from prompting for a model upgrade. The check now asks the binary which Bedrock model each alias selects in a clean environment. The existing model pins pass. Running the check as the workspace user also keeps its npm cache writable.

A headless OpenCode task can exit successfully before announcing that its session is idle. SCH now sends the final assistant text on completion and suppresses a second notification if idle follows. Pi supports MCP natively; SCH still configures its bundled servers for OpenCode and Claude Code only.

## Outcome

All three harnesses resumed a conversation in local tests. OpenCode exported and imported a session and retained the configured Bedrock output cap. Two completed turns each on OpenCode and Pi produced one local notification per reply. The ARM64 image passed all 145 smoke checks. The separate Python suite still hits the SQLite test premise tracked in TASK-22; the same assertion fails on the previous image. No AWS deployment was needed.

## Lesson

A picker label is a poor way to check an alias. In this release the picker advertises Sonnet 5.5 while the unconfigured Bedrock `sonnet` alias resolves to Sonnet 4.5. Comparing a pin with the resolved alias preserves the first-launch safeguard without forcing an unnecessary model change.
