**English** | [한국어](./SECURITY.ko.md) | [日本語](./SECURITY.ja.md) | [中文](./SECURITY.zh.md)

---

# Security

Relaya can modify files and run commands. Operate as high-risk by default.

## Mandatory safety rails
- **Allowlist-only** commands (no arbitrary shell)
- **WORKSPACE_ROOT sandbox** (no path traversal)
- **Denylist** sensitive files (`.env`, keys, credentials)
- Size limits for file reads, patches, and logs
- TLS for public access + rate limiting + audit logs
