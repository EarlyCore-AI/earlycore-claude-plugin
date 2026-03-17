---
name: status
description: Check EarlyCore API health, connectivity, and feature access. Use to verify connection, check what products are enabled, or troubleshoot issues.
version: 1.0.0
---

# EarlyCore Status & Health

You MUST follow these steps in exact order. Do NOT skip any step.

## Step 1: Run all checks

Run ALL of these Bash commands in parallel in a single message. Do NOT check if the API key is set first — just run them.

```bash
curl -s --max-time 10 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/health/detailed"
```

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/user/me/" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/scan?status=running&items_per_page=5" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

## Step 2: Handle errors

- If any call returns `{"detail":"Not authenticated"}` or HTTP 401: tell the user to set their API key with `export EARLYCORE_API_KEY=ec_your_key_here` and get it from https://app.earlycore.dev/settings/api-keys
- If health check fails (empty or connection refused): API is unreachable — suggest checking network, API URL, and https://status.earlycore.dev
- If some succeed and others fail: show partial results

## Step 3: Present status

```
EarlyCore Status
  API: Connected / Unreachable
  Auth: Valid / Invalid
  User: [email] (org: [org_id])
  Running Scans: [N]
  Products: [list enabled products from user profile]
```

Rules:
- NEVER print the value of $EARLYCORE_API_KEY in your text output to the user
