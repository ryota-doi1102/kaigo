import type { db } from "../db/index.js";

/**
 * クエリの実行主体。
 * 既定は `db`。トランザクション内で呼ぶ場合はサービスから `tx` を渡す。
 */
export type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];
