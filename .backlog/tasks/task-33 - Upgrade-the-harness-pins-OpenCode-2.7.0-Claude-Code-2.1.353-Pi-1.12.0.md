---
id: TASK-33
title: 'Upgrade the harness pins: OpenCode 2.7.0, Claude Code 2.1.353, Pi 1.12.0'
status: Done
assignee:
  - '@pi'
created_date: '2026-12-29T20:38:15Z'
updated_date: '2026-12-29T21:18:34Z'
field_updated_at:
  content: '2026-12-29T21:18:34.561Z'
  status: '2026-12-29T21:18:34.561Z'
labels: []
dependencies: []
modified_files:
  - image/Dockerfile
  - image/app/test_runtime_dependency_pins.py
  - image/opencode-templates/agents/remote-interactive.md
  - docs/specs/platform/runtime-image.md
  - docs/harnesses.md
type: chore
ordinal: 30000
workflow_history:
  - at: '2026-12-29T20:38:16Z'
    status: In Progress
  - at: '2026-12-29T21:18:34Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Move the runtime image to newer npm releases: OpenCode 2.5.1 -> 2.7.0, Claude Code 2.1.346 -> 2.1.353, Pi 1.9.1 -> 1.12.0. OpenCode and Pi are at the newest release. Claude Code is held below 2.1.358 on purpose (maintainer choice): from 2.1.354 the Bedrock opus and sonnet aliases are 5.6 in most regions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The image, its pin test and the runtime-image spec pin OpenCode 2.7.0, Claude Code 2.1.353 and Pi 1.12.0 exactly
- [x] #2 The CLI, session, plugin and model behavior SCH relies on is verified on the new versions
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Compare CLI help, package metadata and session formats between old and new versions.
2. Update pins, the pin test and docs; adapt any incompatible integration.
3. Run unit, plugin, tunnel and docs checks; build the image on CodeBuild without deploying.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified on x86 with npm packages against a local fake Bedrock: session resume on all three harnesses; OpenCode export/import, authenticated serve with prompt injection, ACP initialize. CLI, tunnel, plugin and docs checks pass; image/app unit failures match main (TASK-22). Added opencode_api: ask to the remote-interactive agent (OpenCode 2.7.0).
Image built on CodeBuild (build only, tag harness-upgrade, no deploy): all build-time asserts pass. image/test-local.sh not run.
Open question: Claude Code is at 2.1.353, not 2.1.358. From 2.1.354 the Bedrock opus/sonnet aliases are 5.6 in most regions, so the 5.5 pins fail the build check; waiting for the maintainer's choice.

Maintainer chose to stay on 2.1.353; the 5.6 move is a separate task. image/test-local.sh needs an arm64 Docker host and was not run; no deploy and no live Bedrock call.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Pinned OpenCode 2.7.0, Claude Code 2.1.353 and Pi 1.12.0; the remote-interactive agent now asks before OpenCode API calls. Verified: session resume on all three harnesses against a local fake Bedrock, OpenCode export/import, authenticated serve and ACP initialize, CLI, tunnel, plugin and docs checks, and a CodeBuild image build (tag harness-upgrade). Not verified: image/test-local.sh, deploy, live Bedrock. image/app unit failures match main (TASK-22). Claude Code held below 2.1.358 by choice (TASK-34).
<!-- SECTION:FINAL_SUMMARY:END -->
