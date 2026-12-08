import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

const NEXT_STATUS = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed",
};

export default function DoctorPanel() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    if (user?.role !== "doctor") {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");

    apiRequest("/api/v1/appointments/my", {
      token,
      signal: controller.signal,
    })
      .then((data) => {
        setAppointments(data.appointments || []);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        if (err.status === 401) {
          logout("Session expired or unauthorized. Please log in again.");
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [token, user?.role, logout, navigate]);

  if (user?.role !== "doctor") {
    return (
      <section className="panel">
        <div className="alert error">
          Access Denied: Only accounts with the doctor role can view DoctorPanel.
        </div>
      </section>
    );
  }

  async function handleAdvanceStatus(appointmentId, nextStatus) {
    setError("");
    setUpdatingId(appointmentId);

    try {
      const data = await apiRequest(`/api/v1/appointments/${appointmentId}/status`, {
        method: "PATCH",
        token,
        body: { status: nextStatus },
      });

      setAppointments((prev) =>
        prev.map((apt) =>
          apt._id === appointmentId ? { ...apt, status: data.appointment.status } : apt
        )
      );
    } catch (err) {
      if (err.status === 401) {
        logout("Session expired or unauthorized. Please log in again.");
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Doctor Panel</h2>
          <p className="muted">
            Advance patient appointments forward: booked → checked-in → in-consultation → completed.
          </p>
        </div>
      </div>

      {loading && <div className="alert info">Loading doctor queue...</div>}
      {error && <div className="alert error">{error}</div>}

      {!loading && appointments.length === 0 && (
        <div className="empty-state">No appointments assigned to you yet.</div>
      )}

      {!loading && appointments.length > 0 && (
        <div className="cards-grid">
          {appointments.map((apt) => {
            const nextStatus = NEXT_STATUS[apt.status];
            return (
              <article key={apt._id} className="apt-card">
                <div className="apt-card-header">
                  <div>
                    <div className="apt-badges-top">
                      <span className="apt-no">{apt.appointmentNo}</span>
                      {apt.consultationType === "video" && <span className="video-tag">VIDEO</span>}
                    </div>
                    <h3>{apt.patient?.name || "Patient"}</h3>
                    <p className="muted">{apt.patient?.email || ""}</p>
                  </div>
                  <span className={`status-pill status-${apt.status}`}>{apt.status}</span>
                </div>

                <dl className="apt-meta">
                  <div>
                    <dt>Date (UTC)</dt>
                    <dd>{apt.date ? new Date(apt.date).toISOString().slice(0, 10) : "N/A"}</dd>
                  </div>
                  <div>
                    <dt>Time Slot</dt>
                    <dd>{apt.timeSlot}</dd>
                  </div>
                  <div>
                    <dt>Visit Type</dt>
                    <dd className="capitalize">{apt.consultationType}</dd>
                  </div>
                  <div>
                    <dt>Fee</dt>
                    <dd>₹{apt.fee}</dd>
                  </div>
                </dl>

                {nextStatus && (
                  <div className="apt-actions">
                    <button
                      type="button"
                      className="btn primary"
                      disabled={updatingId === apt._id}
                      onClick={() => handleAdvanceStatus(apt._id, nextStatus)}
                    >
                      {updatingId === apt._id ? "Updating..." : `Move to ${nextStatus}`}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
