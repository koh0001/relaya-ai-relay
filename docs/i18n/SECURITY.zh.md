[English](./SECURITY.en.md) | [한국어](./SECURITY.ko.md) | [日本語](./SECURITY.ja.md) | **中文**

---

# 安全

Relaya 可修改文件并执行命令，默认按高风险系统运维。

## 强制安全护栏
- 仅执行 **allowlist**（禁止任意 shell）
- **WORKSPACE_ROOT 沙箱**（防路径穿越）
- 敏感文件 **denylist**（`.env`、密钥、凭据）
- 文件/补丁/日志大小限制
- 对外 TLS(HTTPS) + 限流 + 审计日志
