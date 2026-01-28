[English](./RUNBOOK.en.md) | [한국어](./RUNBOOK.ko.md) | **日本語** | [中文](./RUNBOOK.zh.md)

---

# ランブック（まずLAN）

## 1) Relay（サーバーホスト）
- まずLANでHTTP起動を確認
- 後からHTTPS + ポートフォワード（443のみ）

## 2) Agent（ワーカーホスト）
- 設定：
  - `relayUrl`（WS）
  - `workspaceRoot`
  - `commandAllowlist`

## 3) Web UI
- API base URL を Relay（LAN）に設定

## 4) 確認
- 簡単な job を作成し
  - ログ配信
  - success/fail 遷移を確認
