---
id: TASK-34
title: Move Claude Code past 2.1.353 and adopt the Claude 5.6 models
status: To Do
assignee: []
created_date: '2026-12-29T21:18:13Z'
labels: []
dependencies: []
priority: medium
type: chore
ordinal: 31000
workflow_history:
  - at: '2026-12-29T21:18:14Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Claude Code is held at 2.1.353 (TASK-33). From 2.1.354 the Bedrock opus and sonnet aliases are 5.6 in most regions (EU regions such as eu-west-1 keep the older ones), so the 5.5 pins fail the image build check, which runs as us-east-1. To weigh: 5.6 had only global inference profiles when checked in eu-west-1 and eu-central-1; the Claude Code changelog says Opus 5.6 requires data retention, Sonnet 5.6 turns the to-do list off (Telegram progress milestones use it; CLAUDE_CODE_ENABLE_TODO_TOOLS=1 keeps it) and starts interactive sessions in auto mode (disableAutoMode). Separately, the seeded OpenCode config has no maxTokens entry for the 5.6 profiles, so Bedrock would cap them at 4096 output tokens (TASK-9).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The maintainer has chosen the Opus and Sonnet pins, with data residency and retention stated
- [ ] #2 The pinned Claude Code passes the build-time model check and keeps the to-do milestones and the permission posture
- [ ] #3 The seeded OpenCode config sets an output cap for the 5.6 profiles
<!-- AC:END -->
