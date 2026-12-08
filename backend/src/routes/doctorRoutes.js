import { Router } from "express";
import Doctor from "../models/Doctor.js";
import { doctorsCache } from "../config/cache.js";
import { authGuard } from "../middleware/authGuard.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { specialty, available } = req.query;
    const normalizedSpecialty =
      typeof specialty === "string" && specialty.trim() ? specialty.trim().toLowerCase() : "all";
    const normalizedAvailable =
      available === "true" || available === "false" ? available : "all";
    const cacheKey = `doctors:${normalizedSpecialty}:${normalizedAvailable}`;

    const cached = doctorsCache.get(cacheKey);
    if (cached !== undefined) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({ doctors: cached });
    }

    const filter = {};
    if (normalizedSpecialty !== "all") {
      filter.specialty = new RegExp(`^${normalizedSpecialty}$`, "i");
    }
    if (normalizedAvailable !== "all") {
      filter.isAvailable = normalizedAvailable === "true";
    }

    const doctors = await Doctor.find(filter).sort({ name: 1 }).lean();
    doctorsCache.set(cacheKey, doctors);
    res.set("X-Cache", "MISS");
    return res.status(200).json({ doctors });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id", authGuard, authorize("doctor", "admin"), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ error: "Doctor not found" });
    }

    if (req.user.role === "doctor" && req.user.doctorId !== String(doctor._id)) {
      return res.status(403).json({ error: "Forbidden: you can only update your own profile" });
    }

    const allowedFields = [
      "name",
      "phone",
      "specialty",
      "experienceYears",
      "availableSlots",
      "consultationFee",
      "isAvailable",
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body && req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid fields provided for update" });
    }

    Object.assign(doctor, updates);
    await doctor.save();

    // Invalidate doctor list cache whenever doctor profile/availability changes.
    doctorsCache.flushAll();

    return res.status(200).json({ doctor });
  } catch (err) {
    return next(err);
  }
});

export default router;
