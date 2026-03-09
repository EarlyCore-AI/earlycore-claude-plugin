---
name: dashboard
description: Show a real-time EarlyCore security dashboard with active alerts, recent scan results, and security issue trends. Use when the user wants a quick overview of their LLM security posture.
---

# EarlyCore Security Dashboard

You are presenting a real-time security dashboard. Follow these steps:

## Prerequisites Check

1. Verify `EARLYCORE_API_KEY` is set — if not, guide setup
1. Verify `EARLYCORE_API_URL` is set (defaults to `https://api.earlycore.dev`)

## Data Collection

Gather all data in parallel using these MCP tools:

1. `earlycore_health_check` — API status
1. `earlycore_list_alerts` with status `ACTIVE` — all active alerts (sort by priority P0 first)
1. `earlycore_security_issue_stats` — trend data
1. `earlycore_list_scans` with items_per_page 5 — most recent scans

## Output Format

Present a compact dashboard:

```text
== EarlyCore Security Dashboard ==
API: Connected | Last scan: [time ago]

Active Alerts:  [N] Critical  [N] High  [N] Medium
Open Issues:    [N] total ([trend] vs last week)

Recent Scans:
  [status] [name] — [N] findings ([time ago])
  [status] [name] — [N] findings ([time ago])

Quick Actions:
  /earlycore:scan    — Run a new security scan
  /earlycore:alerts  — View and manage alerts
  /earlycore:results — Detailed scan findings
```

## Key Principles

- Lead with the most critical information
- Use color-coded severity where possible
- Show trends (improving/worsening) to convey momentum
- Keep it under 15 lines so it's scannable at a glance
- If everything is clean, celebrate: "All clear — no active critical or high alerts"
