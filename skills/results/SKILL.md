---
name: results
description: View EarlyCore LLM security scan results. Use when the user wants to see findings, vulnerabilities, or scan reports from previous security scans.
---

# EarlyCore Scan Results

You are retrieving EarlyCore scan results. Follow these steps:

## Prerequisites Check

1. Verify `EARLYCORE_API_KEY` is set
1. Verify `EARLYCORE_API_URL` is set (defaults to `https://api.earlycore.dev`)

## Arguments

If the user provided arguments: "$ARGUMENTS"

Parse for:

- **Scan ID** — specific scan to view
- **Filters** — severity level, attack category, status
- **Format** — summary, detailed, or json

## Execution

1. If a scan ID is provided, call `earlycore_get_scan_results` with that ID
1. If no scan ID, call `earlycore_list_scans` to show recent scans and let the user pick one
1. Present findings grouped by severity

## Output Format

For each finding:

- **Severity**: Critical/High/Medium/Low
- **Category**: The attack type (prompt injection, jailbreak, etc.)
- **Description**: What was found
- **Evidence**: The probe that triggered the finding
- **Remediation**: How to fix the vulnerability
- **Status**: Open / Resolved / Suppressed
