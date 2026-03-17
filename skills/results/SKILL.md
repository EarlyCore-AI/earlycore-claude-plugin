---
name: results
description: View and manage EarlyCore security issues and AI agents. Use for security issue triage, status changes, assignment, statistics, and AI agent monitoring.
version: 1.0.0
---

# EarlyCore Security Issues & Agents

You MUST follow these steps in exact order. Do NOT skip any step.

## Step 1: Determine the action

If the user provided arguments: "$ARGUMENTS"

Parse for:
- **Action** — `issues` (default), `issue-detail`, `update-issue`, `stats`, `agents`, `agent-detail`
- **Issue/Agent ID** — integer
- **Filters** — severity, status, agent_id, days

## Step 2: Run the API call

Run the appropriate curl command. Do NOT check if the API key is set first — just run it.

### List Security Issues (default)

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/security-issues?page=1&items_per_page=50" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

Query params: `severity` (CRITICAL|HIGH|MEDIUM|LOW|INFO), `status` (OPEN|IN_REVIEW|RESOLVED|FALSE_POSITIVE|SUPPRESSED), `issue_type`, `include_suppressed` (true|false), `agent_id` (int), `page`, `items_per_page` (max 100).

### Get Security Issue

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/security-issues/{issue_id}" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

### Update Security Issue

```bash
curl -s --max-time 30 -X PATCH "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/security-issues/{issue_id}" -H "Authorization: Bearer $EARLYCORE_API_KEY" -H "Content-Type: application/json" -d '{"status": "IN_REVIEW"}'
```

Fields: `status`, `assigned_to_user_id` (int or null to unassign).

Status transitions:
- OPEN → IN_REVIEW, RESOLVED, FALSE_POSITIVE, SUPPRESSED
- IN_REVIEW → OPEN, RESOLVED, FALSE_POSITIVE, SUPPRESSED
- RESOLVED → OPEN, IN_REVIEW
- FALSE_POSITIVE → OPEN, IN_REVIEW
- SUPPRESSED → OPEN, IN_REVIEW, RESOLVED, FALSE_POSITIVE

To assign by email: first GET `/api/v1/user/me/` to get `organization_id`, then GET `/api/v1/organization/{org_id}/members` to find user ID by email, then PATCH.

### Security Issue Stats

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/security-issues/stats?days=30" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

Query params: `days` (1-365, default 30), `include_suppressed` (true|false).

### List Agents

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/ai-agents?days=30" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

### Get Agent

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/ai-agents/{agent_id}" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

## Step 3: Handle errors

- 401 or `{"detail":"Not authenticated"}`: tell user to set API key with `export EARLYCORE_API_KEY=ec_your_key_here` — get it from https://app.earlycore.dev/settings/api-keys
- 403: security product not enabled — contact admin
- 429: rate limited — wait and retry

## Step 4: Present results

For security issues: show severity, status, issue type, agent, assignment, timestamps.
For agents: show agent name, model info, trace count, issue counts, trend direction.
For stats: show severity breakdown, trend vs previous period.

Rules:
- Validate IDs are integers before using in URLs
- Do NOT retry PATCH on 5xx errors
- NEVER print the value of $EARLYCORE_API_KEY in your text output to the user
