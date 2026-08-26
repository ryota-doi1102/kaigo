import { useLocation } from "react-router-dom";

// 画面を追加したらここにタイトルを追加する（routes.tsx に定義済みのパスのみ）
const STATIC_TITLES: Record<string, string> = {
	"/": "ホーム",
};

const getPageTitle = (pathname: string): string => STATIC_TITLES[pathname] ?? "";

export const Header = () => {
	const { pathname } = useLocation();
	const pageTitle = getPageTitle(pathname);

	return (
		<header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-green-500 px-6">
			<span className="text-home tracking-tight">すくログ</span>
			{pageTitle && (
				<>
					<span className="text-green-200">/</span>
					<span className="text-base font-medium">{pageTitle}</span>
				</>
			)}
		</header>
	);
};
