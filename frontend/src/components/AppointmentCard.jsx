function formatAppointmentDate(rawDate) {
  if (!rawDate) return "N/A";
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function AppointmentCard({ appointment, onCancel, cancellingId }) {
  const doctor = appointment.doctor || {};
  const formattedDate = formatAppointmentDate(appointment.date);
  const isBooked = appointment.status === "booked";
  const isVideo = appointment.consultationType === "video";
  const isCancelling = cancellingId === appointment._id;

  return (
    <article className="apt-card">
      <div className="apt-card-header">
        <div>
          <div className="apt-badges-top">
            <span className="apt-no">{appointment.appointmentNo}</span>
            {isVideo && <span className="video-tag">VIDEO</span>}
          </div>
          <h3>{doctor.name || "Doctor"}</h3>
          <p className="muted">{doctor.specialty || "General"}</p>
        </div>
        <span className={`status-pill status-${appointment.status}`}>{appointment.status}</span>
      </div>

      <dl className="apt-meta">
        <div>
          <dt>Date (UTC)</dt>
          <dd>{formattedDate}</dd>
        </div>
        <div>
          <dt>Time Slot</dt>
          <dd>{appointment.timeSlot}</dd>
        </div>
        <div>
          <dt>Visit Type</dt>
          <dd className="capitalize">{appointment.consultationType}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>₹{appointment.fee}</dd>
        </div>
      </dl>

      {appointment.reason && <p className="apt-reason">Reason: {appointment.reason}</p>}

      {isBooked && onCancel && (
        <div className="apt-actions">
          <button
            type="button"
            className="btn danger"
            disabled={isCancelling}
            onClick={() => onCancel(appointment._id)}
          >
            {isCancelling ? "Cancelling..." : "Cancel Appointment"}
          </button>
        </div>
      )}
    </article>
  );
}
