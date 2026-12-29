---
id: TASK-35
title: Keep mounted storage from starting a workspace during the AgentCore V2 build
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-29T22:09:49Z'
updated_date: '2026-12-29T22:52:52Z'
field_updated_at:
  status: '2026-12-29T22:48:22.744Z'
  content: '2026-12-29T22:52:52.940Z'
labels: []
dependencies: []
references:
  - image/app/main.py
  - https://github.com/c-daniele/sch/issues/28
documentation:
  - docs/specs/platform/runtime-image.md
  - docs/specs/platform/runtime-provisioning.md
  - doc-30
decisions:
  - decision-18
modified_files:
  - image/app/main.py
  - image/scripts/harness-wrapper.sh
  - image/scripts/sch-run-profile.sh
  - image/test-local.sh
  - cli/tests/test_run_profile.py
  - docs/specs/platform/runtime-image.md
  - docs/deploy.md
  - .backlog/masterplan/MASTERPLAN.md
  - >-
    .backlog/docs/journal/2026-12-29-Fix-the-AgentCore-V2-snapshot-check-and-roll-out-the-upgraded-image.md
priority: high
type: bug
ordinal: 32000
workflow_history:
  - at: '2026-12-29T22:09:51Z'
    status: In Progress
  - at: '2026-12-29T22:36:53Z'
    checked: {ac: [1, 2, 3]}
  - at: '2026-12-29T22:47:30Z'
    checked: {ac: [4]}
  - at: '2026-12-29T22:48:22Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Two runtime updates failed during the memory warmup. The shim returned HTTP 409 to POST /snapshot-check before any session request. Mount visibility can wake the legacy shell fallback during a build. The deploy must preserve the snapshot guard and all supported ways to start a session.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 With session storage mounted from process start, health checks and both warmup calls leave workspace and writer state untouched.
- [x] #2 HTTP, WebSocket and direct CommandShell sessions can each start bootstrap once, with the hook still rejecting a session that has started.
- [x] #3 A regression test covers the failed sequence, and rollout guidance distinguishes the image to rebuild from the revision that rollback left active.
- [x] #4 The corrected image reaches the dev DEFAULT endpoint with both warmup calls successful, and a disposable session starts and stops without a model invocation.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Correlate CloudFormation events with AgentCore versions and build logs. Reproduce the failed warmup with storage mounted.
2. Require an explicit request for native bootstrap. Preserve client hints, the mount restore wait and the snapshot guard. Cover direct launch, including a nonzero mount settle window.
3. Run the local ARM64 and unit tests and update rollout guidance.
4. With operator approval, check the deployment settings, build harness-upgrade-fixed on CodeBuild, deploy in dev, verify both warmups and the live digest, and start and stop one disposable session without a model invocation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
CloudFormation events and the AgentCore build streams show the same POST /snapshot-check response (HTTP 409 in memory warmup) on December 12 and 29. The second attempt used the expected harness-upgrade digest. Its first hook came about 1.7 seconds after shim startup, after the one-second mount probe. DEFAULT is READY on revision 7 after rollback with the previous image on V2 and no hook. Read-only inspection only.

Local ARM64 reproduction: identical main.py and startup profile to the checked-in shim. After a healthy ping and two seconds with no invocation, the memory hook returned 409 with a tmpfs at /mnt/workspace and 204 without it. A local experimental image had an unmerged shell request marker. Use that idea with the mount check for native sessions, and keep shell requests out of the snapshot.

The shim now needs an explicit request from a PTY login or direct dispatcher plus mounted storage for the native fallback. The warmup checks for pending requests as well as bootstrap and writer state. With the checked-in changes mounted over the ARM64 test image, the two hook calls returned 204 with storage visible, and a later check returned 409 after a real HTTP invocation. The PTY login also reached readiness without an invocation. 683 CLI tests (including two new login cases), 226 infra tests and the targeted shim suites passed.

The operator approved build, deployment and a disposable, model-free smoke test after the reset and cost warning. No runtime log streams showed new activity after rollback; the regional active session metric returned no data. Manual ARM64 checks also passed for WebSocket-first file sync, a direct harness, mixed entry points starting a single bootstrap, a pending shell without a mount, and rejection of an existing writer token.

Preflight: verified that the target ECR tag was unused, bootstrap and pre-V2 runtime templates matched the deployed templates apart from punctuation encoding, and the runtime template delta was limited to V2 and the build hook. The active deploy switches matched defaults, no plane deletions were planned, and the CodeBuild context had no unexpected files or CA certificates.

A second test with a nonzero storage settle window exposed two consecutive waits on direct launches: the shim first waits for a backend payload that a native shell never sends, then waits for the mounted filesystem to settle. At the defaults this takes at least 240 seconds, beyond the dispatcher wait of 220 seconds. Skip the payload wait only for explicit native requests; preserve the full mount restore window and normal client hints.

With a five-second restore window and a nine-second dispatcher budget, direct startup previously launched the harness before readiness. After the change the same test reached readiness after exactly one restore wait. A separate HTTP test sent an initial payload without a backend followed by an s3 hint and verified the hint still selected the S3 root. The owner, presence, prepare-run, Telegram lifecycle and user provider key suites passed (114 tests).

The final local linux/arm64 image passed all 148 image/test-local.sh checks. A WebSocket-first file-sync connection on that build also reached a ready S3 workspace after 204 responses to both hook calls. The local build used the project corporate CA path in a private, separate build context after the plain Amazon Linux build failed TLS verification. No CA files were added to the checkout or the AWS build inputs. Docs verification and git diff --check passed.

On 2026-12-29 the approved build succeeded. CloudFormation updated only the runtime and watchdog and reached UPDATE_COMPLETE at 22:45 UTC. Both memory and disk calls succeeded in the AgentCore build logs. DEFAULT served READY revision 8 on V2 with the hook enabled. ECR, the stack and the live container URI matched. An unnamed test session returned HTTP 200 on noop, info and noop, reached ready with seed_verified true, reported OpenCode 2.7.0 installed and returned HTTP 200 on stop. No model invocation, named workspace, live restore or metering comparison.

The tunnel test suite passed before publication. GitHub issue #28 tracks the maintainer-approved fix for review.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The V2 build can see mounted storage before a user arrives. Requiring a native shell or dispatcher request prevents early workspace initialization and keeps both snapshot checks active. A direct launch now waits once for the mount while HTTP and WebSocket clients retain backend selection. Verified 148 ARM64 image checks, 683 CLI and 226 infrastructure tests, targeted shim suites and docs. Deployed harness-upgrade-fixed to dev in eu-west-1. Both warmups and a disposable session passed on revision 8. Checkpoint recovery and inference remain separate operator checks.
<!-- SECTION:FINAL_SUMMARY:END -->
