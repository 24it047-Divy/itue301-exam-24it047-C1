import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const { isAuthenticated, role, login, sessionMessage } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate to={role === "doctor" ? "/doctor" : "/appointments"} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, ...(phone.trim() ? { phone: phone.trim() } : {}) };

      const data = await apiRequest(endpoint, { method: "POST", body: payload });
      login(data.token, data.user);
      navigate(data.user.role === "doctor" ? "/doctor" : "/appointments", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDoctorDemo() {
    setMode("login");
    setEmail("dr.sharma@medislot.com");
    setPassword("Doctor@123");
    setError("");
  }

  return (
    <section className="panel auth-panel">
      <div className="panel-header">
        <div>
          <h2>{mode === "login" ? "Sign In to MediSlot" : "Patient Registration"}</h2>
          <p className="muted">Book clinic or video consultations with verified doctors.</p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab ${mode === "login" ? "active" : ""}`}
          onClick={() => {
            setMode("login");
            setError("");
          }}
        >
          Login
        </button>
        <button
          type="button"
          className={`tab ${mode === "register" ? "active" : ""}`}
          onClick={() => {
            setMode("register");
            setError("");
          }}
        >
          Register (Patient)
        </button>
      </div>

      {sessionMessage && <div className="alert error">{sessionMessage}</div>}
      {error && <div className="alert error">{error}</div>}

      <form onSubmit={handleSubmit} className="form-stack">
        {mode === "register" && (
          <>
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Divy Patel"
              />
            </label>
            <label className="field">
              <span>Phone (optional, 10–15 digits)</span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
              />
            </label>
          </>
        )}

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
          />
        </label>

        <div className="actions-row full-width">
          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Patient Account"}
          </button>
          <button type="button" className="btn secondary" onClick={fillDoctorDemo}>
            Use Seeded Doctor
          </button>
        </div>
      </form>
    </section>
  );
}
