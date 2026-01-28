[English](./EXTENSIBILITY.en.md) | [한국어](./EXTENSIBILITY.ko.md) | [日本語](./EXTENSIBILITY.ja.md) | **中文**

---

# 可扩展性（未来）

## 目标
- 不硬编码地扩展 Unity/Android/Web
- 支持多 Agent（多台PC）与路由
- 安全地新增“工具”（文件操作/测试命令）

## 扩展点
### 1) 项目适配器（预设）
- workspaceRoot / denylist / allowlist / 默认上下文路径

### 2) allowlist 命令注册表
- commandId → 执行模板由 Agent 管理
- Relay 仅引用 commandId（不覆盖可执行细节）

### 3) 事件/Webhook
- job.created / started / succeeded / failed
- 为 Bot/通知/仪表盘集成提供基础

### 4)（可选）PR 工作流
- 生成补丁 → PR（后期）

### 5)（后期）RBAC/多租户
- 角色/权限与审计日志保留策略

## Bot 集成（Moltbot）
- Bot 仅调用 Relay API
- 回复短摘要 + jobId
- 详细日志/差分在 Web UI 查看
