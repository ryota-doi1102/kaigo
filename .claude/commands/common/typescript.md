# TypeScript 共通ルール

フロントエンド・バックエンド共通の TypeScript コーディングルール。

詳細は `docs/rules/common/typescript.md` を参照。

---

## ルール

| ルール | 内容 |
|---|---|
| strict モード | 常に有効 |
| `any` 禁止 | 型が不明な場合は `unknown` を使う |
| 型定義 | `interface` より `type` を優先 |
| 関数の型 | 引数・戻り値に必ず型を明示 |
| 非 null アサーション（`!`） | 使用禁止 |
| 関数定義 | `function` より `const`（アロー関数）を優先 |
