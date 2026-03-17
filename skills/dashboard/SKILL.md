---
name: dashboard
description: Show EarlyCore security dashboard with active alerts, recent scans, security issue trends, and AI agent overview. Quick overview of LLM security posture.
version: 1.0.0
---

# EarlyCore Security Dashboard

You MUST follow these steps in exact order. Do NOT skip any step.

## Step 1: Run all API calls

Run ALL of these Bash commands in parallel in a single message. Do NOT check if the API key is set first — just run them. The curl commands use `$EARLYCORE_API_KEY` which Bash resolves from the environment.

```bash
curl -s --max-time 10 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/health/detailed"
```

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/alerts?status=ACTIVE&items_per_page=100" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/security-issues/stats?days=30" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/redteam/scan?items_per_page=5&scope=personal" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

```bash
curl -s --max-time 30 "${EARLYCORE_API_URL:-https://api.earlycore.dev}/api/v1/ai-agents?days=7" -H "Authorization: Bearer $EARLYCORE_API_KEY"
```

## Step 2: Handle errors

- If any call returns `{"detail":"Not authenticated"}` or HTTP 401: tell the user to set their API key with `export EARLYCORE_API_KEY=ec_your_key_here` and get it from https://app.earlycore.dev/settings/api-keys
- If health check fails (empty response or connection refused): tell the user the API is unreachable
- If any call returns 403: skip that section and note the product isn't enabled
- If some calls succeed and others fail: show partial dashboard with what worked

## Step 3: Present the dashboard

Format the results as a compact dashboard. Lead with the most critical information first.

```
EarlyCore Security Dashboard
API: Connected | Last scan: [time ago]

Active Alerts:  [N] P0  [N] P1  [N] P2  [N] P3
Open Issues:    [N] total ([trend] vs last period)
  Critical: [N]  High: [N]  Medium: [N]  Low: [N]

Recent Scans:
  [status] [name/description] - [N] findings ([time ago])

Monitored Agents: [N]
  [agent_name] - [N] issues ([trend])

Quick Actions:
  /earlycore:scan    - Run a new security scan
  /earlycore:alerts  - Manage alerts
  /earlycore:results - Security issues & agents
```

Rules:
- Keep under 20 lines
- Show trends (improving/worsening) when data available
- If all clear: "All clear - no active critical or high alerts"
- NEVER print the value of $EARLYCORE_API_KEY in your text output to the user
