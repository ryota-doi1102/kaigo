/**
 * API レスポンスの共通型。
 * 前後端で共有する契約のため実体は `shared/types/api.ts` に置き、ここでは再エクスポートのみ行う。
 */
export type { ApiResponse, ErrorCode, ErrorResponse, SuccessResponse } from "@shared/types/api.js";
