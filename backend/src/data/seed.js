import bcrypt from "bcryptjs";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";

const ALLOWED_TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "14:00",
  "15:00",
  "16:00",
];

const SEED_DOCTORS = [
  {
    name: "Dr. Aarav Sharma",
    email: "dr.sharma@medislot.com",
    phone: "+919876543210",
    specialty: "Cardiology",
    experienceYears: 12,
    consultationFee: 500,
    availableSlots: ALLOWED_TIME_SLOTS,
    isAvailable: true,
  },
  {
    name: "Dr. Priya Patel",
    email: "dr.patel@medislot.com",
    phone: "+919876543211",
    specialty: "Dermatology",
    experienceYears: 8,
    consultationFee: 400,
    availableSlots: ALLOWED_TIME_SLOTS,
    isAvailable: true,
  },
  {
    name: "Dr. Rohan Mehta",
    email: "dr.mehta@medislot.com",
    phone: "+919876543212",
    specialty: "Pediatrics",
    experienceYears: 10,
    consultationFee: 450,
    availableSlots: ALLOWED_TIME_SLOTS,
    isAvailable: false,
  },
];

/**
 * Repeat-safe seeding for 3 doctors (including 1 unavailable) and default doctor/admin user accounts.
 */
export async function seedDatabase() {
  const doctorPasswordHash = await bcrypt.hash("Doctor@123", 10);
  const adminPasswordHash = await bcrypt.hash("Admin@123", 10);

  const seededDoctors = [];

  for (const docData of SEED_DOCTORS) {
    const doctor = await Doctor.findOneAndUpdate(
      { email: docData.email },
      { $setOnInsert: docData },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    if (doctor.availableSlots.length < ALLOWED_TIME_SLOTS.length) {
      doctor.availableSlots = ALLOWED_TIME_SLOTS;
      await doctor.save();
    }
    seededDoctors.push(doctor);

    await User.findOneAndUpdate(
      { email: docData.email },
      {
        $setOnInsert: {
          name: docData.name,
          email: docData.email,
          phone: docData.phone,
          passwordHash: doctorPasswordHash,
          role: "doctor",
          doctorId: doctor._id,
        },
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }

  await User.findOneAndUpdate(
    { email: "admin@medislot.com" },
    {
      $setOnInsert: {
        name: "MediSlot Admin",
        email: "admin@medislot.com",
        phone: "+919876543200",
        passwordHash: adminPasswordHash,
        role: "admin",
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  return seededDoctors;
}
