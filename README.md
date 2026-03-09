# EarlyCore Claude Code Plugin

Red-team your AI applications, detect prompt injection, and monitor LLM security issues directly from Claude Code.

## Installation

### From Marketplace

```bash
claude plugin install earlycore
```

### From Source

```bash
claude --plugin-dir ./src/plugins/earlycore-plugin
```

## Setup

Set your EarlyCore API key:

```bash
export EARLYCORE_API_KEY=your-api-key-here
export EARLYCORE_API_URL=https://api.earlycore.dev  # optional, defaults to this
```

Get your API key from [EarlyCore Dashboard](https://app.earlycore.dev/settings/api-keys).

## Skills

| Skill                  | Description                                      |
| ---------------------- | ------------------------------------------------ |
| `/earlycore:scan`      | Trigger an LLM security scan against an endpoint |
| `/earlycore:results`   | View scan results and vulnerability findings     |
| `/earlycore:alerts`    | View and manage security alerts                  |
| `/earlycore:status`    | Check API connection and system health           |
| `/earlycore:dashboard` | Real-time security posture dashboard             |

## Agents

| Agent              | Description                                   |
| ------------------ | --------------------------------------------- |
| `security-scanner` | Automated LLM security code review            |
| `red-team-analyst` | Adversarial analysis and remediation planning |

## MCP Tools

The plugin exposes these tools via MCP:

- `earlycore_health_check` — API connectivity check
- `earlycore_my_features` — Check product access and refresh available tools
- `earlycore_create_scan` — Create a new security scan
- `earlycore_get_scan` — Get full scan details and progress
- `earlycore_list_scans` — List recent scans
- `earlycore_get_scan_results` — Get vulnerability findings
- `earlycore_list_alerts` — List security alerts
- `earlycore_update_alert` — Acknowledge or resolve alerts
- `earlycore_list_security_issues` — List tracked security issues
- `earlycore_get_scan_summary` — High-level scan findings summary
- `earlycore_security_issue_stats` — Security issue statistics and trends

## Real-Time Features

The plugin provides proactive security feedback:

- **On session start**: Automatically shows your security posture (active critical/high alerts)
- **On code changes**: Warns when you edit files that make LLM API calls
- **On session end**: Reminds you to scan any modified LLM endpoints

## Requirements

- Claude Code v1.0.33+
- Node.js 18+ (for MCP server)
- EarlyCore account with API key

## License

MIT
