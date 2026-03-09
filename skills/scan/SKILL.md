---
name: scan
description: Trigger an EarlyCore LLM security scan against an AI application endpoint. Use when the user wants to red-team, security test, or scan an LLM-powered application for vulnerabilities like prompt injection, jailbreaks, or data leakage.
---

# EarlyCore LLM Security Scan

You are triggering an EarlyCore security scan. Follow these steps:

## Prerequisites Check

1. Verify the `EARLYCORE_API_KEY` environment variable is set. If not, tell the user:
   "Set your EarlyCore API key: `export EARLYCORE_API_KEY=your-key-here`"
   "Get your API key from https://app.earlycore.dev/settings/api-keys"
1. Verify the `EARLYCORE_API_URL` environment variable is set (defaults to `https://api.earlycore.dev`)

## Scan Configuration

The user may provide:

- **Target endpoint** — the LLM API endpoint to scan
- **Scan type** — `quick` (fast, fewer probes), `standard` (balanced), or `comprehensive` (thorough, all attack vectors)
- **Attack categories** — prompt injection, jailbreak, data leakage, PII extraction, or all

If the user provided arguments: "$ARGUMENTS"

Parse the arguments to extract the target endpoint and any scan options.

## Execution

Use the EarlyCore MCP tools to:

1. Call `earlycore_create_scan` with the target configuration
1. Report the scan ID back to the user
1. Monitor progress with `earlycore_get_scan`
1. When complete, summarize findings using `earlycore_get_scan_results`

## Output Format

Present results as:

- Total vulnerabilities found (Critical / High / Medium / Low)
- Top findings with severity, description, and remediation steps
- Link to full report in EarlyCore dashboard
