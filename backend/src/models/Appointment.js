import mongoose from "mongoose";

export const APPOINTMENT_STATUSES = [
  "booked",
  "checked-in",
  "in-consultation",
  "completed",
  "cancelled",
];

export const DOCTOR_STATUS_FLOW = [
  "booked",
  "checked-in",
  "in-consultation",
  "completed",
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, "Appointment number is required"],
      unique: true,
      trim: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Patient reference is required"],
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "Doctor reference is required"],
    },
    date: {
      type: Date,
      required: [true, "Appointment date is required"],
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      trim: true,
    },
    consultationType: {
      type: String,
      enum: {
        values: ["in-person", "video"],
        message: "consultationType must be in-person or video",
      },
      default: "in-person",
      required: true,
    },
    fee: {
      type: Number,
      required: [true, "Fee is required"],
      min: [0, "Fee cannot be negative"],
      max: [10000, "Fee cannot exceed 10000"],
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, "Reason cannot exceed 500 characters"],
      default: "",
    },
    status: {
      type: String,
      enum: {
        values: APPOINTMENT_STATUSES,
        message: `Status must be one of: ${APPOINTMENT_STATUSES.join(", ")}`,
      },
      default: "booked",
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate active bookings for the same doctor, UTC date, and timeSlot; cancelled slots can be reused.
appointmentSchema.index(
  { doctor: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["booked", "checked-in", "in-consultation", "completed"] },
    },
  }
);

// Optimize patient appointment lookups.
appointmentSchema.index({ patient: 1, date: -1 });

const Appointment = mongoose.model("Appointment", appointmentSchema);
export default Appointment;
