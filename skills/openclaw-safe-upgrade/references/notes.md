# Notes

## Execution context
- This skill can be executed from any channel (including feishu). The script is deterministic and self-rolling-back.
- AI is responsible for identifying the user's primary channel and notify target before calling the script.
- Script does not analyze who the user is or which channel to use — these are passed as parameters.

## Gateway restart behavior
- `openclaw doctor --fix` triggers gateway restart via systemd.
- systemd kills the entire process group (KillMode=control-group).
- Therefore, the watcher must be spawned BEFORE doctor --fix.
- The watcher waits for gateway to recover, then sends the final notification via `openclaw message send` CLI.

## Known edge cases
- Downgrading to an old version that doesn't recognize new config fields (e.g. channels.qqbot) will cause all `openclaw` CLI commands to fail with "Config invalid". The rollback path restores the original config, which fixes this.
- npm install may take >2 minutes. Timeout is set to 300 seconds.
- npm deprecation warnings produce stderr output but exit=0. Treated as success.

## Notification flow
### Success: 3 notifications
1. 升级开始 🚀
2. 安装完毕，正在验证 🔄
3. 升级成功 ✅

### Rollback: up to 3 notifications
1. 升级开始 🚀
2. 升级失败，正在回滚 ⚠️ (best-effort, CLI may be broken)
3. 回滚成功 ✅ / 回滚异常 🔴
