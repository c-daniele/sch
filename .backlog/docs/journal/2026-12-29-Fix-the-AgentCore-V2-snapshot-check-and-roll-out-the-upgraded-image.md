---
id: doc-30
title: 2026-12-29 Fix the AgentCore V2 snapshot check and roll out the upgraded image
created_date: '2026-12-29T22:47:40Z'
updated_date: '2026-12-29T22:47:58Z'
labels:
  - journal
---
## Problem

Two updates rolled back during the first AgentCore V2 warmup. The previous local check simulated a build with no storage attached. With storage already visible, SCH treated the mount as a new session and began preparing a workspace. The snapshot check correctly rejected that state.

## What changed

SCH now waits for an actual session request. A terminal or a directly launched harness can request startup before the shim is listening. Those callers wait for the mounted files to settle without a second wait for a message they never send. The local image checks now simulate the mounted build and both direct entry points.

## Outcome

The rebuilt image passed all 148 local checks. CodeBuild published `harness-upgrade-fixed` and the shared dev endpoint in `eu-west-1` reached revision 8 on V2. Both warmup phases passed. A disposable session reached readiness, reported OpenCode 2.7.0 and stopped successfully. This check used no existing workspace and made no model call.

## Lesson

A mount can be present during an image build. Test startup with the mount in place before the first request. After a failed deployment, check the live endpoint: the rollback in this incident restored the previous image on V2 without its snapshot check.

[TASK-35](../../tasks/task-35%20-%20Keep-mounted-storage-from-starting-a-workspace-during-the-AgentCore-V2-build.md) · [Runtime image, R48](../../../docs/specs/platform/runtime-image.md) · [Deploy guide](../../../docs/deploy.md)
