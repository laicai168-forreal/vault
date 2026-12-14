import { ReactNode } from "react";
import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { RootState } from "../store/store";

export default function RequireAuth({ children }: { children: ReactNode }) {
    const signedIn = useSelector((state: RootState) => state.auth.isAuthenticated);
    const location = useLocation();

    if (!signedIn) {
        return <Navigate to="/login" replace state={{ returnTo: location.pathname + location.search }} />;
    }

    return <>{children}</>;
}
