import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export const ALLOWED_TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "14:00",
  "15:00",
  "16:00",
];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [consultationType, setConsultationType] = useState("in-person");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdAppointment, setCreatedAppointment] = useState(null);

  useEffect(() => {
    setLoadingDoctors(true);
    apiRequest("/api/v1/doctors")
      .then((data) => {
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
          setTimeSlot(firstAvailable.availableSlots?.[0] || ALLOWED_TIME_SLOTS[0]);
        }
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoadingDoctors(false);
      });
  }, []);

  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const baseFee = selectedDoctor ? selectedDoctor.consultationFee : 0;
  const payableFee =
    consultationType === "video" ? Math.round(baseFee * 0.8) : baseFee;

  function handleDoctorChange(nextDoctorId) {
    setDoctorId(nextDoctorId);
    const doc = doctors.find((d) => d._id === nextDoctorId);
    if (doc?.availableSlots?.length) {
      setTimeSlot(doc.availableSlots[0]);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setCreatedAppointment(null);
    setSubmitting(true);

    try {
      const data = await apiRequest("/api/v1/appointments", {
        method: "POST",
        token,
        body: {
          doctorId,
          date,
          timeSlot,
          consultationType,
          reason,
        },
      });
      setCreatedAppointment(data.appointment);
      setReason("");
    } catch (err) {
      if (err.status === 401) {
        logout("Session expired or unauthorized. Please log in again.");
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Book Appointment</h2>
          <p className="muted">
            Choose your specialist, date, time slot, and visit type. Payable fee updates live.
          </p>
        </div>
      </div>

      {loadingDoctors && <div className="alert info">Loading doctors...</div>}
      {error && <div className="alert error">{error}</div>}

      {createdAppointment && (
        <div className="alert success">
          Appointment confirmed!{" "}
          <strong>Appointment No: {createdAppointment.appointmentNo}</strong> (Payable Fee: ₹
          {createdAppointment.fee}, Status: {createdAppointment.status})
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field">
          <span>Doctor</span>
          <select
            value={doctorId}
            onChange={(e) => handleDoctorChange(e.target.value)}
            required
            disabled={loadingDoctors}
          >
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.name} — {doc.specialty} (₹{doc.consultationFee})
                {!doc.isAvailable ? " [Unavailable]" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Date (UTC)</span>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Time Slot (8 Clinic Slots)</span>
          <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
            {ALLOWED_TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Visit Type</span>
          <select
            value={consultationType}
            onChange={(e) => setConsultationType(e.target.value)}
          >
            <option value="in-person">In-Person (100% — ₹{baseFee})</option>
            <option value="video">Video (80% — ₹{Math.round(baseFee * 0.8)})</option>
          </select>
        </label>

        <label className="field full-width">
          <span>Reason (optional)</span>
          <input
            type="text"
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief symptoms or consultation note"
          />
        </label>

        <div className="fee-summary full-width">
          <div>
            <span className="muted">Consultation Fee: ₹{baseFee}</span>
            <span className="muted">
              {consultationType === "video" ? " • Video Discount: 20% off" : " • Standard Clinic Visit"}
            </span>
          </div>
          <div className="fee-total">Payable Fee: ₹{payableFee}</div>
        </div>

        <div className="actions-row full-width">
          <button
            type="submit"
            className="btn primary"
            disabled={submitting || loadingDoctors || !doctorId}
          >
            {submitting ? "Booking..." : `Confirm Booking (₹${payableFee})`}
          </button>
        </div>
      </form>
    </section>
  );
}
