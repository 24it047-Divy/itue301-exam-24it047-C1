import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export const users = [
  {
    id: "usr-doc-1",
    name: "Dr. Aarav Sharma",
    email: "dr.sharma@medislot.com",
    passwordHash: bcrypt.hashSync("Doctor@123", SALT_ROUNDS),
    role: "doctor",
    doctorId: "doc-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "usr-doc-2",
    name: "Dr. Priya Patel",
    email: "dr.patel@medislot.com",
    passwordHash: bcrypt.hashSync("Doctor@123", SALT_ROUNDS),
    role: "doctor",
    doctorId: "doc-2",
    createdAt: new Date().toISOString(),
  },
  {
    id: "usr-admin-1",
    name: "MediSlot Admin",
    email: "admin@medislot.com",
    passwordHash: bcrypt.hashSync("Admin@123", SALT_ROUNDS),
    role: "admin",
    createdAt: new Date().toISOString(),
  },
];

export const doctors = [
  {
    id: "doc-1",
    name: "Dr. Aarav Sharma",
    specialty: "Cardiology",
    availableSlots: ["09:00", "09:30", "10:00", "10:30", "11:00"],
    consultationFee: 500,
    isAvailable: true,
  },
  {
    id: "doc-2",
    name: "Dr. Priya Patel",
    specialty: "Dermatology",
    availableSlots: ["14:00", "14:30", "15:00", "15:30", "16:00"],
    consultationFee: 400,
    isAvailable: true,
  },
  {
    id: "doc-3",
    name: "Dr. Rohan Mehta",
    specialty: "Pediatrics",
    availableSlots: ["10:00", "11:00", "12:00", "16:00"],
    consultationFee: 450,
    isAvailable: true,
  },
];

export const appointments = [];

/**
 * Strips sensitive fields (passwordHash) before sending a user object in responses.
 */
export function sanitizeUser(user) {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}
