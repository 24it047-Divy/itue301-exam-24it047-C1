import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function NavBar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState({ state: "checking", detail: "Checking API..." });

  useEffect(() => {
    apiRequest("/api/v1/health")
      .then((data) => {
        setHealth({ state: "ok", detail: `API ${data.status}` });
      })
      .catch(() => {
        setHealth({ state: "err", detail: "API offline" });
      });
  }, []);

  function handleLogout() {
    logout("");
    navigate("/login", { replace: true });
  }

  return (
    <header className="header">
      <div className="brand-group">
        <NavLink to="/" className="brand brand-link">
          MediSlot
        </NavLink>
        <span className="badge">Clinic Portal</span>
      </div>

      {isAuthenticated && (
        <nav className="nav-links" aria-label="Primary Navigation">
          {role !== "doctor" && (
            <>
              <NavLink
                to="/appointments"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                My Appointments
              </NavLink>
              <NavLink
                to="/book"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                Book Appointment
              </NavLink>
            </>
          )}
          {role === "doctor" && (
            <NavLink
              to="/doctor"
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              Doctor Panel
            </NavLink>
          )}
        </nav>
      )}

      <div className="header-actions">
        <div className="status-pill-mini">
          <span
            className={`dot ${
              health.state === "ok" ? "ok" : health.state === "err" ? "err" : ""
            }`}
          />
          <span>{health.detail}</span>
        </div>

        {isAuthenticated ? (
          <>
            <span className="user-chip">
              {user.name} <strong className="role-tag">{role}</strong>
            </span>
            <button type="button" className="btn secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <NavLink to="/login" className="btn primary nav-btn">
            Login
          </NavLink>
        )}
      </div>
    </header>
  );
}
