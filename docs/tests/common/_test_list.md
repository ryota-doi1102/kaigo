# 共通処理テスト仕様書一覧

## ルール

- ID は層ごとに `COMMON-BE-{連番2桁}`（backend）／`COMMON-FE-{連番2桁}`（frontend）で新規採番する（層ごとに独立した連番。廃止しても再利用しない）
- 仕様書は `backend/` と `frontend/` に配置する
- 対象は「複数箇所から使われ、特定の DB・API・SCR ID に紐づかない実装」

## backend

| ID | 対象 | 種別 | 状態 | ファイル | 説明 |
|---|---|---|---|---|---|
| COMMON-BE-01 | `maskEmail` | 共通処理 | 有効 | docs/tests/common/backend/COMMON-BE-01.md | ログ出力用のメールアドレスマスク（利用箇所 7） |
| COMMON-BE-02 | `getAppLogger` / `initLogger` | 共通処理 | 有効 | docs/tests/common/backend/COMMON-BE-02.md | backend ロガー。他分類が 18 ファイルでモックする対象（利用箇所 15） |
| COMMON-BE-03 | `AppError` / `errorHandler` / `notFoundHandler` | ミドルウェア | 有効 | docs/tests/common/backend/COMMON-BE-03.md | 共通エラーハンドラー。本番でのメッセージ隠蔽を含む（利用箇所 10） |

## frontend

| ID | 対象 | 種別 | 状態 | ファイル | 説明 |
|---|---|---|---|---|---|
| COMMON-FE-01 | `apiFetch` / `ApiError` | API クライアント | 有効 | docs/tests/common/frontend/COMMON-FE-01.md | 全 API 呼び出しの土台。画面テストでは常にバイパスされる（利用箇所 2） |
| COMMON-FE-02 | トークン管理 | 共通処理 | 有効 | docs/tests/common/frontend/COMMON-FE-02.md | localStorage を使ったトークン保存・破棄（利用箇所 3） |
| COMMON-FE-03 | `getAppLogger` / `initLogger` | 共通処理 | 有効 | docs/tests/common/frontend/COMMON-FE-03.md | frontend ロガー（利用箇所 2） |
| COMMON-FE-04 | `RequireAuth` | 共通コンポーネント | 有効 | docs/tests/common/frontend/COMMON-FE-04.md | 保護ルートの認証ガード（利用箇所 1） |

> 種別: `API クライアント` / `状態管理` / `共通コンポーネント` / `共通処理` / `ミドルウェア`

## 対象外

規約の担当範囲には含まれるが、以下は現時点で TC を設けていない（規約の「利用箇所の多いものから優先して TC を設ける」に従った判断）。

| 対象 | 理由 |
|---|---|
| `components/shadcn/custom/input/`（10本） | 画面システム層テスト経由で実物が動作している |
| `components/shadcn/custom/DeleteConfirmDialog.tsx`・`LeaveConfirmDialog.tsx` | **参照 0 件（未使用）** |
| `components/common/{AppLayout,Header,Footer,SideMenu}.tsx` | 表示のみで分岐が少なく、優先度を下げている |
| `contexts/JobsContext.tsx`・`lib/api/users.ts` | `main.tsx` から `JobsProvider` としてマウントされているが、ポーリング先の `/api/v1/users/import/jobs/...` は **backend に存在しない**（テンプレート由来の未完成機能） |
| `hooks/use-mobile.ts`・`lib/utils.ts`・`routes.tsx` | 利用箇所が限定的で実装も薄い |
| `backend/src/middleware/auth.ts` | API-SESSION-01/02 のルート層テストが Gatekeeper Introspection の各分岐まで通しており、間接的に担保されている |
| `shared/schemas/`・`shared/constants/validationMessages.ts` | 画面ロジック層テストが `safeParse` でメッセージまで検証している |

> `frontend/src/components/shadcn/original/` は shadcn の生成物のため規約上そもそも対象外。
