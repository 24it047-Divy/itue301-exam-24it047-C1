import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { JWT_EXPIRES_IN, JWT_SECRET } from "../config/jwt.js";
import User from "../models/User.js";

const router = Router();

function signUserToken(user) {
  const payload = {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    ...(user.doctorId ? { doctorId: String(user.doctorId) } : {}),
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};

    if (!password || typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ error: "password must be at least 6 characters" });
    }

    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (normalizedEmail) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(409).json({ error: "An account with this email already exists" });
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Registration must always create patient accounts regardless of request body.
    const newUser = await User.create({
      name,
      email: normalizedEmail,
      ...(phone !== undefined ? { phone } : {}),
      passwordHash,
      role: "patient",
    });

    const token = signUserToken(newUser);

    return res.status(201).json({
      token,
      user: newUser.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || typeof email !== "string" || !password || typeof password !== "string") {
      return res.status(400).json({ error: "email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = signUserToken(user);

    return res.status(200).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
