// Vitest のセットアップ。
// - @testing-library/jest-dom のマッチャー（toBeInTheDocument / toBeDisabled 等）を有効化する
// - vitest.config.ts は globals: false のため Testing Library の自動クリーンアップが登録されない。
//   テスト間で DOM が残らないよう afterEach で明示的に cleanup する。
// - jsdom 29.1.1 は localStorage / sessionStorage をオブジェクトとしては公開するが
//   getItem 等のメソッドを提供しないため、テスト環境用に in-memory の Storage を差し込む。
//   これは環境の穴埋めであり、テスト対象（frontend/src/lib/auth.ts 等）はモックしない。
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

/** 最小構成の in-memory Storage */
const createMemoryStorage = (): Storage => {
	const store = new Map<string, string>();
	return {
		get length() {
			return store.size;
		},
		clear: () => store.clear(),
		getItem: (key: string) => store.get(key) ?? null,
		key: (index: number) => Array.from(store.keys())[index] ?? null,
		removeItem: (key: string) => {
			store.delete(key);
		},
		setItem: (key: string, value: string) => {
			store.set(key, String(value));
		},
	};
};

// jsdom が機能する Storage を提供している場合はそのまま使う。
// vi.stubGlobal ではなく defineProperty で差し込むのは、
// テスト側の vi.unstubAllGlobals() で巻き添えに解除されないようにするため。
for (const key of ["localStorage", "sessionStorage"] as const) {
	if (typeof globalThis[key]?.getItem !== "function") {
		Object.defineProperty(globalThis, key, {
			value: createMemoryStorage(),
			configurable: true,
			writable: true,
		});
	}
}

afterEach(() => {
	cleanup();
});
