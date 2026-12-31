import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { selectIsAuthed, selectIsAdmin, selectUser } from "../app/authSlice.js";

export default function ProtectedRoute({ children, adminOnly = false }) {
  const isAuthed = useSelector(selectIsAuthed);
  const isAdmin = useSelector(selectIsAdmin);
  const user = useSelector(selectUser);
  const location = useLocation();

  if (!isAuthed) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (adminOnly && !(isAdmin || user?.role === "admin")) {
    return <Navigate to="/" replace />;
  }
  return children;
}
