import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

// Decides once, when the session check has finished. A login done on the
// page itself never triggers a redirect (LoginForm navigates to state.from).
function GuestRoute() {
  const { isAuthenticated, loading } = useAuth();
  const [wasAuthenticated, setWasAuthenticated] = useState(null);

  if (loading) return null;

  if (wasAuthenticated === null) {
    setWasAuthenticated(isAuthenticated);
    return null;
  }

  if (wasAuthenticated) return <Navigate to="/" replace />;

  return <Outlet />;
}

export default GuestRoute;
