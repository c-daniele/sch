# SCH Masterplan

> **Always-current plan.** Start here — human or agent — to see where the project is.
> Updated after every completed task. Work in flight is tracked in
> [Backlog](../tasks/) (`backlog task list --plain`); durable decisions live in
> [Decisions](../decisions/) (`backlog decision list --plain`); history lives in the
> [journal](../docs/journal/) (`backlog doc list --plain`).

## Where we are

SCH is an operational serverless coding harness running AI coding agents (OpenCode, Claude Code, Pi) in disposable, checkpointed cloud microVMs on AWS Bedrock AgentCore. The core loop, S3 checkpoint durability, tunnel transports (`attach`, `acp`, `web`, `sync`), Telegram supervision, IAM workspace registries, git-native parallel sessions, linear bootstrap installation, and two-command teardown are implemented and specified. Opt-in per-principal workspace isolation (`ISOLATED_PRINCIPALS`: one locked plane per listed user, provisioned at deploy time) is implemented, specified, documented and verified live with two IAM users (TASK-20, `bin/verify-isolation.sh` 37/37 on 2026-09-29). On an isolated stack Telegram binds to one listed principal (`TELEGRAM_PRINCIPAL`, TASK-29, decision-17): only that plane carries the token, the chat id, the table names and the Telegram policy, the deploy refuses the Telegram switches without it, and the watchdog never announces another owner's workspace in the bound chat; the Telegram session policy is a customer managed policy. Not exercised live yet. `sch handoff` accepts an opencode-only `--harness` flag. `sch task --handoff` combines local-session export, `--branch` seeding, remote import, and headless submission with implied `--continue` in one command. `sch run --continue` resumes the harness's latest session in the TUI (all harnesses, degrade-to-fresh). Both `sch task --continue` and `sch run --continue` resolve the session only after the workspace is ready, so they resume the pre-stop session even on a cold boot; `sch status` shows whether a task resumed a prior session. The runtime references its image by digest, so every deploy that rebuilds the image is a new runtime version running that build; `sch deploy -s` deploys stack changes in place. `sch list` and `sch status` show the mirror-sync local binding path alongside the git-native branch. On opencode `sch task --continue` without `--model`, the shim forwards the resumed session's stored model and reasoning-effort variant, so a headless continuation keeps the TUI selection (spec: headless-task-execution R8a). Provider availability for that forwarding counts stored OpenCode credentials and staged API keys, not just the seeded config, so OAuth- and key-backed models are preserved rather than overridden. An explicit per-invocation effort is available headlessly via `sch task --variant <name>` (opencode only); `sch run --variant` is rejected because the TUI defines no such flag.

The runtime templates select AgentCore platform V2 with consumption pricing (TASK-32, decision-18). The platform snapshot contains no initialized workspace or checkpoint writer identity. The first V1-to-V2 rollout needs an image-building deploy. See [runtime provisioning](../../docs/specs/platform/runtime-provisioning.md).

The image pins **OpenCode 2.7.0** (`@opencode/cli`), Pi 1.12.0 and Claude Code 2.1.353 (TASK-33). Claude Code is held there on purpose: from 2.1.354 the Bedrock `opus` and `sonnet` aliases are 5.6 in most regions, which the 5.5 pins do not satisfy (TASK-34). OpenCode 2 is a client/server release; SCH keeps its 1.x process topology (decision-10): TUI and headless tasks run `--standalone`, and the shim supervises one authenticated `opencode serve` on :4096 for `sch attach`, `sch web` and Telegram injection, with a per-microVM password minted by the shim and handed to clients out of band of the argv. The headless argv is `opencode run --standalone [--session] [--model provider/model#variant] [--agent] --auto -- <prompt>`; `sch run --model` reaches the TUI through `OPENCODE_CONFIG_CONTENT`; the Telegram plugin uses the 2.x plugin API. Sessions live in `session_v2`, credentials in the `credential` table; 1.x sessions are not migrated (fresh installation). Operators need OpenCode 2 locally for `sch attach`/`sch handoff`. OpenCode 2 sends Bedrock no output cap unless configured (Bedrock then caps Claude at 4096 tokens), so the seeded `opencode.json` declares `providers.amazon-bedrock` in the native V2 shape (never mixed with the V1 `provider` block, which OpenCode would then drop) with a per-model `inferenceConfig.maxTokens` for the default model and the main global/EU Claude profiles (TASK-9, decision-12; fresh workspaces only).

Claude Code defaults to Fable 5.1 (Global), Opus 5.5 (EU, also offered in the Global picker row), Sonnet 5.5 (Global) and Haiku 4.5 (EU). The image build checks that the Opus, Sonnet and Haiku pins meet the pinned binary's Bedrock alias targets (TASK-26, decision-16, runtime-image R12/R12a/R12b). An older pin offers a model upgrade whose restart ends the AgentCore session. With the Opus 5.5 pins and `DISABLE_AUTOUPDATER=1`, a fresh workspace on Claude Code 2.1.287 stayed open through the first-run dialogs. The default Opus alias needs Bedrock access to Opus 5.5 in the operator's account.

The first-boot clone keeps `SCH_REPO_TOKEN` out of the workspace (TASK-10, runtime-image R22): the token reaches git through an environment-reading credential helper, `origin` is token-free, and each boot scrubs embedded passwords from the `origin` of worktrees cloned by earlier images. Checkpoints taken before the fix still hold the token, so the guides tell affected users to rotate it.

The post-restore environment rebuild is lockfile-only and never changes the repository (TASK-21, decision-13, workspace-checkpointing R21): `npm ci`, `uv sync --frozen`, or a project-local `.venv` for `requirements.txt`; projects without a lockfile are skipped with `no-lockfile`, and a guard reverts any stray repo change. Optional extras and custom install commands are not reproduced. The outcome is in shim `info` (`checkpoint.env_rebuild`) and `sch status --live`.

The CLI caches the runtime ARN and checkpoint bucket per AWS account, region and stack under `~/.config/sch/stack-outputs/` (TASK-25, decision-15, cli-cross-platform R9a). The account comes from one `sts get-caller-identity` per command, about 0.6 s, skipped when `SCH_RUNTIME_ARN`/`SCH_CHECKPOINT_BUCKET` are set. `sch status` reports `state: none` only for a missing status object; any other read failure exits 1 with the bucket, key and AWS error (headless-task-execution R17). Existing uv or pipx installs pick up these CLI changes after a reinstall.

This repository was published as a fresh history: the specifications under `docs/specs/` are the normative description of current behavior, the guides under `docs/` explain how to use and operate it, and this plan starts empty. New work begins with a Backlog task; completed work is recorded in the journal below and linked here.

## Active work

TASK-33 operator follow-up: the upgraded image is built on CodeBuild and pushed under the tag `harness-upgrade` (dev, `eu-west-1`), not deployed. `infra/deploy.sh -s -v harness-upgrade`, with the usual deploy switches, points the runtime at it. The `sch-dev-runtime` stack was in `UPDATE_ROLLBACK_COMPLETE` (last update 2026-12-12, cause not investigated). `image/test-local.sh` and a live Bedrock call were not run. TASK-34 tracks Claude Code past 2.1.353 and the 5.6 models.

TASK-32 operator follow-up: deploy the V2-compatible image, confirm the platform in the deploy output and exercise cold start and checkpoint restore. No AWS rollout or comparison of metered usage has been performed.

TASK-29 (Telegram bound to one listed principal on isolated stacks) is merged into `main`. Operator-side checks left: deploy with `TELEGRAM_PRINCIPAL` on the isolated stack (the first deploy also swaps the shared role's inline Telegram policy for the managed policy), then run `bin/verify-telegram-notifications.sh` and `bin/verify-telegram-interaction.sh` as the bound principal with `TELEGRAM_PRINCIPAL` exported. Per-owner Telegram (one bot per principal) stays a follow-up, not tracked yet.

TASK-27 (why a Claude Code self-restart ends an AgentCore session) and TASK-28 (retag older `TASK-26` references to the GitHub access work, decision-7) are open follow-ups to TASK-26.

TASK-20 (per-user workspace isolation, runtimes provisioned at deploy time) is done: five slices (decision-14 and the spec [`per-principal-isolation.md`](../../docs/specs/security/per-principal-isolation.md), owner-scoped storage and shim, per-principal plane stacks and deploy, registry owner mapping and CLI, verify scripts and guides) and the operator-side live check on 2026-09-29: a stack deployed with two listed IAM users and one unlisted user passed `bin/verify-isolation.sh` with 37 checks (join, stop and exec on another user's session denied by the resource-based policies; cross-owner reads denied from the CLI and from inside the agent's microVM; unlisted caller refused with the entry to add). The spec is Implemented. Left open: an Identity Center (`sso:`) owner was never exercised live, and the registry DELETE times out (Lambda and client at 10 s) while AgentCore is still stopping a live microVM; the resumable deletion recovers on retry, and a follow-up task is proposed. The first deploy of the managed-policy template may give running sessions a few seconds of AccessDenied while the inline policy is replaced. On 2026-09-30 removing a principal was exercised live (plane deleted, nothing left), the documented minimal caller policy was confirmed as the only SCH grant of a listed user, and a stack update exposed a CloudFormation change unrelated to isolation (GetAtt Arn on a legacy AWS::Events::Rule fails; the watchdog permission now builds the ARN). TASK-7 (harness pins: OpenCode 2.0.18, Pi 0.87.1, Claude
Code 2.1.282) is done and recorded below; its live-AWS follow-ups — first
deploy of the OpenCode 2 image, Bedrock through the execution role on 2.x,
the Telegram plugin end to end, `bin/verify-remote-ui-tunnel.sh` /
`verify-handoff.sh` / `verify-headless-tasks.sh`, and the memory profile of
`opencode serve` under AgentCore billing — are operator-side and named in the
task summary. TASK-9 (seeded Bedrock output caps) is done; its image build with
`image/test-local.sh` and a live Bedrock call on a listed model join those
operator-side follow-ups. TASK-10 (clone token kept out of the workspace)
is done; its in-image run (`image/test-local.sh`) and a live clone of a real
private repository are operator-side too. TASK-21 (repo-neutral post-restore env rebuild) is done; a cold restore of a real Node/Python workspace in a live microVM is its operator-side check. TASK-22 tracks seven image-side
tests that fail when the suite runs outside the container. Earlier follow-ups from TASK-1 (billed-peak re-run, caps-on
comparison, fresh bootstrap, full `verify-l2.sh` cycle, alarm threshold)
remain operator-side too. `backlog task list --plain` shows the completed tasks.

## Durable decisions

Architecture decisions are recorded in [`.backlog/decisions/`](../decisions/) (`backlog decision list --plain`):

- [`decision-1`](../decisions/decision-1%20-%20Install-client-directly-from-git-repository.md): Install client directly from git repository
- [`decision-2`](../decisions/decision-2%20-%20Defer-PyPI-publication.md): Defer PyPI publication
- [`decision-3`](../decisions/decision-3%20-%20Make-CodeBuild-the-default-image-build-path.md): Make CodeBuild the default image build path
- [`decision-4`](../decisions/decision-4%20-%20Optional-features-are-deploy-time-switches-with-inert-defaults.md): Optional features are deploy-time switches with inert defaults
- [`decision-5`](../decisions/decision-5%20-%20Retire-OpenSpec-in-favor-of-domain-specs-under-docs-specs.md): Retire OpenSpec in favor of domain specs under docs/specs
- [`decision-6`](../decisions/decision-6%20-%20Use-managed-AWS-MCP-Server-via-pinned-proxy-instead-of-self-hosted-aws-api-server.md): Use managed AWS MCP Server via pinned proxy instead of self-hosted aws-api server
- [`decision-7`](../decisions/decision-7%20-%20Opt-in-GitHub-access-via-provider-keys-transport-and-tmpfs-credential-store.md): Opt-in GitHub access via provider-keys transport and tmpfs credential store
- [`decision-8`](../decisions/decision-8%20-%20Resolve-deferred-session-continuation-after-the-workspace-ready-gate-and-persist-the-outcome-in-task-status.md): Resolve deferred session continuation after the workspace-ready gate and persist the outcome in task status
- [`decision-9`](../decisions/decision-9%20-%20Reference-the-runtime-image-by-digest-every-image-building-deploy-is-a-new-runtime-version.md): Reference the runtime image by digest: every image-building deploy is a new runtime version
- [`decision-10`](../decisions/decision-10%20-%20Keep-the-V1-process-topology-on-OpenCode-2-standalone-TUI-and-tasks-one-supervised-authenticated-serve-for-attach-web-and-injection.md): Keep the V1 process topology on OpenCode 2: standalone TUI and tasks, one supervised authenticated serve for attach, web and injection
- [`decision-12`](../decisions/decision-12%20-%20Seed-an-explicit-Bedrock-output-cap-per-Claude-model-in-the-native-OpenCode-2-provider-shape.md): Seed an explicit Bedrock output cap per Claude model in the native OpenCode 2 provider shape
- [`decision-13`](../decisions/decision-13%20-%20Post-restore-env-rebuild-is-lockfile-only-and-never-changes-the-repository.md): Post-restore env rebuild is lockfile-only and never changes the repository
- [`decision-14`](../decisions/decision-14%20-%20Per-principal-isolation-planes-are-provisioned-at-deploy-time-one-CloudFormation-stack-per-listed-principal.md): Per-principal isolation planes are provisioned at deploy time, one CloudFormation stack per listed principal
- [`decision-15`](../decisions/decision-15%20-%20Key-the-local-stack-output-cache-by-the-STS-caller-account-region-and-stack.md): Key the local stack-output cache by the STS caller account, region and stack
- [`decision-16`](../decisions/decision-16%20-%20Claude-model-pins-must-not-be-older-than-the-pinned-Claude-Codes-Bedrock-alias-targets-enforced-at-image-build.md): Claude model pins must not be older than the pinned Claude Code's Bedrock alias targets, enforced at image build
- [`decision-17`](../decisions/decision-17%20-%20Telegram-on-an-isolated-stack-binds-to-exactly-one-listed-principal.md): Telegram on an isolated stack binds to exactly one listed principal (supersedes decision-14 point 9)
- [`decision-18`](../decisions/decision-18%20-%20Pin-shared-and-isolated-runtimes-to-AgentCore-V2-with-consumption-pricing.md): Select AgentCore platform V2 on all SCH runtimes, with consumption pricing.

## Open questions

- **Error surface fidelity**: `runtime.invoke_verified` discards `stderr`, obscuring real AWS API errors.
- **Telegram webhook registration from restricted networks**: registering the webhook requires a network that reaches `api.telegram.org`; when registration fails, `deploy.sh` warns and the webhook must be re-registered from such a network, because each deploy regenerates the secret unless `TELEGRAM_WEBHOOK_SECRET` is pinned.

## Roadmap

2. **Operational hardening** — stderr diagnostic preservation in CLI invocation, cost budgets and alarms in deploy.
3. **Team features** — shared workspace registries across teams, multi-user onboarding, centralized image and audit management.
4. **Future extensions** — `llms.txt` for the repository, MCP server exposing SCH state, runtime module decomposition if maintenance burden requires it.

## Glossary

- **AgentCore platform version** (`V2`): how AWS starts and meters a microVM. Separate from the numbered runtime revision created by a deploy, the image tag or digest, and the optional committed resource profile.
- **`s3` workspace backend** (`--storage s3`): SCH keeps the working copy on the microVM's local disk and saves checkpoints to an S3 bucket. A new microVM restores the workspace from those objects. The bucket is not mounted as a filesystem. See [workspace storage backends](../../docs/workspaces.md#workspace-storage-backends).

## Conventions this plan relies on

- Workflow: [AGENTS.md](../../AGENTS.md) (orient → plan → explore → implement → verify → journal + ADR + update this file).
- Specs: `docs/specs/` (start from `docs/specs/README.md`) — normative, by domain.
- Decisions: `.backlog/decisions/` (`backlog decision list --plain`).
- Exploration artifacts: `.backlog/brainstorming/YYYY-MM-DD.<IdeaTitle>/`.
- Journal: `.backlog/docs/journal/` (`backlog doc list --plain`).

## Journal

- [2026-09-14 Reduce AgentCore memory-cost footprint](../docs/journal/doc-7%20-%202026-09-14-Reduce-AgentCore-memory-cost-footprint.md) — peak-memory billing: attribution tool+report, transient-peak caps, checkpoint excludes with post-restore rebuild, lifecycle guardrails + alarm proposal (TASK-1 through TASK-1.4).

- [2026-09-14 Headless continue kept the conversation but lost the model](../docs/journal/doc-1%20-%202026-09-14-Headless-continue-kept-the-conversation-but-lost-the-model.md) — opencode `sch task --continue` now preserves the TUI-selected model and effort (TASK-2).
- [2026-09-14 Continue-model override ignored staged provider keys](../docs/journal/doc-5%20-%202026-09-14-Continue-model-override-ignored-staged-provider-keys.md) — the override now treats staged-key providers as available (TASK-3).
- [2026-09-14 Explicit reasoning effort via sch task --variant](../docs/journal/doc-6%20-%202026-09-14-Explicit-reasoning-effort-via-sch-task-variant.md) — per-invocation `--variant` on headless tasks, opencode only (TASK-4).
- [2026-09-16 Preserve authenticated OpenCode model on headless continue](../docs/journal/doc-8%20-%202026-09-16-Preserve-authenticated-OpenCode-model-on-headless-continue.md) — persisted OpenCode credentials now count when deciding whether a resumed model is available, preserving GitHub Copilot selections (TASK-5).
- [2026-09-26 Upgrade harness pins: OpenCode 2.0.16, Pi 0.87.1, Claude Code 2.1.282](../docs/journal/doc-10%20-%202026-09-26-Upgrade-harness-pins-OpenCode-2.0.16-Pi-0.87.1-Claude-Code-2.1.282.md) — the OpenCode 2 port: new npm package, authenticated `serve`, `--server` client, `session_v2`/`credential` schema, V2 plugin API, V1 topology kept (TASK-7, decision-10).
- [2026-09-26 Bump the OpenCode pin to 2.0.18](../docs/journal/doc-11%20-%202026-09-26-Bump-the-OpenCode-pin-to-2.0.18.md) — the maintainer pointed at the newest 2.x release; the pin lands on 2.0.18 (surface-identical to 2.0.16, verified) and the `@opencode/ai` vs `@opencode/cli` package confusion is resolved (TASK-7).
- [2026-09-26 Bedrock Claude requests capped at 4096 output tokens on OpenCode 2](../docs/journal/doc-13%20-%202026-09-26-Bedrock-Claude-requests-capped-at-4096-output-tokens-on-OpenCode-2.md) — OpenCode 2 sends no Bedrock output cap by default; the seed now sets one per Claude model in the native V2 provider shape (TASK-9, decision-12).
- [2026-09-27 Keep the clone token out of the workspace](../docs/journal/doc-14%20-%202026-09-27-Keep-the-clone-token-out-of-the-workspace.md) — `SCH_REPO_TOKEN` no longer lands in the clone's `origin` URL or on a command line; earlier workspaces are scrubbed at boot, old checkpoints need token rotation (TASK-10).
- [2026-09-27 Post-restore env rebuild no longer changes the repository](../docs/journal/doc-15%20-%202026-09-27-Post-restore-env-rebuild-no-longer-changes-the-repository.md) — lockfile-only rebuild into project-local envs, `no-lockfile` skips, a worktree guard, and a reported per-env outcome (TASK-21, decision-13).
- [2026-09-27 Isolation design: decision record and normative spec](../docs/journal/doc-16%20-%202026-09-27-Isolation-design-decision-record-and-normative-spec.md) — defaults of TASK-20 fixed, per-principal isolation spec written, early Access Analyzer and simulator checks of the lock and bucket policies (TASK-20.1, decision-14).
- [2026-09-27 Isolation: owner-scoped storage and shim](../docs/journal/doc-17%20-%202026-09-27-Isolation-owner-scoped-storage-and-shim.md) — owner prefix only from the runtime environment, owner-segment keys, no root writes before the restore on plane runtimes, prompts out of the logs, watchdog on both layouts; follow-up TASK-23 (TASK-20.2).
- [2026-09-27 Isolation: per-principal plane stacks and deploy](../docs/journal/doc-18%20-%202026-09-27-Isolation-per-principal-plane-stacks-and-deploy.md) — managed shared policies, plane template, preflight and per-principal stacks in deploy.sh, plane teardown, Access Analyzer and simulator evidence (TASK-20.3).
- [2026-09-27 Isolation: registry owner mapping and CLI](../docs/journal/doc-19%20-%202026-09-27-Isolation-registry-owner-mapping-and-CLI.md) — bound-identity owner mapping, 403 for unlisted callers, plane fields, plane runtime and access-role reads in the CLI, Decimal epoch fix (TASK-20.4).
- [2026-09-27 Isolation: verify scripts and documentation](../docs/journal/doc-20%20-%202026-09-27-Isolation-verify-scripts-and-documentation.md) — verify scripts on registry and isolation stacks, `bin/verify-isolation.sh`, operator guides and security posture, spec Partially verified (TASK-20.5).
- [2026-09-29 Per-user workspace isolation: live check and closure](../docs/journal/doc-21%20-%202026-09-29-Per-user-workspace-isolation-live-check-and-closure.md) — live two-principal check passed on a deployed stack (37/37), four tooling and client defects found and fixed on the way, registry DELETE timeout left as a follow-up; TASK-20 Done.
- [2026-09-30 Isolation aftercare: removing a principal, watchdog rule ARN, minimal caller policy](../docs/journal/doc-22%20-%202026-09-30-Isolation-aftercare-removing-a-principal-watchdog-rule-ARN-minimal-caller-policy.md) — a removed principal's plane deleted by the next deploy as specified; GetAtt on a legacy AWS::Events::Rule broke every stack update and was replaced by a built ARN; the minimal caller policy confirmed live (TASK-20 aftercare, TASK-24 still open).
- [2026-10-02 sch status reported no task while one was running](../docs/journal/doc-23%20-%202026-10-02-sch-status-reported-no-task-while-one-was-running.md) — an account-blind cache sent `sch status` to another account's bucket and the AccessDenied read as `state: none`; the cache is now keyed by STS account, region and stack, and only a missing object means `none` (TASK-25, decision-15).
- [2026-10-02 Fresh Claude workspaces closed after the first-run dialogs](../docs/journal/doc-24%20-%202026-10-02-Fresh-Claude-workspaces-closed-after-the-first-run-dialogs.md) — a stale Opus pin made Claude Code offer an upgrade whose restart ended the session; Opus 5.5 pinned, updater off, build-time pin check (TASK-26, decision-16).
- [2026-10-02 Telegram on an isolated stack binds to one listed principal](../docs/journal/doc-25%20-%202026-10-02-Telegram-on-an-isolated-stack-binds-to-one-listed-principal.md) — the Telegram hooks lost to isolation come back for one listed principal through `TELEGRAM_PRINCIPAL`; bound plane only, managed Telegram policy, watchdog kept out of other owners' workspaces (TASK-29, decision-17).
- [2026-12-11 Align the three runtime harnesses with the local releases](../docs/journal/doc-26%20-%202026-12-11-Align-the-three-runtime-harnesses-with-the-local-releases.md) — updated all three pins, checked Claude's resolved Bedrock aliases, and restored OpenCode's headless end-of-turn notifications (TASK-30).
- [2026-12-11 Keep operator identities out of public test evidence](../docs/journal/doc-27%20-%202026-12-11-Keep-operator-identities-out-of-public-test-evidence.md) — isolation reports use principal labels; evidence directories, tests and the tunnel lockfile history are covered by the secret scan (TASK-31).
- [2026-12-12 Use AgentCore V2 without reserving compute](../docs/journal/doc-28%20-%202026-12-12-Use-AgentCore-V2-without-reserving-compute.md) — consumption pricing, snapshot-safe workspace startup and checkpoint ownership (TASK-32).
- [2026-12-29 Upgrade the three harnesses and hold Claude Code below the 5.6 aliases](../docs/journal/2026-12-29-Upgrade-the-three-harnesses-and-hold-Claude-Code-below-the-5.6-aliases.md) — OpenCode 2.7.0, Pi 1.12.0, Claude Code 2.1.353; image built on CodeBuild, not deployed (TASK-33, TASK-34).
