import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";
import { JobsProvider } from "@/contexts/JobsContext";
import { initLogger } from "@/lib/logger";
import { routes } from "@/routes";

// ロガーを初期化する（アプリ起動時に一度だけ）
await initLogger();

const router = createBrowserRouter(routes);

// biome-ignore lint/style/noNonNullAssertion: root element is always present in index.html
createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<JobsProvider>
			<RouterProvider router={router} />
		</JobsProvider>
	</StrictMode>,
);
