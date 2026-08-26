import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";

/** テーブルからカラム定義（メタデータ）を名前で取得する */
export const getColumn = (table: PgTable, name: string) => {
	const column = getTableConfig(table).columns.find((c) => c.name === name);
	if (!column) throw new Error(`column not found: ${name}`);
	return column;
};

/** テーブルのインデックス定義（名前・対象カラム・unique 種別）を取得する */
export const getIndexes = (table: PgTable) => {
	return getTableConfig(table).indexes.map((idx) => ({
		name: idx.config.name,
		columns: idx.config.columns.map((c) => ("name" in c ? c.name : String(c))),
		unique: idx.config.unique,
	}));
};

/** テーブルの外部キー定義（参照カラム・参照先カラム・削除時動作）を取得する */
export const getForeignKeys = (table: PgTable) => {
	return getTableConfig(table).foreignKeys.map((fk) => {
		const ref = fk.reference();
		return {
			columns: ref.columns.map((c) => c.name),
			foreignColumns: ref.foreignColumns.map((c) => c.name),
			onDelete: fk.onDelete,
		};
	});
};
