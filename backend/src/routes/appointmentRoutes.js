import { Router } from "express";
import crypto from "node:crypto";
import Appointment, { DOCTOR_STATUS_FLOW } from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import appointmentEvents from "../events/appointmentEvents.js";
import { authGuard } from "../middleware/authGuard.js";
import { authorize } from "../middleware/authorize.js";
import { validateAppointment } from "../middleware/validateAppointment.js";

const router = Router();

function generateAppointmentNo(dateStr) {
  const compactDate = dateStr.replaceAll("-", "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `MS-${compactDate}-${suffix}`;
}

router.post("/", authGuard, authorize("patient"), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, consultationType, reason } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        error: "Doctor is missing or currently unavailable for appointments",
      });
    }

    if (!doctor.availableSlots.includes(timeSlot)) {
      return res.status(400).json({
        error: `Requested timeSlot '${timeSlot}' is not in doctor's available slots`,
      });
    }

    const utcDate = new Date(`${date}T00:00:00.000Z`);

    const existingActive = await Appointment.findOne({
      doctor: doctor._id,
      date: utcDate,
      timeSlot,
      status: { $ne: "cancelled" },
    });

    if (existingActive) {
      return res.status(409).json({
        error: "This time slot is already booked for the selected doctor and date",
      });
    }

    // Fee is always calculated on the server; video fee = 80% of normal consultationFee.
    const fee =
      consultationType === "video"
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(date),
      patient: req.user.id,
      doctor: doctor._id,
      date: utcDate,
      timeSlot,
      consultationType,
      fee,
      reason: reason || "",
      status: "booked",
    });

    await appointment.populate("doctor", "name email phone specialty consultationFee isAvailable");

    // Emit event asynchronously without blocking the HTTP response.
    appointmentEvents.emit("appointment-booked", appointment);

    return res.status(201).json({ appointment });
  } catch (err) {
    return next(err);
  }
});

router.get("/my", authGuard, authorize("patient", "doctor", "admin"), async (req, res, next) => {
  try {
    let query;

    if (req.user.role === "patient") {
      query = Appointment.find({ patient: req.user.id }).populate(
        "doctor",
        "name email phone specialty consultationFee isAvailable"
      );
    } else if (req.user.role === "doctor") {
      query = Appointment.find({ doctor: req.user.doctorId })
        .populate("patient", "name email phone")
        .populate("doctor", "name specialty");
    } else {
      query = Appointment.find()
        .populate("doctor", "name specialty")
        .populate("patient", "name email");
    }

    const appointments = await query.sort({ date: 1, timeSlot: 1 });
    return res.status(200).json({ appointments });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id/cancel", authGuard, authorize("patient", "admin"), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    if (req.user.role === "patient" && String(appointment.patient) !== req.user.id) {
      return res.status(403).json({
        error: "Forbidden: you can only cancel your own appointments",
      });
    }

    if (appointment.status !== "booked") {
      return res.status(400).json({
        error: `Only appointments with status 'booked' can be cancelled (current: '${appointment.status}')`,
      });
    }

    appointment.status = "cancelled";
    await appointment.save();

    return res.status(200).json({ appointment });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id/status", authGuard, authorize("doctor", "admin"), async (req, res, next) => {
  try {
    const { status } = req.body || {};

    if (!status || !DOCTOR_STATUS_FLOW.includes(status)) {
      return res.status(400).json({
        error: `status must be one of: ${DOCTOR_STATUS_FLOW.join(", ")}`,
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    if (req.user.role === "doctor" && String(appointment.doctor) !== req.user.doctorId) {
      return res.status(403).json({
        error: "Forbidden: you can only update status for your own appointments",
      });
    }

    const currentIndex = DOCTOR_STATUS_FLOW.indexOf(appointment.status);
    const nextIndex = DOCTOR_STATUS_FLOW.indexOf(status);

    if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        error: `Invalid status transition from '${appointment.status}' to '${status}'. Allowed flow: ${DOCTOR_STATUS_FLOW.join(" -> ")}`,
      });
    }

    appointment.status = status;
    await appointment.save();

    return res.status(200).json({ appointment });
  } catch (err) {
    return next(err);
  }
});

export default router;
