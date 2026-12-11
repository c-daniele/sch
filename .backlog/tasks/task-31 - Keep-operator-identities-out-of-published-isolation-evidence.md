---
id: TASK-31
title: Keep operator identities out of published isolation evidence
status: Done
assignee:
  - '@opencode'
created_date: '2026-12-11T22:03:34Z'
updated_date: '2026-12-11T22:13:04Z'
labels: []
dependencies: []
type: bug
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
An audit of the public repository found deployment identifiers in the live isolation reports and operator examples. The CI secret scan also exempted entire evidence directories, and the retained Actions reports had not been inspected.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Published reports, task notes and linked examples use consistent substitutes for the observed profile, principals, owner keys and deployment-specific resource identifiers.
- [x] #2 The isolation verifier reports the checks and their pass/fail outcomes without exposing operator identifiers on successful or failed runs.
- [x] #3 The repository Gitleaks configuration scans previously exempt paths, accepts only the reviewed false positives and still detects a different key in those paths.
- [x] #4 The retained Actions secret-scan artifacts are inspected with authenticated read access and the outcome and any unavailable logs are recorded without sensitive values.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the retained Actions reports and available logs locally.
2. Sanitize historical evidence, operator instructions and task notes; make verification output safe at its source.
3. Replace broad scan exemptions with exact exceptions and exercise passing and failing verifier runs, secret detection controls, history and documentation checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Authenticated read-only review: inspected all 37 retained Actions SARIF files. Eight results were in one report; all eight snippets were exactly REDACTED. A second scan of the reports matched only Git commit hashes, verified against the repository. The 68 downloadable workflow-attempt logs showed no credentials; ten other attempts returned HTTP 410. No credentials were tested or rotated.

The operator guide also repeated one owner key without the o. prefix and included a deployed runtime suffix. Seven observed identifiers have no remaining matches in the working files. The archived reports retain their original 36/1 and 37/0 pass/fail counts. Source output is label-only for identities, with raw helper errors suppressed and exit status kept where available.

Gitleaks 8.24.3 (the version observed in CI) and 8.30.1 both passed on all 89 commits in the anonymous GitHub mirror, including pull request refs. Generated detection controls in formerly exempt test, task, journal and history paths failed as expected. The default scanner skips package-lock.json by filename, so CI also feeds each committed tunnel lockfile version directly to the scanner. The actual history passed; a synthetic key removed before HEAD still failed the new step.

Final verification: 681 CLI tests passed on Python 3.12 with locked tunnel dependencies and no host AWS/SCH configuration. This includes the real verifier against the offline AWS, registry and AgentCore stubs on successful runs, unexpected command/probe failures and an unusable temporary directory. Documentation checks, staged scans with both Gitleaks versions and the seven-identifier sweep passed. No live AWS run or Git history rewrite was needed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The isolation evidence, operator guides and affected task notes now use placeholders. The verifier keeps raw responses out of both successful and failed reports. New or historical keys in test/evidence paths and the tunnel lockfile are detected, while only exact reviewed false positives are exempted. The authenticated audit found no exposed credentials in 37 Actions reports or the 68 available attempt logs; ten other logs were no longer available. The public Git history was not rewritten.
<!-- SECTION:FINAL_SUMMARY:END -->
