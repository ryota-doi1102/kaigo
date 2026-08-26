# .claude/

Claude Code の設定・規約ファイルを管理するフォルダ。

## フォルダ構成

```
.claude/
├── CLAUDE.md          # プロジェクト全体のガイドライン（Claude が自動参照）
├── README.md          # このファイル
└── commands/          # 規約・手順ドキュメント（スキルとして呼び出し可能）
    ├── coding/
    │   ├── api.md     # /coding:api
    │   ├── db.md      # /coding:db
    │   └── screen.md  # /coding:screen
    ├── commit/
    │   ├── api.md           # /commit:api
    │   ├── api-test.md      # /commit:api-test
    │   ├── common-test.md   # /commit:common-test
    │   ├── db.md            # /commit:db
    │   ├── db-test.md       # /commit:db-test
    │   ├── scenario-test.md # /commit:scenario-test
    │   ├── screen.md        # /commit:screen
    │   └── screen-test.md   # /commit:screen-test
    ├── common/
    │   ├── backend.md          # /common:backend
    │   ├── comment-logging.md  # /common:comment-logging
    │   ├── test.md             # /common:test
    │   ├── typescript.md       # /common:typescript
    │   └── validation.md       # /common:validation
    ├── review/
    │   ├── api.md           # /review:api
    │   ├── api-test.md      # /review:api-test
    │   ├── common-test.md   # /review:common-test
    │   ├── db.md            # /review:db
    │   ├── db-test.md       # /review:db-test
    │   ├── scenario-test.md # /review:scenario-test
    │   ├── screen.md        # /review:screen
    │   └── screen-test.md   # /review:screen-test
    ├── rules/
    │   └── check.md   # /rules:check
    ├── spec/
    │   ├── api.md     # /spec:api
    │   ├── db.md      # /spec:db
    │   └── screen.md  # /spec:screen
    ├── test/
    │   ├── api.md       # /test:api      （ルート層 / サービス層）
    │   ├── common.md    # /test:common   （backend / frontend）
    │   ├── db.md        # /test:db       （スキーマ層 / リポジトリ層）
    │   ├── scenario.md  # /test:scenario
    │   └── screen.md    # /test:screen   （ロジック層 / システム層）
    └── test-spec/
        ├── api.md       # /test-spec:api
        ├── common.md    # /test-spec:common
        ├── db.md        # /test-spec:db
        ├── scenario.md  # /test-spec:scenario
        └── screen.md    # /test-spec:screen
```

## コマンド一覧

### 実装規約（coding/）

| コマンド | 説明 |
|---|---|
| `/coding:api` | backend API コーディング規約 |
| `/coding:db` | backend DB コーディング規約 |
| `/coding:screen` | frontend コーディング規約 |

### 仕様書規約（spec/）

| コマンド | 説明 |
|---|---|
| `/spec:api` | API 仕様書規約 |
| `/spec:db` | DB 仕様書規約 |
| `/spec:screen` | 画面仕様書規約 |

### テスト実装規約（test/）

| コマンド | 説明 |
|---|---|
| `/test:db` | DB テスト規約（スキーマ層・リポジトリ層） |
| `/test:api` | API テスト規約（ルート層・サービス層） |
| `/test:screen` | 画面テスト規約（ロジック層・システム層） |
| `/test:common` | 共通処理テスト規約（backend・frontend） |
| `/test:scenario` | シナリオテスト規約（全層起動） |

### テスト仕様書規約（test-spec/）

| コマンド | 説明 |
|---|---|
| `/test-spec:db` | DB テスト仕様書規約 |
| `/test-spec:api` | API テスト仕様書規約 |
| `/test-spec:screen` | 画面テスト仕様書規約 |
| `/test-spec:common` | 共通処理テスト仕様書規約 |
| `/test-spec:scenario` | シナリオテスト仕様書規約 |

### 共通規約（common/）

| コマンド | 説明 |
|---|---|
| `/common:backend` | backend 共通コーディング規約 |
| `/common:typescript` | TypeScript 共通ルール |
| `/common:comment-logging` | コメント・ロギング規約 |
| `/common:validation` | バリデーション規約 |
| `/common:test` | テスト共通ルール（分類・層・ID・TC 番号体系の唯一の真実source） |

### レビュー（review/）

| コマンド | 説明 |
|---|---|
| `/review:api` | API 仕様書・実装を4観点でレビュー |
| `/review:api-test` | API テスト仕様書・テストコードを4観点でレビュー |
| `/review:db` | DB 仕様書・スキーマを4観点でレビュー |
| `/review:db-test` | DB テスト仕様書・テストコードを4観点でレビュー |
| `/review:screen` | 画面仕様書・フロントエンド実装を4観点でレビュー |
| `/review:screen-test` | 画面テスト仕様書・テストコードを4観点でレビュー |
| `/review:common-test` | 共通処理テスト仕様書・テストコードを4観点でレビュー |
| `/review:scenario-test` | シナリオテスト仕様書・テストコードを4観点でレビュー |

### 整合性チェック（rules/）

| コマンド | 説明 |
|---|---|
| `/rules:check` | 規約・コマンド・テンプレート・登録簿の drift を検出し修正案を提示 |

### コミット（commit/）

| コマンド | 説明 |
|---|---|
| `/commit:api` | API 実装のコミット |
| `/commit:api-test` | API テストコード・仕様書のコミット |
| `/commit:db` | DB 実装のコミット |
| `/commit:db-test` | DB テストコード・仕様書のコミット |
| `/commit:screen` | 画面実装のコミット |
| `/commit:screen-test` | 画面テストコード・仕様書のコミット |
| `/commit:common-test` | 共通処理テストコード・仕様書のコミット |
| `/commit:scenario-test` | シナリオテストコード・仕様書のコミット |

## ファイルの追加方法

`commands/` 配下に Markdown ファイルを置くと、スキルとして呼び出せます。

```
commands/<name>.md              →  /<name>
commands/<subdir>/<name>.md     →  /<subdir>/<name>
```
