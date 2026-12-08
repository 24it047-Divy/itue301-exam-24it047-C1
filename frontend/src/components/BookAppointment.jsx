import { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";

export default function BookAppointment({ token, onUnauthorized, onBooked }) {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState("");
  const [consultationType, setConsultationType] = useState("in-person");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdAppointment, setCreatedAppointment] = useState(null);

  useEffect(() => {
    apiRequest("/api/v1/doctors")
      .then((data) => {
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
          setTimeSlot(firstAvailable.availableSlots?.[0] || "");
        }
      })
      .catch((err) => {
        setError(err.message);
      });
  }, []);

  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const estimatedFee = selectedDoctor
    ? consultationType === "video"
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  function handleDoctorChange(nextDoctorId) {
    setDoctorId(nextDoctorId);
    const doc = doctors.find((d) => d._id === nextDoctorId);
    setTimeSlot(doc?.availableSlots?.[0] || "");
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
      if (onBooked) onBooked();
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized("Session expired or unauthorized. Please log in again.");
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
            Select a doctor, UTC date, slot, and visit type. Fee is calculated on the server.
          </p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {createdAppointment && (
        <div className="alert success">
          Appointment booked! <strong>Appointment No: {createdAppointment.appointmentNo}</strong>{" "}
          (Fee: ₹{createdAppointment.fee}, Status: {createdAppointment.status})
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field">
          <span>Doctor</span>
          <select value={doctorId} onChange={(e) => handleDoctorChange(e.target.value)} required>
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
          <span>Time Slot</span>
          <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
            {(selectedDoctor?.availableSlots || []).map((slot) => (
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
            <option value="in-person">In-Person (100% — ₹{selectedDoctor?.consultationFee || 0})</option>
            <option value="video">
              Video (80% — ₹{selectedDoctor ? Math.round(selectedDoctor.consultationFee * 0.8) : 0})
            </option>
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

        <div className="actions-row full-width">
          <button type="submit" className="btn primary" disabled={submitting || !doctorId}>
            {submitting ? "Booking..." : `Confirm Booking (₹${estimatedFee})`}
          </button>
        </div>
      </form>
    </section>
  );
}
