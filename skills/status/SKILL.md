---
name: status
description: Check EarlyCore system status, running scans, and API health. Use when the user wants to verify their EarlyCore connection, check running scans, or view usage stats.
---

# EarlyCore Status

You are checking EarlyCore system status. Follow these steps:

## Prerequisites Check

1. Verify `EARLYCORE_API_KEY` is set — if not, guide setup
1. Verify `EARLYCORE_API_URL` is set (defaults to `https://api.earlycore.dev`)

## Execution

1. Call `earlycore_health_check` to verify API connectivity
1. Call `earlycore_list_scans` with status filter `running` to show active scans
1. Present a status summary

## Output Format

```text
EarlyCore Status
- API: Connected / Unreachable
- Running Scans: N
- Recent Scans (last 24h): N
```

If the API is unreachable, provide troubleshooting steps:

1. Check API key is valid
1. Check network connectivity
1. Verify API URL is correct
1. Check if the service is under maintenance at https://status.earlycore.dev
