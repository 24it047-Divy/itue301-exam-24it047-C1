import { useEffect, useState } from "react";

export default function App() {
  const [health, setHealth] = useState({ state: "checking", detail: "Checking backend..." });

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL || "";
    fetch(`${apiBase}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setHealth({
          state: "ok",
          detail: `API ${data.status} (${data.service})`,
        });
      })
      .catch(() => {
        setHealth({
          state: "err",
          detail: "Backend not reachable (start backend on port 5000)",
        });
      });
  }, []);

  return (
    <div className="page">
      <header className="header">
        <div className="brand">MediSlot</div>
        <span className="badge">ITUE301 Set B</span>
      </header>

      <main className="main">
        <section className="hero">
          <h1>Welcome to MediSlot</h1>
          <p>
            Medical appointment and clinic slot management platform. Initial React + Vite
            frontend and Express backend setup is ready for feature development.
          </p>
          <div className="status-card">
            <span className={`dot ${health.state === "ok" ? "ok" : health.state === "err" ? "err" : ""}`} />
            <span>{health.detail}</span>
          </div>
        </section>

        <section className="grid">
          <div className="card">
            <h2>Doctor Schedules</h2>
            <p>Manage clinic availability, consultation hours, and slot durations.</p>
          </div>
          <div className="card">
            <h2>Patient Booking</h2>
            <p>Browse available slots and book appointments without double-booking.</p>
          </div>
          <div className="card">
            <h2>API Health</h2>
            <p>Express backend exposes GET /api/health for service monitoring.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
