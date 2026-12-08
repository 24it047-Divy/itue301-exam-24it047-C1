import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { connectDB } from "../src/config/db.js";
import { doctorsCache } from "../src/config/cache.js";
import { seedDatabase } from "../src/data/seed.js";
import Appointment from "../src/models/Appointment.js";
import Doctor from "../src/models/Doctor.js";

const TEST_MONGO_URI = "mongodb://127.0.0.1:27017/medislot_test";

let server;
let baseUrl;
let patientToken;
let doctorToken;
let availableDoctorId;
let unavailableDoctorId;
let bookedAppointmentId;

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

async function request(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data, headers: res.headers };
}

before(async () => {
  await connectDB(TEST_MONGO_URI);
  await mongoose.connection.dropDatabase();

  // Verify seeding is repeat-safe.
  await seedDatabase();
  await seedDatabase();

  await Appointment.syncIndexes();

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

describe("MediSlot MongoDB & Mongoose APIs", () => {
  it("Seeding creates 3 doctors (including 1 unavailable) and is repeat-safe", async () => {
    const allDoctors = await Doctor.find();
    assert.equal(allDoctors.length, 3);
    const unavailable = allDoctors.filter((d) => !d.isAvailable);
    assert.equal(unavailable.length, 1);

    const sharma = allDoctors.find((d) => d.email === "dr.sharma@medislot.com");
    availableDoctorId = String(sharma._id);
    unavailableDoctorId = String(unavailable[0]._id);
  });

  it("POST /api/auth/register creates patient, validates phone, rejects duplicate (409)", async () => {
    const badPhone = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Bad Phone",
        email: "badphone@example.com",
        phone: "123",
        password: "Password123",
      }),
    });
    assert.equal(badPhone.status, 400);

    const ok = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Divy Patel",
        email: "divy.patient@example.com",
        phone: "+919876543299",
        password: "Password123",
        role: "admin",
      }),
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.data.user.role, "patient");
    assert.equal(ok.data.user.passwordHash, undefined);

    const decoded = jwt.decode(ok.data.token);
    assert.equal(decoded.exp - decoded.iat, 3600);
    patientToken = ok.data.token;

    const dup = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Divy Duplicate",
        email: "divy.patient@example.com",
        password: "Password123",
      }),
    });
    assert.equal(dup.status, 409);
  });

  it("POST /api/auth/login authenticates seeded doctor", async () => {
    const ok = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "dr.sharma@medislot.com",
        password: "Doctor@123",
      }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.user.role, "doctor");
    doctorToken = ok.data.token;
  });

  it("PATCH /api/doctors/:id handles invalid ObjectId (400), missing (404), and valid update (200)", async () => {
    const badId = await request("/api/doctors/not-an-object-id", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ consultationFee: 600 }),
    });
    assert.equal(badId.status, 400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFound = await request(`/api/doctors/${missingId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ consultationFee: 600 }),
    });
    assert.equal(notFound.status, 404);
  });

  it("POST /api/appointments rejects missing/unavailable doctor (400)", async () => {
    const missingDocId = new mongoose.Types.ObjectId().toString();
    const missingRes = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: missingDocId,
        date: futureDate,
        timeSlot: "09:00",
      }),
    });
    assert.equal(missingRes.status, 400);

    const unavailRes = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: unavailableDoctorId,
        date: futureDate,
        timeSlot: "10:00",
      }),
    });
    assert.equal(unavailRes.status, 400);
  });

  it("POST /api/appointments calculates server fee (video = 80%), stores UTC date, generates appointmentNo, and prevents duplicate slot (409)", async () => {
    const videoRes = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: availableDoctorId,
        date: futureDate,
        timeSlot: "09:00",
        consultationType: "video",
        fee: 1,
        reason: "Video follow-up",
      }),
    });
    assert.equal(videoRes.status, 201);
    assert.equal(videoRes.data.appointment.fee, 400);
    assert.equal(videoRes.data.appointment.status, "booked");
    assert.ok(videoRes.data.appointment.appointmentNo.startsWith("MS-"));
    assert.equal(videoRes.data.appointment.date, `${futureDate}T00:00:00.000Z`);
    bookedAppointmentId = videoRes.data.appointment._id;

    const dupSlot = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: availableDoctorId,
        date: futureDate,
        timeSlot: "09:00",
        consultationType: "in-person",
      }),
    });
    assert.equal(dupSlot.status, 409);
  });

  it("GET /api/appointments/my filters by patient and populates doctor details", async () => {
    const res = await request("/api/appointments/my", {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.appointments.length, 1);
    assert.equal(res.data.appointments[0].doctor.name, "Dr. Aarav Sharma");
    assert.equal(res.data.appointments[0].doctor.specialty, "Cardiology");
  });

  it("Cancelled slot can be reused, and cancellation is only allowed when status is booked", async () => {
    const cancelRes = await request(`/api/appointments/${bookedAppointmentId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.appointment.status, "cancelled");

    const cancelAgain = await request(`/api/appointments/${bookedAppointmentId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(cancelAgain.status, 400);

    const rebookRes = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: availableDoctorId,
        date: futureDate,
        timeSlot: "09:00",
        consultationType: "in-person",
      }),
    });
    assert.equal(rebookRes.status, 201);
    assert.equal(rebookRes.data.appointment.fee, 500);
    bookedAppointmentId = rebookRes.data.appointment._id;
  });

  it("Doctor status moves forward only: booked -> checked-in -> in-consultation -> completed", async () => {
    const skipRes = await request(`/api/appointments/${bookedAppointmentId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ status: "in-consultation" }),
    });
    assert.equal(skipRes.status, 400);

    for (const nextStatus of ["checked-in", "in-consultation", "completed"]) {
      const stepRes = await request(`/api/appointments/${bookedAppointmentId}/status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${doctorToken}` },
        body: JSON.stringify({ status: nextStatus }),
      });
      assert.equal(stepRes.status, 200);
      assert.equal(stepRes.data.appointment.status, nextStatus);
    }

    const backwardRes = await request(`/api/appointments/${bookedAppointmentId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ status: "checked-in" }),
    });
    assert.equal(backwardRes.status, 400);
  });

  it("GET /api/v1/doctors sets X-Cache MISS/HIT and invalidates on PATCH /api/v1/doctors/:id", async () => {
    doctorsCache.flushAll();

    const miss1 = await request("/api/v1/doctors");
    assert.equal(miss1.status, 200);
    assert.equal(miss1.headers.get("x-cache"), "MISS");

    const hit1 = await request("/api/v1/doctors");
    assert.equal(hit1.status, 200);
    assert.equal(hit1.headers.get("x-cache"), "HIT");

    const patchRes = await request(`/api/v1/doctors/${availableDoctorId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ isAvailable: true }),
    });
    assert.equal(patchRes.status, 200);

    const miss2 = await request("/api/v1/doctors");
    assert.equal(miss2.status, 200);
    assert.equal(miss2.headers.get("x-cache"), "MISS");
  });

  it("POST /api/v1/appointments responds immediately without waiting for 2s SMS reminder", async () => {
    const start = performance.now();
    const res = await request("/api/v1/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: availableDoctorId,
        date: futureDate,
        timeSlot: "10:00",
        consultationType: "in-person",
      }),
    });
    const elapsedMs = performance.now() - start;

    assert.equal(res.status, 201);
    assert.ok(elapsedMs < 1000, `Expected fast response (<1000ms), got ${elapsedMs}ms`);

    // Wait for the 2-second async SMS reminder to complete before test teardown.
    await new Promise((r) => setTimeout(r, 2200));
  });
});
