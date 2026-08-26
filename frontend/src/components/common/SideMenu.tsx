import { Home } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

// 画面を追加したらここにナビゲーション項目を追加する（routes.tsx に定義済みのパスのみ）
const NAV_ITEMS = [{ label: "ホーム", to: "/", icon: Home }] as const;

export const SideMenu = () => {
	return (
		<aside className="w-60 shrink-0 border-r bg-muted/30">
			<nav className="space-y-1 p-3">
				{NAV_ITEMS.map(({ label, to, icon: Icon }) => (
					<NavLink
						key={to}
						to={to}
						end
						className={({ isActive }) =>
							cn(
								"flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
								isActive
									? "bg-primary text-primary-foreground"
									: "text-muted-foreground hover:bg-accent hover:text-foreground",
							)
						}
					>
						<Icon className="size-4 shrink-0" />
						{label}
					</NavLink>
				))}
			</nav>
		</aside>
	);
};
