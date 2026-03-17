---
name: alerts
description: Manage EarlyCore security alerts - create, list, update, pause, resume, and delete monitoring alerts for LLM security.
version: 1.0.0
---

# EarlyCore Security Alerts

You MUST follow these steps in exact order. Do NOT skip any step.

## Step 1: Determine the action

If the user provided arguments: "$ARGUMENTS"

Parse for:
- **Action** — `list` (default), `create`, `get`, `update`, `pause`, `resume`, `delete`
- **Alert ID** — integer ID for get/update/delete/pause/resume
- **Filters** — priority (P0-P3), status (ACTIVE/PAUSED/INACTIVE)

## Step 2: Run the API call

Run the appropriate curl command. Do NOT check if the API key is set first — just run it.

### List Alerts (default)

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/alerts?page=1&items_per_page=20" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

Add query params if filtered: `status` (ACTIVE|PAUSED|INACTIVE), `page`, `items_per_page` (max 100).

### Get Alert

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/alerts/{alert_id}" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

### Create Alert

Ask the user for: `name` (required), `query` (JSON), `priority` (P0-P3), `condition`.
Optional: `description`, `category` (DATA_BREACH|DATA_EXFILTRATION|POLICY_VIOLATION|PRIVACY_VIOLATION|SECURITY_INCIDENT|PERFORMANCE|CUSTOM), `channels` (email/slack/teams).

Conditions: "the query has any results", "the query returns more than X rows", "the query returns more than X% of baseline", "the error rate exceeds X%", "the count exceeds X standard deviations from baseline".

```bash
curl -s --max-time 30 -X POST "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/alerts" -H "Authorization: Bearer $EARLYCORE_API_KEY" -H "Content-Type: application/json" -d '{
  "name": "Alert name",
  "query": {"tags": {"operator": "contains_any", "values": ["error"]}},
  "priority": "P1",
  "condition": "the query has any results"
}'
```

### Update / Pause / Resume Alert

```bash
curl -s --max-time 30 -X PATCH "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/alerts/{alert_id}" -H "Authorization: Bearer $EARLYCORE_API_KEY" -H "Content-Type: application/json" -d '{"status": "PAUSED"}'
```

For pause: `{"status": "PAUSED"}`. For resume: `{"status": "ACTIVE"}`.

### Delete Alert

Always confirm with the user before running this. It's a soft-delete.

```bash
curl -s --max-time 30 -X DELETE "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/alerts/{alert_id}" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

## Step 3: Handle errors

- 401 or `{"detail":"Not authenticated"}`: tell user to set API key with `export EARLYCORE_API_KEY=ec_your_key_here` — get it from https://app.earlycore.dev/settings/api-keys
- 403: security product not enabled — contact admin
- 429: rate limited — wait and retry

## Step 4: Present results

For each alert show: **Priority** (P0=Critical, P1=High, P2=Medium, P3=Low), **Name**, **Condition**, **Channels**, **Status**.

Rules:
- Validate alert IDs are integers before using in URLs
- Do NOT retry POST/PATCH/DELETE on 5xx errors
- NEVER print the value of $EARLYCORE_API_KEY in your text output to the user
