import mongoose from "mongoose";

/**
 * Validates the request body for creating an appointment.
 */
export function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, consultationType, reason } = req.body || {};

  if (!doctorId || typeof doctorId !== "string" || !mongoose.isValidObjectId(doctorId.trim())) {
    return res.status(400).json({ error: "A valid doctorId is required" });
  }

  if (!date || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: "date is required in YYYY-MM-DD format" });
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: "date is invalid" });
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (parsedDate < todayUtc) {
    return res.status(400).json({ error: "Appointment date cannot be in the past" });
  }

  if (!timeSlot || typeof timeSlot !== "string" || !timeSlot.trim()) {
    return res.status(400).json({ error: "timeSlot is required" });
  }

  if (consultationType !== undefined && !["in-person", "video"].includes(consultationType)) {
    return res.status(400).json({ error: "consultationType must be in-person or video" });
  }

  if (reason !== undefined && typeof reason !== "string") {
    return res.status(400).json({ error: "reason must be a string" });
  }

  req.body.doctorId = doctorId.trim();
  req.body.timeSlot = timeSlot.trim();
  req.body.consultationType = consultationType || "in-person";
  if (typeof reason === "string") {
    req.body.reason = reason.trim();
  }

  return next();
}
