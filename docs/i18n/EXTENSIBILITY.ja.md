[English](./EXTENSIBILITY.en.md) | [한국어](./EXTENSIBILITY.ko.md) | **日本語** | [中文](./EXTENSIBILITY.zh.md)

---

# 拡張性（将来）

## 目標
- Unity/Android/Web をハードコードせず拡張
- 複数 Agent（複数PC）とルーティング
- 新しい“ツール”を安全に追加

## 拡張ポイント
### 1) プロジェクトアダプタ（プリセット）
- workspaceRoot / denylist / allowlist / 既定コンテキスト

### 2) allowlist コマンドレジストリ
- commandId → 実行テンプレートは Agent 側で管理
- Relay は commandId のみ参照（実行内容を上書きしない）

### 3) イベント/Webhook
- job.created / started / succeeded / failed
- Bot/通知/ダッシュボード連携の基盤

### 4) （任意）PR ワークフロー
- パッチ生成 → PR（後期）

### 5) （後期）RBAC/マルチテナント
- 役割/権限、監査ログ保持

## Bot 連携（Moltbot）
- Bot は Relay API のみ呼び出し
- 返信は要約 + jobId
- 詳細ログ/差分は Web UI
