[English](./SECURITY.en.md) | [한국어](./SECURITY.ko.md) | **日本語** | [中文](./SECURITY.zh.md)

---

# セキュリティ

Relaya はファイル変更/コマンド実行が可能です。デフォルトで高リスクとして運用してください。

## 必須の安全装置
- **allowlist のみ**（任意シェル禁止）
- **WORKSPACE_ROOT サンドボックス**
- 機密ファイル **denylist**（`.env`、鍵、資格情報）
- ファイル/パッチ/ログのサイズ制限
- 公開は TLS(HTTPS) + レート制限 + 監査ログ
