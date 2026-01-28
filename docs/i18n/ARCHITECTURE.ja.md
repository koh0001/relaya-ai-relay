[English](./ARCHITECTURE.en.md) | [한국어](./ARCHITECTURE.ko.md) | **日本語** | [中文](./ARCHITECTURE.zh.md)

---

# アーキテクチャ

## コンポーネント
- **Web UI**: チャット入力、ジョブ一覧、ログ/差分表示
- **Relay**(Mac mini): 認証/ポリシー、キュー、ログ配信、（任意）Claude 編成
- **Agent**(LAN PC): サンドボックス、ファイル操作、allowlist コマンド、ログ配信

## フロー
1) Web UI が job を作成（`POST /jobs`）
2) Relay がポリシー検証し Agent へ配信（WS）
3) Agent が実行してログを配信
4) Relay が結果（diff/exit code）を保存して UI に提供

## Claude API（任意）
推奨フェーズ：
- Phase 1: **plan(JSON)** + **summary(JSON)**
- Phase 2: **patch(unified diff)**（厳格検証 + テスト必須）
- Phase 3: リトライ/ワークフロー（最大1回）

参照: [Extensibility](./EXTENSIBILITY.ja.md)
