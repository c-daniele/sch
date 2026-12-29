---
labels:
  - journal
id: doc-27
title: 2026-12-11 Keep operator identities out of public test evidence
type: other
created_date: '2026-12-11T22:10:45Z'
updated_date: '2026-12-11T22:11:13Z'
---
## Problem

The live isolation reports masked account numbers but still named the operator and the workspace owners. Those identifiers made their way into the setup instructions and two user guides. Entire directories holding test evidence were also exempt from the secret scan.

## What changed

The reports and guides now use placeholders. A new verification run identifies callers by label and reports which check failed without copying the provider’s response. CI checks the evidence directories and test files, with exceptions for exact known false positives. It checks the dependency lockfile separately.

## Outcome

The original outcomes are still recorded: 36 checks passed and one failed on the first run, and all 37 passed on the second. All 37 retained GitHub Actions secret-scan reports were reviewed. Eight findings were fully masked. No exposed credentials were found in those reports or the available workflow logs; GitHub no longer served ten attempt logs.

## Lesson

An account-number mask does not anonymize a report. Verify the identity and the error privately, then publish the result of the check. Test a scan exception with a different value in the same location.

[TASK-31](../../tasks/task-31%20-%20Keep-operator-identities-out-of-published-isolation-evidence.md) · [Per-principal isolation](../../../docs/specs/security/per-principal-isolation.md)
