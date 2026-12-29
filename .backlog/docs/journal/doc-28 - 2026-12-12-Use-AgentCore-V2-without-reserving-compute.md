---
labels:
  - journal
id: doc-28
title: 2026-12-12 Use AgentCore V2 without reserving compute
type: other
created_date: '2026-12-12T14:33:39Z'
updated_date: '2026-12-12T14:37:55Z'
---
SCH used AgentCore V1. A short-lived build could leave the rest of a long coding session billed at its peak memory use. We chose V2 to reclaim memory that agents release and start fresh microVMs from a prepared image, while keeping consumption pricing and the existing workspace storage choices.

The shared runtime and isolated runtimes now request the same platform. The first rollout needs an image built with this change. The deploy checks the image before AWS accepts its snapshot, and a workspace starts only in a session. All 147 local ARM64 image checks passed. Other local checks covered WebSocket-first startup and the handover of checkpoint ownership. The AWS rollout and its actual cost and latency remain untested.

## Lesson

A V2 snapshot belongs to a runtime version, not to a workspace. Any writer identity created before the snapshot would be shared by every session restored from it.

[TASK-32](../../tasks/task-32%20-%20Use-AgentCore-platform-V2-with-consumption-pricing.md) · [Runtime provisioning](../../../docs/specs/platform/runtime-provisioning.md)
