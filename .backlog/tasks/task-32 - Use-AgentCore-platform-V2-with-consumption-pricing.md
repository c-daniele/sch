---
id: TASK-32
title: Use AgentCore platform V2 with consumption pricing
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-12T14:27:52Z'
updated_date: '2026-12-12T14:37:58Z'
labels: []
dependencies: []
references:
  - >-
    https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-v2-optimize.html
type: enhancement
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
New SCH sessions should benefit from snapshot-based startup and memory reclamation without a committed compute baseline. The change is to the repository; a live rollout is separate.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Shared and isolated runtimes explicitly select platform V2 with consumption pricing.
- [x] #2 The platform snapshot contains no workspace bootstrap or checkpoint writer identity; session initialization still works for supported entry points.
- [x] #3 Deploy guidance, regression tests and release checks cover the new platform and its image requirement.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Pin the shared and isolated runtime templates to V2 without resource configurations. Reject a pre-migration image during the platform build.
2. Delay session work until a real request or the managed session mount, and mint the checkpoint writer token when claiming the workspace. Preserve native shell and WebSocket startup.
3. Exercise the template and shim paths locally, update the provisioning and cost guidance, and record the outstanding live rollout check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Regional CloudFormation schema lookup (eu-west-1) and rendering checks passed for both runtime resources; 226 infrastructure tests passed. An offline ARM64 session accepted both build-hook calls without selecting a workspace, then bootstrapped via a WebSocket-first fs connection. Separate shim tests checked that a resumed microVM fences the prior writer.

The new shim also reached readiness in Docker via HTTP-first and via an attached session mount with no HTTP/WebSocket call. The unmodified previous image returned HTTP 404 at the build-hook path, which a V2 build treats as failure. No AgentCore runtime or workspace was changed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Both templates now deploy ARM64 V2 microVMs with consumption pricing; the build hook prevents old images or initialized workspace state from becoming a session snapshot. Bootstrap still supports HTTP, WebSocket and direct shells, and checkpoint ownership is minted per VM. The first rollout needs an image-building deploy. Verification: local ARM64 image built with the corporate CA path, all 147 image smoke checks passed, 681 CLI and 226 infrastructure tests passed, relevant shim tests and documentation checks passed, and both V2 configurations validated against the eu-west-1 CloudFormation schema. No AWS deploy, live persistence test, or cost/latency benchmark was performed.
<!-- SECTION:FINAL_SUMMARY:END -->
