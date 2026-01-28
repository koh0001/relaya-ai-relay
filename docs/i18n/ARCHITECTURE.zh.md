[English](./ARCHITECTURE.en.md) | [한국어](./ARCHITECTURE.ko.md) | [日本語](./ARCHITECTURE.ja.md) | **中文**

---

# 架构

## 组件
- **Web UI**：聊天输入、任务列表、日志/差分视图
- **Relay**（Mac mini）：认证/策略、任务队列、日志流、（可选）Claude 编排
- **Agent**（局域网PC）：沙箱、文件操作、allowlist 命令、日志流

## 流程
1) Web UI 创建任务（`POST /jobs`）
2) Relay 校验策略并派发给 Agent（WS）
3) Agent 执行并实时回传日志
4) Relay 存储结果（diff/exit code）并提供给 UI

## Claude API（可选）
建议阶段：
- Phase 1：**plan(JSON)** + **summary(JSON)**
- Phase 2：**patch(unified diff)**（严格校验 + 必跑测试）
- Phase 3：重试/工作流（最多1次）

参见：[Extensibility](./EXTENSIBILITY.zh.md)
