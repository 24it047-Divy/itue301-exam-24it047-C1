import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import app from "../src/app.js";

let server;
let baseUrl;
let patientToken;
let doctorToken;
let createdAppointmentId;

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
  return { status: res.status, data };
}

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe("MediSlot Task 3 APIs", () => {
  it("GET /api/health returns 200", async () => {
    const { status, data } = await request("/api/health");
    assert.equal(status, 200);
    assert.equal(data.status, "ok");
  });

  it("POST /api/auth/register always creates a patient and never returns passwordHash", async () => {
    const { status, data } = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Divy Patel",
        email: "divy.patient@example.com",
        password: "Password123",
        role: "admin",
      }),
    });
    assert.equal(status, 201);
    assert.ok(data.token);
    assert.equal(data.user.role, "patient");
    assert.equal(data.user.passwordHash, undefined);

    const decoded = jwt.decode(data.token);
    assert.equal(decoded.exp - decoded.iat, 3600);
    patientToken = data.token;
  });

  it("POST /api/auth/register returns 409 for duplicate email and 400 for invalid input", async () => {
    const dup = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Divy Duplicate",
        email: "divy.patient@example.com",
        password: "Password123",
      }),
    });
    assert.equal(dup.status, 409);

    const bad = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name: "Test", email: "bad", password: "123" }),
    });
    assert.equal(bad.status, 400);
  });

  it("POST /api/auth/login returns 200 for valid credentials and 401 for invalid credentials", async () => {
    const bad = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "dr.sharma@medislot.com",
        password: "WrongPassword",
      }),
    });
    assert.equal(bad.status, 401);

    const ok = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "dr.sharma@medislot.com",
        password: "Doctor@123",
      }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.user.role, "doctor");
    assert.equal(ok.data.user.passwordHash, undefined);
    doctorToken = ok.data.token;
  });

  it("GET /api/doctors returns 200 with doctors list", async () => {
    const { status, data } = await request("/api/doctors");
    assert.equal(status, 200);
    assert.ok(Array.isArray(data.doctors));
    assert.ok(data.doctors.length >= 3);
  });

  it("PATCH /api/doctors/:id enforces authGuard (401), authorize (403), ownership (403), 404, and 200", async () => {
    const unauth = await request("/api/doctors/doc-1", {
      method: "PATCH",
      body: JSON.stringify({ consultationFee: 600 }),
    });
    assert.equal(unauth.status, 401);

    const forbiddenRole = await request("/api/doctors/doc-1", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({ consultationFee: 600 }),
    });
    assert.equal(forbiddenRole.status, 403);

    const forbiddenOtherDoc = await request("/api/doctors/doc-2", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ consultationFee: 600 }),
    });
    assert.equal(forbiddenOtherDoc.status, 403);

    const missing = await request("/api/doctors/doc-999", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ consultationFee: 600 }),
    });
    assert.equal(missing.status, 404);

    const ok = await request("/api/doctors/doc-1", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ consultationFee: 550 }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.doctor.consultationFee, 550);
  });

  it("POST /api/appointments creates appointment (201) and prevents double-booking (409)", async () => {
    const badDate = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: "doc-1",
        date: "2020-01-01",
        timeSlot: "09:00",
      }),
    });
    assert.equal(badDate.status, 400);

    const ok = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: "doc-1",
        date: futureDate,
        timeSlot: "09:00",
        reason: "Routine checkup",
      }),
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.data.appointment.status, "pending");
    createdAppointmentId = ok.data.appointment.id;

    const conflict = await request("/api/appointments", {
      method: "POST",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({
        doctorId: "doc-1",
        date: futureDate,
        timeSlot: "09:00",
      }),
    });
    assert.equal(conflict.status, 409);
  });

  it("GET /api/appointments/my returns appointments for patient and doctor", async () => {
    const patientRes = await request("/api/appointments/my", {
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(patientRes.status, 200);
    assert.equal(patientRes.data.appointments.length, 1);

    const doctorRes = await request("/api/appointments/my", {
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(doctorRes.status, 200);
    assert.equal(doctorRes.data.appointments.length, 1);
  });

  it("PATCH /api/appointments/:id/status updates status by doctor (200) and rejects patient (403)", async () => {
    const forbidden = await request(`/api/appointments/${createdAppointmentId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patientToken}` },
      body: JSON.stringify({ status: "confirmed" }),
    });
    assert.equal(forbidden.status, 403);

    const ok = await request(`/api/appointments/${createdAppointmentId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
      body: JSON.stringify({ status: "confirmed" }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.appointment.status, "confirmed");
  });

  it("PATCH /api/appointments/:id/cancel cancels appointment by patient (200)", async () => {
    const ok = await request(`/api/appointments/${createdAppointmentId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patientToken}` },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.appointment.status, "cancelled");
  });

  it("Unknown routes return 404 and malformed JSON returns 400", async () => {
    const notFound = await request("/api/unknown-endpoint");
    assert.equal(notFound.status, 404);

    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    assert.equal(res.status, 400);
  });
});
