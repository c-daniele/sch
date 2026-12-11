---
id: TASK-30
title: Upgrade the runtime harnesses to the locally installed releases
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-11T21:41:45Z'
updated_date: '2026-12-11T22:08:16Z'
labels: []
dependencies: []
documentation:
  - docs/specs/platform/runtime-image.md
type: chore
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The maintainer uses newer OpenCode, Claude Code and Pi releases than the runtime image. Use the versions reported by the three local executables as the upgrade targets.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The image and the documented version table pin OpenCode 2.5.1, Claude Code 2.1.346 and Pi 1.9.1 exactly.
- [x] #2 The pinned harnesses retain the CLI, session and model selections used by SCH; the Claude Bedrock pin guard and Pi gateway catalog remain effective.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Compare the installed CLIs, package metadata and session formats with the image contracts.
2. Update pins, their regression test and current documentation; adapt any incompatible integration.
3. Run targeted tests, build and smoke-test the ARM64 image when possible, and record verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
OpenCode 2.5.1: verified authenticated serve, ACP v1 handshake, session export/import to a second database, and two headless turns in one session against a loopback Bedrock endpoint. The session row retained its explicit model; the seeded default sent the 64000-token output cap. Standalone emitted execution success and exited without session.idle. The plugin now emits one local milestone per completed turn, including when both events arrive. The previously failing V1 plugin tests now exercise the V2 event stream and permission evaluations; all 21 OpenCode/Pi plugin cases pass on host and on Linux ARM64.

Claude Code 2.1.346: the previous binary text catalog is gone. The build check uses the effective model selected for each unpinned Bedrock alias, isolated from operator settings and credentials. Opus 5.5, Sonnet 5.5 and Haiku 4.5 pass; stale Opus 5 fails. Sonnet resolves to 4.5 even though the picker advertises 5.5. Checked without network in Linux; a fresh and resumed headless local test used the same transcript at the canonical workspace path.

Pi 1.9.1: the CLI and Node requirement match the build. Pi selected the seeded Bedrock model, recognized both generated gateway providers and appended two offline test turns to the same version-3 JSONL with the SCH role and extension.

The exact local executable versions match the Dockerfile and spec. The isolated CLI suite, tunnel suite and docs verification pass.

The first full container smoke run passed all three dispatcher version checks but exposed a root-owned npm cache: the build check ran npm root -g as root with HOME=/home/sch. Moving the check after USER sch tests the real launch environment and preserves runtime npm installs. The complete image-side Python discovery passed 546 tests; test_db_backup_wal failed at import because its assumed SQLite error does not occur (existing TASK-22).

Also ran two Pi turns through the Linux image dispatcher with the seeded extension and a local model: the JSONL was resumed and there was one turn-end milestone per reply. Pi 1.9.1 has native MCP commands; a freshly seeded SCH Pi workspace lists zero servers. Corrected the guides to distinguish Pi support from the three servers SCH configures only for OpenCode and Claude. The SQLite assertion reproduces on the branch baseline in the previous image.

Final source build: sch-runtime:harness-upgrade (linux/arm64). image/test-local.sh: 145 passed, 0 failed, including all three dispatcher versions, Claude pins in both launch environments and the native npm build as sch. Documentation verification passed. No cloud deployment or live provider calls.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Pinned OpenCode 2.5.1, Claude Code 2.1.346 and Pi 1.9.1, matching the local executables. The image validates Claude’s actual Bedrock aliases as the runtime user, keeps npm writable, and reports completed OpenCode turns even when the standalone process exits before idle. The ARM64 image passed all 145 smoke checks. Verified session resume on all three harnesses, OpenCode handoff and ACP, local OpenCode and Pi milestones, the plugin, CLI and tunnel suites, and docs. The independent SQLite WAL test still fails on both the prior and upgraded environments (TASK-22). No AWS deployment.
<!-- SECTION:FINAL_SUMMARY:END -->
