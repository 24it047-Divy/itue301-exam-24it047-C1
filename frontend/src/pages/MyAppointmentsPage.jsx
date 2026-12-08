import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import AppointmentCard from "../components/AppointmentCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [visitTypeFilter, setVisitTypeFilter] = useState("all");
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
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
  }, [token, logout, navigate]);

  async function handleCancel(appointmentId) {
    setError("");
    setCancellingId(appointmentId);

    try {
      const data = await apiRequest(`/api/v1/appointments/${appointmentId}/cancel`, {
        method: "PATCH",
        token,
      });

      // Update local state in place without refetching.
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
      setCancellingId(null);
    }
  }

  const filteredAppointments = appointments.filter((apt) => {
    const matchesStatus = statusFilter === "all" || apt.status === statusFilter;
    const matchesVisitType =
      visitTypeFilter === "all" || apt.consultationType === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>My Appointments</h2>
          <p className="muted">Filter by status and visit type or cancel booked slots.</p>
        </div>

        <div className="filters-row">
          <label className="filter-field">
            <span>Status</span>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="booked">Booked</option>
              <option value="checked-in">Checked-In</option>
              <option value="in-consultation">In Consultation</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>

          <label className="filter-field">
            <span>Visit Type</span>
            <select value={visitTypeFilter} onChange={(e) => setVisitTypeFilter(e.target.value)}>
              <option value="all">All Visit Types</option>
              <option value="in-person">In-Person</option>
              <option value="video">Video (80% fee)</option>
            </select>
          </label>
        </div>
      </div>

      {loading && <div className="alert info">Loading appointments...</div>}
      {error && <div className="alert error">{error}</div>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="empty-state">No appointments match the selected filters.</div>
      )}

      {!loading && filteredAppointments.length > 0 && (
        <div className="cards-grid">
          {filteredAppointments.map((apt) => (
            <AppointmentCard
              key={apt._id}
              appointment={apt}
              onCancel={handleCancel}
              cancellingId={cancellingId}
            />
          ))}
        </div>
      )}
    </section>
  );
}
