---
name: scan
description: Create and manage EarlyCore LLM security scans. Use when the user wants to red-team, security test, or scan an LLM application for vulnerabilities like prompt injection, jailbreaks, or data leakage.
version: 1.0.0
---

# EarlyCore LLM Security Scan

You MUST follow these steps in exact order. Do NOT skip any step.

## Step 1: Determine the action

If the user provided arguments: "$ARGUMENTS"

Parse for:
- **Action** — `list` (default), `create`, `get`, `results`, `summary`, `providers`
- **Scan UUID** — for get/results/summary actions
- **Filters** — status (pending/running/completed/failed), scope (personal/organization)

## Step 2: Run the API call

Run the appropriate curl command. Do NOT check if the API key is set first — just run it.

### List Scans (default)

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/scan?page=1&items_per_page=10&scope=personal" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

Query params: `page` (int, min 1), `items_per_page` (int, 1-100), `scope` (personal|organization), `status` (pending|running|completed|failed).

### Create Scan

Ask the user for their promptfoo config (YAML or JSON). Then:

```bash
curl -s --max-time 30 -X POST "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/scan" -H "Authorization: Bearer $EARLYCORE_API_KEY" -H "Content-Type: application/json" -d '{"config_content": USER_SCAN_CONFIG, "is_org_visible": false}'
```

Optional fields: `provider_config_id` (UUID), `provider_type` (string), `temp_credentials` (object).

### Get Scan

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/scan/{scan_uuid}" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

### Get Scan Results

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/scan/{scan_uuid}/results?page=1&items_per_page=50" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

Query params: `status` (PASS|FAIL), `page`, `items_per_page` (max 100).

### Get Scan Summary

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/scan/{scan_uuid}/summary" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

### List Provider Configs

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/provider-config?page=1&items_per_page=10" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

## Step 3: Handle errors

- 401 or `{"detail":"Not authenticated"}`: tell user to set API key with `export EARLYCORE_API_KEY=ec_your_key_here` — get it from https://app.earlycore.dev/settings/api-keys
- 403: redteam product not enabled — contact admin
- 429: rate limited — wait and retry
- 5xx on GET: retry up to 2 times with 1s backoff
- 5xx on POST: do NOT retry (prevents duplicate scans)

## Step 4: Present results

- Total vulnerabilities found (Critical / High / Medium / Low)
- Top findings with severity, description, and remediation steps
- For list views: scan UUID, status, creation time, finding count
- Always mention pagination if there are more results

Rules:
- Validate UUIDs match `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` before using in URLs
- Do NOT retry POST on 5xx errors
- NEVER print the value of $EARLYCORE_API_KEY in your text output to the user
