# TASK-20 live check (AC #2), single-operator PoC

This records the September 2026 check. It ran from the feature checkout so that
`bin/verify-isolation.sh`, `bin/sch` and `cli/sch/verify_support.py` came from the
same revision. See the [workspace guide](../../../docs/workspaces.md) for current behavior.

Principal A was the operator's IAM user with an MFA session; B was listed and C
was unlisted. The setup script creates B and C and their local profiles. There
was no Identity Center user. The archived reports use placeholders for the
identities, owner keys and workspace names.

## 1. Test users (once)

```bash
.backlog/brainstorming/2026-09-28.IsolationLiveCheck/setup-test-principals.sh
operator_arn=$(aws sts get-caller-identity --query Arn --output text)
operator_user=${operator_arn##*/}
```

## 2. `infra/setenv.sh`

The run used `ENABLE_WORKSPACE_REGISTRY=true` and no Telegram settings. Replace
the placeholders with the operator's IAM user and the listed test user from setup:

```bash
export ISOLATED_PRINCIPALS="user:<iam-user-a>, user:<iam-user-b>"
```

## 3. Deploy in place (no destroy needed, reversible)

```bash
bin/sch list                 # stop any running session first: bin/sch stop <ws>
source infra/setenv.sh
infra/deploy.sh              # full deploy: the image changed (new shim), so no -s
```

What to watch: the preflight resolves both entries and prints the quota check; the
runtime stack update creates `CheckpointBucketPolicy`, `SharedRuntimeLock`,
`SharedRuntimeEndpointLock`; then two `sch-dev-plane-<owner key>` stacks. The first
live acceptance of `AWS::BedrockAgentCore::ResourcePolicy` happens here. The summary
prints one line per entry with the runtime ARN and stack status.

Existing workspaces are not migrated: they stay in DynamoDB and S3, invisible while
isolation is on, and reappear when it is turned off.

## 4. The check

```bash
bin/verify-isolation.sh --profile-a "${AWS_PROFILE:?select the operator profile}" \
  --profile-b "${SCH_PROJECT:-sch}-iso-b" --profile-c "${SCH_PROJECT:-sch}-iso-c"
```

Expected: `isolation result: N passed, 0 failed`. It runs one headless task per listed
user (a few minutes for the first boot) and deletes its test workspaces at the end.
Keep the verifier's summary for the task notes; do not append raw CLI output. Optional, as A:

```bash
bin/verify-headless-tasks.sh
bin/verify-persistence.sh
bin/verify-workspace-deletion.sh
```

## 5. Afterwards

To keep isolation on and drop the test users (the choice made on 2026-09-29):

```bash
.backlog/brainstorming/2026-09-28.IsolationLiveCheck/apply-caller-policy.sh "$operator_user"
bin/sch info  # must still print the isolation line
# In infra/setenv.sh, leave only A in ISOLATED_PRINCIPALS before updating the stack.
source infra/setenv.sh && infra/deploy.sh -s
.backlog/brainstorming/2026-09-28.IsolationLiveCheck/teardown-test-principals.sh
```

`apply-caller-policy.sh` attaches the minimal identity policy of
`docs/getting-started.md` (built from the live stack) before detaching the
broad test policy, so `sch` never loses access; a working `bin/sch info` and
`bin/sch task` afterwards confirmed that minimal policy.

Back to the previous setup: remove `ISOLATED_PRINCIPALS`, restore the Telegram exports,
`source infra/setenv.sh && infra/deploy.sh -s` (deletes the two planes, drops the bucket
policy and the locks; the new image is fine with isolation off). Then:

```bash
.backlog/brainstorming/2026-09-28.IsolationLiveCheck/teardown-test-principals.sh
```

## Points the live run verifies for the first time

CloudFormation acceptance of the resource-policy locks and of the string escape-hatch
document; the joint runtime+endpoint deny; `requestContext.identity.user` as the principal
ID for a real IAM user; the 403 text; the bucket policy against real callers; the
`Decimal` epoch fix of the registry.
