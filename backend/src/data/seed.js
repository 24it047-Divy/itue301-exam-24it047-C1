import bcrypt from "bcryptjs";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";

const SEED_DOCTORS = [
  {
    name: "Dr. Aarav Sharma",
    email: "dr.sharma@medislot.com",
    phone: "+919876543210",
    specialty: "Cardiology",
    experienceYears: 12,
    consultationFee: 500,
    availableSlots: ["09:00", "09:30", "10:00", "10:30", "11:00"],
    isAvailable: true,
  },
  {
    name: "Dr. Priya Patel",
    email: "dr.patel@medislot.com",
    phone: "+919876543211",
    specialty: "Dermatology",
    experienceYears: 8,
    consultationFee: 400,
    availableSlots: ["14:00", "14:30", "15:00", "15:30", "16:00"],
    isAvailable: true,
  },
  {
    name: "Dr. Rohan Mehta",
    email: "dr.mehta@medislot.com",
    phone: "+919876543212",
    specialty: "Pediatrics",
    experienceYears: 10,
    consultationFee: 450,
    availableSlots: ["10:00", "11:00", "12:00", "16:00"],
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
