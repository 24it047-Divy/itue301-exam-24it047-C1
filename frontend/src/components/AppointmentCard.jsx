export default function AppointmentCard({ appointment, onCancel, cancellingId }) {
  const doctor = appointment.doctor || {};
  const formattedDate = appointment.date
    ? new Date(appointment.date).toISOString().slice(0, 10)
    : "N/A";
  const isBooked = appointment.status === "booked";
  const isCancelling = cancellingId === appointment._id;

  return (
    <article className="apt-card">
      <div className="apt-card-header">
        <div>
          <span className="apt-no">{appointment.appointmentNo}</span>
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
          <dd>{appointment.consultationType}</dd>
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
