# EarlyCore Plugin for Claude Code

Security scanning, alerting, and monitoring for LLM applications - directly from Claude Code.

## What it does

This plugin adds slash commands that let you interact with the EarlyCore platform without leaving your terminal. You can run security scans, view alerts, triage issues, and check your overall security posture.

## Installation

From the marketplace:

```
claude plugin install earlycore
```

To test locally before publishing:

```
claude -plugin-dir ./src/plugins/earlycore-plugin
```

## Setup

You need an EarlyCore API key. Generate one from your dashboard at https://app.earlycore.dev/settings/api-keys.

Set the key in your shell:

```
export EARLYCORE_API_KEY=ec_your_key_here
```

To make it persist across terminal sessions, add it to your shell profile:

```
echo 'export EARLYCORE_API_KEY=ec_your_key_here' >> ~/.zshrc
```

Or for bash users:

```
echo 'export EARLYCORE_API_KEY=ec_your_key_here' >> ~/.bashrc
```

Then restart your terminal or run `source ~/.zshrc`.


## Available skills

| Command | What it does |
| --- | --- |
| `/earlycore:dashboard` | Shows a compact security overview: alerts, issues, scans, agents |
| `/earlycore:status` | Checks API connectivity, auth, and running scans |
| `/earlycore:scan` | List, create, or inspect LLM security scans |
| `/earlycore:alerts` | List, create, update, pause, or delete security alerts |
| `/earlycore:results` | View security issues, stats, and monitored AI agents |

### Dashboard

Run `/earlycore:dashboard` to get a quick view of your security posture. It pulls data from five endpoints in parallel and presents alerts, issues, scans, and agents in a single summary.

### Scan

Run `/earlycore:scan` to list your recent scans. You can also pass arguments:

- `/earlycore:scan list` - list scans
- `/earlycore:scan create` - create a new scan (you will be asked for your promptfoo config)
- `/earlycore:scan get {uuid}` - get details of a specific scan
- `/earlycore:scan results {uuid}` - view vulnerability findings
- `/earlycore:scan summary {uuid}` - high-level summary of a scan

### Alerts

Run `/earlycore:alerts` to list active alerts. Other actions:

- `/earlycore:alerts create` - create a new monitoring alert
- `/earlycore:alerts get {id}` - view alert details
- `/earlycore:alerts pause {id}` - pause an alert
- `/earlycore:alerts resume {id}` - resume a paused alert
- `/earlycore:alerts delete {id}` - soft-delete an alert (asks for confirmation)

### Results

Run `/earlycore:results` to list security issues. Other actions:

- `/earlycore:results stats` - severity breakdown and trends
- `/earlycore:results agents` - list monitored AI agents
- `/earlycore:results issue-detail {id}` - view a specific issue
- `/earlycore:results update-issue {id}` - change status or assignment

### Status

Run `/earlycore:status` to verify your API connection, authentication, and see what products are enabled.

## Agents

The plugin includes two agent definitions for deeper analysis:

| Agent | What it does |
| --- | --- |
| `security-scanner` | Reviews code for LLM security vulnerabilities: prompt injection, data leakage, unsafe input handling |
| `red-team-analyst` | Designs attack scenarios against your LLM application and provides remediation plans |

## How the API key works

- Your API key is generated per-user in the EarlyCore dashboard
- It starts with `ec_` and is tied to your account
- The plugin sends it as a Bearer token in API requests
- The key is never printed, logged, or stored by the plugin
- If the key is compromised, rotate it at https://app.earlycore.dev/settings/api-keys

## Troubleshooting

**Skills say the API key is not set**

Make sure you exported it in the same shell session where you launched Claude Code:

```
export EARLYCORE_API_KEY=ec_your_key_here
claude -plugin-dir ./src/plugins/earlycore-plugin
```

If you added it to `~/.zshrc`, restart your terminal or run `source ~/.zshrc` first.

**API returns 401**

Your key may be expired or revoked. Generate a new one at https://app.earlycore.dev/settings/api-keys.

**API returns 403**

The product you are trying to access is not enabled for your account. Contact your organization admin.

**API is unreachable**

Check your network connection and verify the API URL. If self-hosted, make sure your server is running. Check https://status.earlycore.dev for service status.

## Requirements

- Claude Code v2.0+
- EarlyCore account with API key

## License

MIT
