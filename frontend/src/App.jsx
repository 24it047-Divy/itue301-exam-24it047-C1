import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api/client.js";
import AuthForm from "./components/AuthForm.jsx";
import BookAppointment from "./components/BookAppointment.jsx";
import MyAppointments from "./components/MyAppointments.jsx";

const DoctorPanel = lazy(() => import("./components/DoctorPanel.jsx"));

const TOKEN_KEY = "medislot_token";
const USER_KEY = "medislot_user";

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [health, setHealth] = useState({ state: "checking", detail: "Checking API..." });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(() => loadStoredUser());
  const [activeTab, setActiveTab] = useState(() =>
    loadStoredUser()?.role === "doctor" ? "doctor" : "appointments"
  );
  const [sessionMessage, setSessionMessage] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    apiRequest("/api/v1/health")
      .then((data) => {
        setHealth({ state: "ok", detail: `API ${data.status}` });
      })
      .catch(() => {
        setHealth({ state: "err", detail: "API offline" });
      });
  }, []);

  const handleLogout = useCallback((message = "") => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken("");
    setUser(null);
    setSessionMessage(message);
  }, []);

  function handleAuthSuccess(nextToken, nextUser) {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setSessionMessage("");
    setActiveTab(nextUser.role === "doctor" ? "doctor" : "appointments");
  }

  return (
    <div className="page">
      <header className="header">
        <div className="brand-group">
          <div className="brand">MediSlot</div>
          <span className="badge">ITUE301 Set B</span>
        </div>

        <div className="header-actions">
          <div className="status-pill-mini">
            <span className={`dot ${health.state === "ok" ? "ok" : health.state === "err" ? "err" : ""}`} />
            <span>{health.detail}</span>
          </div>

          {user && (
            <>
              <span className="muted">
                {user.name} ({user.role})
              </span>
              <button type="button" className="btn secondary" onClick={() => handleLogout("")}>
                Logout
              </button>
            </>
          )}
        </div>
      </header>

      <main className="main">
        {!token || !user ? (
          <AuthForm onAuthSuccess={handleAuthSuccess} sessionMessage={sessionMessage} />
        ) : (
          <>
            <nav className="nav-tabs">
              {user.role === "patient" && (
                <>
                  <button
                    type="button"
                    className={`tab ${activeTab === "appointments" ? "active" : ""}`}
                    onClick={() => setActiveTab("appointments")}
                  >
                    My Appointments
                  </button>
                  <button
                    type="button"
                    className={`tab ${activeTab === "book" ? "active" : ""}`}
                    onClick={() => setActiveTab("book")}
                  >
                    Book Appointment
                  </button>
                </>
              )}

              {user.role === "doctor" && (
                <button
                  type="button"
                  className={`tab ${activeTab === "doctor" ? "active" : ""}`}
                  onClick={() => setActiveTab("doctor")}
                >
                  Doctor Panel
                </button>
              )}
            </nav>

            {activeTab === "appointments" && user.role === "patient" && (
              <MyAppointments
                token={token}
                onUnauthorized={handleLogout}
                refreshTrigger={refreshTrigger}
              />
            )}

            {activeTab === "book" && user.role === "patient" && (
              <BookAppointment
                token={token}
                onUnauthorized={handleLogout}
                onBooked={() => setRefreshTrigger((n) => n + 1)}
              />
            )}

            {activeTab === "doctor" && user.role === "doctor" && (
              <Suspense fallback={<div className="alert info">Loading Doctor Panel...</div>}>
                <DoctorPanel token={token} user={user} onUnauthorized={handleLogout} />
              </Suspense>
            )}
          </>
        )}
      </main>
    </div>
  );
}
