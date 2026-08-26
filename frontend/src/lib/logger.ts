import { configure, getConsoleSink, getLogger, getTextFormatter } from "@logtape/logtape";

const isProduction = import.meta.env.PROD;

// ロガーを初期化する（アプリ起動時に一度だけ呼び出す）
export const initLogger = async (): Promise<void> => {
	const textFormatter = getTextFormatter({
		// 構造化フィールドも出力する（開発時にログから原因を特定できるようにするため）
		format: ({ timestamp, level, category, message, record }) => {
			const properties =
				Object.keys(record.properties).length > 0 ? ` ${JSON.stringify(record.properties)}` : "";
			return `${timestamp} [${level.toUpperCase()}] ${category}: ${message}${properties}`;
		},
	});

	await configure({
		sinks: {
			// 本番: デフォルト（JSON）、開発: テキスト整形
			console: isProduction ? getConsoleSink() : getConsoleSink({ formatter: textFormatter }),
		},
		loggers: [
			{
				category: ["app"],
				sinks: ["console"],
				// 本番: info / warning / error / fatal
				// 開発: debug / info / warning / error / fatal
				lowestLevel: isProduction ? "info" : "debug",
			},
		],
	});
};

// カテゴリ別ロガーを取得するヘルパー
export const getAppLogger = (category: string[]): ReturnType<typeof getLogger> => {
	return getLogger(["app", ...category]);
};
