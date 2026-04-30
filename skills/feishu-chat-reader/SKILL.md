# feishu-chat-reader Skill

读取飞书群聊的历史消息记录并生成智能总结。专门用于群聊消息分析。

## 触发场景
- 总结群聊
- 群里讨论了什么
- 查看群消息
- 分析群对话
- 会议纪要

## 关键词
群聊、群里、群消息、群对话、这个群、当前群、总结讨论、总结对话

## 功能

### 群成员缓存
- **脚本**: `scripts/update_group_cache_cron.py`
- **调度**: 每天 9:00 自动运行
- **缓存位置**: `/home/ecs-user/.openclaw/workspace/cache/feishu-groups/`

### 消息总结
（待实现）

## 配置要求

### 飞书 API 权限
需要以下权限才能获取群成员信息：
- `feishu:contact:group:read` - 读取群组信息
- `feishu:contact:user:read` - 读取用户信息

### API 端点
```
GET https://open.feishu.cn/open-apis/im/v1/chats/{chat_id}/members
GET https://open.feishu.cn/open-apis/contact/v3/users/{user_id}
```

## 缓存结构

```json
{
  "version": 1,
  "updated_at": "ISO8601 timestamp",
  "groups": {
    "chat_id": {
      "name": "群名称",
      "members": [
        {
          "user_id": "ou_xxx",
          "name": "用户名称",
          "avatar": "头像 URL"
        }
      ],
      "cached_at": "ISO8601 timestamp"
    }
  }
}
```
