# 飞书消息去重功能

## ✅ 已安装

功能已成功应用到飞书插件，防止 Gateway 重启后重复回复消息。

## 工作原理

1. **收到消息时**：检查 `message_id` 是否在已回复列表中
2. **已回复过**：跳过处理，日志显示 `[feishu-dedup] Message om_xxx already replied, skipping`
3. **未回复过**：正常处理并回复
4. **回复成功后**：记录 `message_id` 到 `~/.openclaw/workspace/memory/feishu_replied.json`

## 存储位置

```
~/.openclaw/workspace/memory/feishu_replied.json
```

格式：
```json
{
  "om_x100b57f7762fac84b2865dfdc2f59de": 1739428519000,
  "om_x100b57f66bcb14b0b24694025f955b1": 1739428401000
}
```

## 更新后恢复

如果 OpenClaw 更新导致修改被覆盖，运行：

```bash
~/.openclaw/workspace/patches/apply-feishu-dedup.sh
openclaw gateway restart
```

## 备份

原始文件备份在：
```
~/.openclaw/workspace/patches/feishu-dedup/bot.ts.original
```

## 验证

查看日志确认功能正常：
```bash
tail -f ~/.openclaw/logs/gateway.log | grep feishu-dedup
```

成功记录时会看到：
```
[feishu-dedup] Recorded message om_xxx
```

重复消息被拦截时会看到：
```
[feishu-dedup] Message om_xxx already replied, skipping
```

## 清理

保留最近 7 天的记录，超过 7 天自动丢弃（不需要手动清理）。

---

**实施日期**: 2026-02-11  
**版本**: 1.0  
**作者**: 啵子
