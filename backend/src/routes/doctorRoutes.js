import { Router } from "express";
import { doctors } from "../data/store.js";
import { authGuard } from "../middleware/authGuard.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.get("/", (req, res) => {
  const { specialty, available } = req.query;
  let result = doctors;

  if (typeof specialty === "string" && specialty.trim()) {
    const querySpecialty = specialty.trim().toLowerCase();
    result = result.filter((d) => d.specialty.toLowerCase() === querySpecialty);
  }

  if (available === "true" || available === "false") {
    const wantAvailable = available === "true";
    result = result.filter((d) => d.isAvailable === wantAvailable);
  }

  return res.status(200).json({ doctors: result });
});

router.patch("/:id", authGuard, authorize("doctor", "admin"), (req, res) => {
  const doctor = doctors.find((d) => d.id === req.params.id);
  if (!doctor) {
    return res.status(404).json({ error: "Doctor not found" });
  }

  if (req.user.role === "doctor" && req.user.doctorId !== doctor.id) {
    return res.status(403).json({ error: "Forbidden: you can only update your own profile" });
  }

  const { name, specialty, availableSlots, consultationFee, isAvailable } = req.body || {};
  const updates = {};

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ error: "name must be a non-empty string" });
    }
    updates.name = name.trim();
  }

  if (specialty !== undefined) {
    if (typeof specialty !== "string" || !specialty.trim()) {
      return res.status(400).json({ error: "specialty must be a non-empty string" });
    }
    updates.specialty = specialty.trim();
  }

  if (availableSlots !== undefined) {
    if (
      !Array.isArray(availableSlots) ||
      availableSlots.some((slot) => typeof slot !== "string" || !slot.trim())
    ) {
      return res.status(400).json({ error: "availableSlots must be an array of strings" });
    }
    updates.availableSlots = availableSlots.map((slot) => slot.trim());
  }

  if (consultationFee !== undefined) {
    if (typeof consultationFee !== "number" || Number.isNaN(consultationFee) || consultationFee < 0) {
      return res.status(400).json({ error: "consultationFee must be a non-negative number" });
    }
    updates.consultationFee = consultationFee;
  }

  if (isAvailable !== undefined) {
    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({ error: "isAvailable must be a boolean" });
    }
    updates.isAvailable = isAvailable;
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No valid fields provided for update" });
  }

  Object.assign(doctor, updates);
  return res.status(200).json({ doctor });
});

export default router;
