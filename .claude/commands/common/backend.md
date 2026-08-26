# backend コーディング規約（共通）

backend 実装時に共通して参照するルール。

詳細は `docs/rules/common/backend.md` を参照。

---

## TypeScript 共通ルール

詳細は `/common:typescript` を参照。

---

## ディレクトリ構成

```
backend/src/
├── routes/        # ルーティング（リソース単位）
├── services/      # ビジネスロジック（API 単位でファイル分割）
├── repositories/  # DB アクセス（テーブル単位でファイル分割）
├── middleware/    # 共通ミドルウェア（認証・エラーハンドラ）
├── schemas/       # backend 固有のスキーマ拡張（ルートはここから import する）
├── lib/           # 共通ライブラリ（ロガー等）
├── db/            # DB接続・スキーマ定義
└── types/         # backend 固有の型定義
```

- `routes/` にはルーティングのみ記述する
- ビジネスロジックは `services/` に切り出す
- `routes/` から直接 `db`・`repositories/` を呼ばない（必ず `services/` 経由）
- `services/` から `db` を直接呼ばない（必ず `repositories/` 経由。例外はトランザクションの開始のみ）
- トランザクションはサービス層で開始し、`tx` を `Executor` 型（`repositories/types.ts`）でリポジトリに引き渡す
- サービスは API 単位でファイルを分割し、`index.ts` でまとめてエクスポートする

---

## 環境変数

- 接続情報・シークレットは必ず環境変数で管理する（コードにハードコードしない）
- `.env` は `.gitignore` に含めること
- 変数を追加したらリポジトリルートの `.env.local.example`・`.env.production.example` の両方に変数名と説明を記載すること

---

## 関連規約

| 規約 | コマンド |
|---|---|
| API 実装 | `/coding:api` |
| DB 実装 | `/coding:db` |
| TypeScript 共通ルール | `/common:typescript` |
| Unit テスト | `/common:test` |
| コメント・ロギング | `/common:comment-logging` |
| バリデーション | `/common:validation` |
