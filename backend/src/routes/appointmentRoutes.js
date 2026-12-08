import { Router } from "express";
import crypto from "node:crypto";
import { appointments, doctors } from "../data/store.js";
import { authGuard } from "../middleware/authGuard.js";
import { authorize } from "../middleware/authorize.js";
import { validateAppointment } from "../middleware/validateAppointment.js";

const router = Router();
const VALID_STATUS_UPDATES = ["confirmed", "completed", "cancelled"];

router.post("/", authGuard, authorize("patient"), validateAppointment, (req, res) => {
  const { doctorId, date, timeSlot, reason } = req.body;

  const doctor = doctors.find((d) => d.id === doctorId);
  if (!doctor) {
    return res.status(404).json({ error: "Doctor not found" });
  }

  if (!doctor.isAvailable) {
    return res.status(400).json({ error: "Doctor is currently unavailable for appointments" });
  }

  if (!doctor.availableSlots.includes(timeSlot)) {
    return res.status(400).json({
      error: `Requested timeSlot '${timeSlot}' is not in doctor's available slots`,
    });
  }

  const conflict = appointments.find(
    (apt) =>
      apt.doctorId === doctorId &&
      apt.date === date &&
      apt.timeSlot === timeSlot &&
      apt.status !== "cancelled"
  );

  if (conflict) {
    return res.status(409).json({
      error: "This time slot is already booked for the selected doctor and date",
    });
  }

  const now = new Date().toISOString();
  const appointment = {
    id: `apt-${crypto.randomUUID()}`,
    patientId: req.user.id,
    patientName: req.user.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    date,
    timeSlot,
    reason: reason || "",
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };

  appointments.push(appointment);
  return res.status(201).json({ appointment });
});

router.get("/my", authGuard, authorize("patient", "doctor", "admin"), (req, res) => {
  let result;

  if (req.user.role === "patient") {
    result = appointments.filter((apt) => apt.patientId === req.user.id);
  } else if (req.user.role === "doctor") {
    result = appointments.filter((apt) => apt.doctorId === req.user.doctorId);
  } else {
    result = appointments;
  }

  return res.status(200).json({ appointments: result });
});

router.patch("/:id/cancel", authGuard, authorize("patient", "admin"), (req, res) => {
  const appointment = appointments.find((apt) => apt.id === req.params.id);
  if (!appointment) {
    return res.status(404).json({ error: "Appointment not found" });
  }

  if (req.user.role === "patient" && appointment.patientId !== req.user.id) {
    return res.status(403).json({
      error: "Forbidden: you can only cancel your own appointments",
    });
  }

  if (appointment.status === "cancelled" || appointment.status === "completed") {
    return res.status(400).json({
      error: `Cannot cancel an appointment that is already ${appointment.status}`,
    });
  }

  appointment.status = "cancelled";
  appointment.updatedAt = new Date().toISOString();

  return res.status(200).json({ appointment });
});

router.patch("/:id/status", authGuard, authorize("doctor", "admin"), (req, res) => {
  const { status } = req.body || {};

  if (!status || !VALID_STATUS_UPDATES.includes(status)) {
    return res.status(400).json({
      error: `status must be one of: ${VALID_STATUS_UPDATES.join(", ")}`,
    });
  }

  const appointment = appointments.find((apt) => apt.id === req.params.id);
  if (!appointment) {
    return res.status(404).json({ error: "Appointment not found" });
  }

  if (req.user.role === "doctor" && appointment.doctorId !== req.user.doctorId) {
    return res.status(403).json({
      error: "Forbidden: you can only update status for your own appointments",
    });
  }

  appointment.status = status;
  appointment.updatedAt = new Date().toISOString();

  return res.status(200).json({ appointment });
});

export default router;
