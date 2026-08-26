import { Navigate, Outlet } from "react-router-dom";
import { isAuthenticated } from "@/lib/auth";

export const RequireAuth = () => {
	if (!isAuthenticated()) {
		return <Navigate to="/sign-in" replace />;
	}
	return <Outlet />;
};
