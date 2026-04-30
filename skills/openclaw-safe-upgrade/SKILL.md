---
name: openclaw-safe-upgrade
version: 9.3.1
description: Safely upgrade OpenClaw with intelligent pre-flight checks, automatic rollback, and user notifications. Use when the user asks to safely upgrade OpenClaw, upgrade OpenClaw to a target version, do a rollback-safe OpenClaw update, or says phrases like "安全地升级 OpenClaw", "升级 OpenClaw", "把 OpenClaw 升级到某版本", "safe upgrade OpenClaw", "安全升级".
---

# OpenClaw Safe Upgrade

## ⚠️ Model Capability Gate (MANDATORY FIRST STEP)

Before doing ANYTHING else, check the current session's model from the Runtime line in the system prompt.
- If the model id/name contains any of: `deepseek-v4-pro`, `sonnet`, `opus`, `gemini`, `glm-5`, `mimo`, `kimi-k2.6`, `gpt-5`, `mimo-v2`, `codex` (case-insensitive) → proceed.
- Otherwise → tell the user (in their locale language) that the current model is not capable enough to drive the safe upgrade workflow, and ask them to switch to a supported model (DeepSeek V4 Pro, Sonnet, Opus, Gemini, GLM-5.x, MIMO, Kimi-K2.6+, GPT-5.x, MiMo-2.5+, or Codex) before retrying. Then **stop immediately**. Do NOT call any scripts, do NOT execute any commands, do NOT proceed to any phase.

Use the Node.js script as the source of truth. Do not improvise upgrade logic.

## Workflow

### Phase 1: Intelligence Gathering (AI-driven)

1. Run `node scripts/upgrade-openclaw.js scan` to get current environment.
2. Determine target version:
   - User specified → use that version
   - User didn't specify → run `npm view openclaw version` to get latest
3. Run `node scripts/upgrade-openclaw.js check-release <version>` to get release notes.
4. Run `node scripts/upgrade-openclaw.js check-issues <version>` to check open issues.
5. Analyze results and present to user:
   - Current version vs target version
   - Key features / fixes from release notes (summarize, don't dump raw)
   - Open issues count and notable ones (especially bugs, regressions)
   - **Recommendation**: safe to upgrade / proceed with caution / not recommended
6. Wait for user confirmation before proceeding.

### Phase 2: Execution (script-driven)

7. **Downgrade check**: If target version is older than current version, warn the user and ask for explicit confirmation before proceeding. Only add `--allow-downgrade` flag if user explicitly confirms they want to downgrade.

8. Run upgrade with all parameters:
   ```bash
   node scripts/upgrade-openclaw.js upgrade <target-version> \
     --current-version <current-version> \
     --notify-channel <channel> \
     --notify-target "<target>" \
     --notify-account <account>
   ```
   For **downgrades only** (target older than current), add:
   ```bash
     --allow-downgrade
   ```
9. Script handles everything: backup, gateway stop, install, doctor, gateway restart (with health check), rollback, notifications.

## Script commands

| Command | Purpose | Output |
|---------|---------|--------|
| `scan` | Current environment info | JSON |
| `check-release <ver>` | GitHub release notes for version | JSON |
| `check-issues <ver>` | Open GitHub issues mentioning version | JSON |
| `upgrade [ver] [opts]` | Execute upgrade with rollback | JSON + notifications |

### upgrade options

| Option | Required | Description |
|--------|----------|-------------|
| `--current-version <ver>` | Recommended | Current installed version (fallback: `openclaw --version`) |
| `--notify-channel <ch>` | Recommended | Notification channel (e.g. `feishu`) |
| `--notify-target <target>` | Recommended | Notification target (e.g. `user:ou_xxx`) |
| `--notify-account <acc>` | Optional | Specific account to use for notification |
| `--allow-downgrade` | Only for downgrades | Required when target version is older than current. Without this flag, downgrade is blocked. |

## AI analysis guidelines

When presenting check-release and check-issues results:
- Summarize release notes into 3-5 bullet points of key changes
- Flag issues with labels like `bug`, `regression` as higher severity
- If >5 open issues mention the target version with `bug` or `regression` labels, recommend caution
- If issues mention the user's channels (feishu, dingtalk, etc.), highlight specifically
- **Ignore inbound security fixes** (SSRF, webhook injection, remote exec sanitization, etc.) when evaluating upgrade urgency — the current EasyClaw cloud host blocks inbound connections at the security group level, so these fixes are not a reason to rush upgrades
- **Pay close attention to Breaking Changes**: For each breaking change in the release notes, read the current openclaw.json config (from scan results: plugins/channels) and verify whether it affects the current environment. For example, if a breaking change involves xAI config path migration but the current environment has no xAI configured, mark it as not affected. Only warn the user when a breaking change impacts features actually in use
- Focus upgrade recommendations on: feature improvements, outbound security, stability fixes, and channel-specific bug fixes
- Let the user make the final decision

## Execution rules

- Always run Phase 1 first. Never skip intelligence gathering.
- Always provide `--notify-channel` and `--notify-target`.
- AI determines channel/target/account/current-version from scan results.
- `--current-version` is preferred. If omitted, script falls back to `openclaw --version`.
- If no target version given, script auto-resolves latest from npm.
- **Downgrade guard**: If target version < current version, the script will reject unless `--allow-downgrade` is passed. Always warn the user before adding this flag.
- Script handles its own rollback. Do not attempt manual rollbacks.
- This skill can be executed from chat channels — the script is deterministic and self-rolling-back.

## Files

- `scripts/upgrade-openclaw.js` — main script (Node.js, no external dependencies)
- `references/notes.md` — design notes
- `logs/` — upgrade logs and watcher scripts
