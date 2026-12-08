import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <section className="panel">
        <div className="alert error">
          Access Denied: Your role (<strong>{role}</strong>) does not have permission to view this page.
        </div>
      </section>
    );
  }

  return children;
}
