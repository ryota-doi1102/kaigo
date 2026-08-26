# backend コーディング規約（共通）

---

## TypeScript 共通ルール

→ `docs/rules/common/typescript.md` を参照。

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
- サービスは API 単位でファイルを分割し、`index.ts` でまとめてエクスポートする

---

## アーキテクチャの層

一般的な4層アーキテクチャは、このプロジェクトでは以下に対応する。

| 層 | 対応する実装 | 責務 |
|---|---|---|
| **プレゼンテーション層**（Controller / API） | `backend/src/routes/`<br>`backend/src/middleware/`<br>`backend/src/schemas/` | HTTP の受け口。ルーティング・リクエストのバリデーション・認証・レスポンスの組み立て・エラーの HTTP 変換 |
| **サービス層**（Service） | `backend/src/services/{リソース}Service/API-XXX-YY.ts` | API 1本ぶんの処理の流れ。リポジトリの呼び出し順序・トランザクション境界・ログ出力 |
| **ビジネス層**（Domain / Business Logic） | **専用ディレクトリを持たない**（下記参照） | 業務ルールの判定 |
| **データアクセス層**（Repository / DAO） | `backend/src/repositories/`<br>`backend/src/db/schema/` | DB へのクエリ発行。WHERE 条件（論理削除・失効の除外）とテーブル定義 |

### ビジネス層を独立させていない

**このプロジェクトはビジネス層に相当するディレクトリを持たず、業務ルールをサービス層に内包している。** 現状の業務ルールが「トークンが失効していないか」「退会済みユーザーを除外するか」といった粒度で、独立したドメインモデルを立てるほどの複雑さがないため。

業務ルールの実体は以下に分散している。

| 置き場所 | 内容 | 例 |
|---|---|---|
| `services/{リソース}Service/API-XXX-YY.ts` | API 固有の業務ルール | パスワード照合の成否判定（`API-AUTH-03.ts`） |
| `services/{リソース}Service/common.ts` | リソース内で共有する業務ルール | トークンの有効性判定（`getTokenInvalidReason`）・トークン発行 |
| `shared/constants/` | 業務上の区分値 | ロール定義（`roles.ts`） |
| `shared/schemas/` | 入力値の業務ルール | パスワードの文字種・文字数（`auth.ts`） |
| `shared/utils/` | 副作用のない業務ロジック | ログ用のメールアドレスマスク（`mask.ts`） |

ドメインモデルが必要なほど業務ルールが増えた場合は、まず `services/*/common.ts` に集約し、それでも肥大化したら `backend/src/domain/` の新設を検討する。

### 依存の向き

```
routes/  →  services/  →  repositories/  →  db/
   ↓           ↓              ↓
        middleware/ ・ lib/ ・ shared/（全層から参照可）
```

- 逆向きの依存を作らない（`repositories/` から `services/` を import しない）
- 層を飛ばさない（`routes/` から `repositories/` を直接呼ばない）
- トランザクションはサービス層で開始し、`Executor` 型（`repositories/types.ts`）でリポジトリに引き渡す

### 層とテスト分類の対応

各層は、テスト5分類（`/common:test`）のいずれかが担当する。

| 層 | テスト分類 / 層 | テストコード |
|---|---|---|
| プレゼンテーション層 | api / ルート | `backend/src/tests/api/route/` |
| サービス層（＋ビジネス層） | api / サービス | `backend/src/tests/api/service/` |
| データアクセス層 | db / リポジトリ・db / スキーマ | `backend/src/tests/db/{repository,schema}/` |
| `middleware/`・`lib/`・`shared/` | common / backend | `backend/src/tests/common/` |

**ビジネス層は独立していないため、専用のテスト分類も設けない。** 業務ルールは api / サービス層のテストで検証する。

---

## 環境変数

- 接続情報・シークレットは必ず環境変数で管理する（コードにハードコードしない）
- `.env` は `.gitignore` に含めること
- 変数を追加したらリポジトリルートの `.env.local.example`・`.env.production.example` の両方に変数名と説明を記載すること

---

## Unit テスト（Vitest）

- テストファイルは分類・層ごとのディレクトリに配置する（上表「層とテスト分類の対応」を参照）
- `describe` でリソース・機能単位にグループ化する
- `it` / `test` の説明は日本語で記述する
- Arrange / Act / Assert（AAA）パターンに従う
- 外部依存（DB・外部 API）は必ずモックする

```bash
npm run test                  # watch モード
npm run test:run              # 1回実行（CI用）
npm run test:coverage         # カバレッジ確認
```

カバレッジ目標：`services/` は 80% 以上

---

## Linter / Formatter

frontend と同じく Biome を使用する。設定はリポジトリルートの `biome.json`（インデントはタブ・クォートはダブル・`noExplicitAny` と `noNonNullAssertion` は error）。

```bash
# backend/ で実行
npm run lint       # チェック
npm run lint:fix   # 自動修正
npm run format     # フォーマットのみ

# ルートで実行するとリポジトリ全体（frontend・backend・shared・e2e）をチェックする
npm run lint
```

---

## 関連規約

| 規約 | ファイル |
|---|---|
| API 実装（Hono・ルーティング・レスポンス・認証） | `docs/rules/coding/api.md` |
| DB 実装（Drizzle ORM・スキーマ・クエリ・マイグレーション） | `docs/rules/coding/db.md` |
| コメント・ロギング | `docs/rules/common/comment-logging.md` |
| バリデーション | `docs/rules/common/validation.md` |
