---
id: decision-18
title: Pin shared and isolated runtimes to AgentCore V2 with consumption pricing
date: '2026-12-12T14:31:22Z'
status: accepted
---
## Context

<!-- SECTION:CONTEXT:BEGIN -->
SCH coding sessions have transient build peaks and cold starts. Existing V1 runtimes keep their platform on update unless a platform is selected explicitly.
<!-- SECTION:CONTEXT:END -->

## Decision

<!-- SECTION:DECISION:BEGIN -->
Select V2 for all SCH microVMs. Keep default consumption pricing, leave workspace storage choices unchanged, and initialize per-session state after the platform snapshot.
<!-- SECTION:DECISION:END -->

## Consequences

<!-- SECTION:CONSEQUENCES:BEGIN -->
No committed CPU or memory baseline, and no larger disk is selected. Startup can be more predictable, and released memory can be reclaimed. Unit prices differ from V1; savings depend on workload. The first rollout needs a compatible runtime image.
<!-- SECTION:CONSEQUENCES:END -->
