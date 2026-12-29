---
id: doc-29
title: >-
  2026-12-29 Upgrade the three harnesses and hold Claude Code below the 5.6
  aliases
created_date: '2026-12-29T21:18:15Z'
updated_date: '2026-12-29T21:18:34Z'
labels:
  - journal
---
## Problem

The runtime image was behind the harness releases in daily use: OpenCode 2.5.1, Claude Code 2.1.346 and Pi 1.9.1.

## What changed

OpenCode moved to 2.7.0 and Pi to 1.12.0, both the newest releases. Claude Code moved to 2.1.353 rather than 2.1.358. From 2.1.354 the `opus` and `sonnet` aliases mean the 5.6 models in most Bedrock regions. SCH pins 5.5, and an older pin makes Claude Code offer an upgrade that ends the session, so the image build refuses it. EU regions keep the older aliases, but the image must work everywhere. Moving to 5.6 changes data residency and behavior, so it became a separate task.

OpenCode 2.7.0 adds a permission for scripts that call its own API. The read-only interactive agent now asks before such a call.

## Outcome

Session resume worked on all three harnesses against a local stand-in for Bedrock. OpenCode session export and import, its authenticated server with an injected message, and the editor protocol handshake also worked. The image built on CodeBuild and passed its build-time checks.

Not done: the container smoke test (it needs an ARM Docker host), a deploy, and any call to real Bedrock. The image-side unit suite has the same failures as before the upgrade (TASK-22).

## Lesson

- Build the image on CodeBuild. An ARM build emulated on an x86 machine is far too slow to be useful. The deploy script has no build-only mode, so this build ran its upload and build steps by hand.
- A Claude Code patch release can move what a model alias means. Read its changelog and run the pin check before picking a version.
- The first command of a newer Backlog CLI migrates the project data and rewrites part of `AGENTS.md` without asking. Check the working tree after upgrading it.

See TASK-33, TASK-34 and the [runtime-image spec](../../../docs/specs/platform/runtime-image.md).
