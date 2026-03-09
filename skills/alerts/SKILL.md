---
name: alerts
description: View and manage EarlyCore security alerts. Use when the user wants to check active alerts, create new alerts, pause/resume alerts, or review security notifications from their LLM monitoring.
---

# EarlyCore Security Alerts

You are managing EarlyCore security alerts. Follow these steps:

## Prerequisites Check

1. Verify `EARLYCORE_API_KEY` is set
1. Verify `EARLYCORE_API_URL` is set (defaults to `https://api.earlycore.dev`)

## Arguments

If the user provided arguments: "$ARGUMENTS"

Parse for:

- **Action** — `list` (default), `create`, `details`, `update`, `pause`, `resume`, `delete`
- **Alert ID** — specific alert to act on
- **Priority filter** — P0 (critical), P1 (high), P2 (medium), P3 (low)
- **Status filter** — ACTIVE, PAUSED, INACTIVE

## Execution

1. For `list`: Call `earlycore_list_alerts` with any filters. Present alerts in priority order (P0 first).
1. For `create`: Call `earlycore_create_alert` with required fields (name, query, priority, condition). Include `condition_value` when the condition references "X" (e.g. "more than X rows"). Optionally add channels (email, slack, teams), category, and description. For Slack and Teams, simply set them to `true` to enable notifications via the organization's existing integrations.
1. For `details`: Call `earlycore_get_alert` with the alert ID.
1. For `update`/`pause`/`resume`: Call `earlycore_update_alert` with the alert ID and fields to change. Use status=PAUSED for pause, status=ACTIVE for resume.
1. For `delete`: Call `earlycore_delete_alert` with the alert ID.

## Output Format

For each alert:

- **Priority** with visual indicator (P0/P1/P2/P3)
- **Name** and description
- **Condition**: What triggers the alert
- **Channels**: Where notifications are sent (email, Slack, Teams)
- **Status**: ACTIVE / PAUSED / INACTIVE
- **Created**: When it was created
- **Trigger count**: How many times it has fired
- **Actions available**: update, pause/resume, delete, view details
