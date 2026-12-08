/**
 * Validates the request body for creating an appointment.
 */
export function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, reason } = req.body || {};

  if (!doctorId || typeof doctorId !== "string" || !doctorId.trim()) {
    return res.status(400).json({ error: "doctorId is required" });
  }

  if (!date || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: "date is required in YYYY-MM-DD format" });
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: "date is invalid" });
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (parsedDate < today) {
    return res.status(400).json({ error: "Appointment date cannot be in the past" });
  }

  if (!timeSlot || typeof timeSlot !== "string" || !timeSlot.trim()) {
    return res.status(400).json({ error: "timeSlot is required" });
  }

  if (reason !== undefined && typeof reason !== "string") {
    return res.status(400).json({ error: "reason must be a string" });
  }

  req.body.doctorId = doctorId.trim();
  req.body.timeSlot = timeSlot.trim();
  if (typeof reason === "string") {
    req.body.reason = reason.trim();
  }

  return next();
}
