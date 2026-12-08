import mongoose from "mongoose";

const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SPECIALTIES = [
  "Cardiology",
  "Dermatology",
  "Pediatrics",
  "Orthopedics",
  "General Medicine",
  "Neurology",
];

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Doctor name is required"],
      trim: true,
      minlength: [2, "Doctor name must be at least 2 characters"],
      maxlength: [100, "Doctor name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Doctor email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, "Please provide a valid email address"],
    },
    phone: {
      type: String,
      required: [true, "Doctor phone is required"],
      trim: true,
      match: [PHONE_REGEX, "Phone number must be 10 to 15 digits (optional leading +)"],
    },
    specialty: {
      type: String,
      required: [true, "Specialty is required"],
      enum: {
        values: SPECIALTIES,
        message: `Specialty must be one of: ${SPECIALTIES.join(", ")}`,
      },
    },
    experienceYears: {
      type: Number,
      required: [true, "Experience years is required"],
      min: [0, "Experience years cannot be negative"],
      max: [60, "Experience years cannot exceed 60"],
    },
    consultationFee: {
      type: Number,
      required: [true, "Consultation fee is required"],
      min: [100, "Consultation fee must be at least 100"],
      max: [10000, "Consultation fee cannot exceed 10000"],
    },
    availableSlots: {
      type: [String],
      required: [true, "Available slots are required"],
      validate: {
        validator: (slots) =>
          Array.isArray(slots) && slots.length > 0 && slots.every((s) => typeof s === "string" && s.trim().length > 0),
        message: "availableSlots must contain at least one non-empty time slot",
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Doctor = mongoose.model("Doctor", doctorSchema);
export default Doctor;
