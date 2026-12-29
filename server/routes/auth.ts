import { Router, Request, Response } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db, UserRow } from "../db";
import {
  JWT_SECRET,
  requireAuth,
  verifyFirebaseIdToken,
  AuthenticatedRequest,
} from "../middleware/auth";

const router = Router();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export function toPublicUser(user: UserRow) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    bio: user.bio || "",
    campus: user.campus,
    hostel: user.hostel,
    studentId: user.student_id,
    rating: user.rating,
    ratingCount: user.rating_count,
    initials: user.avatar_initials,
    avatarInitials: user.avatar_initials,
    isAdmin: !!user.is_admin,
    isBlocked: !!user.is_blocked,
    createdAt: user.created_at,
  };
}

export function signToken(user: UserRow): string {
  return (jwt.sign as any)({ sub: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "S"
  );
}

// POST /api/auth/firebase — Verify Firebase ID token and issue backend session JWT
router.post("/firebase", async (req: Request, res: Response) => {
  const idToken = String(req.body?.idToken || "").trim();
  if (!idToken) {
    return res.status(400).json({ error: "Firebase ID token is required." });
  }

  try {
    const verified = await verifyFirebaseIdToken(idToken);
    const cleanEmail = verified.email.toLowerCase();

    let user = db.data.users.find(
      (u) =>
        (u.firebase_uid && u.firebase_uid === verified.uid) ||
        u.email.toLowerCase() === cleanEmail
    );

    const requestedName = String(req.body?.fullName || req.body?.name || "").trim();
    const requestedPhone = String(req.body?.phone || "").trim();
    const requestedStudentId = String(req.body?.studentId || "").trim();
    const requestedCampus = String(req.body?.campus || "").trim();
    const requestedHostel = String(req.body?.hostel || "").trim();

    const adminEmails = new Set(
      [
        "shivshankarsuriyavlogs@gmail.com",
        String(process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
      ].filter(Boolean)
    );
    const shouldBeAdmin = verified.emailVerified && adminEmails.has(cleanEmail);

    if (!user) {
      const displayName =
        requestedName || verified.name || cleanEmail.split("@")[0] || "Student";
      const randomPasswordHash = bcrypt.hashSync(
        crypto.randomBytes(24).toString("hex"),
        10
      );

      user = {
        id: db.data.nextIds.users++,
        name: displayName,
        email: cleanEmail,
        password_hash: randomPasswordHash,
        phone: requestedPhone,
        bio: "",
        campus: requestedCampus || "LPU Phagwara Campus",
        hostel: requestedHostel || "Campus Hostel",
        student_id: requestedStudentId || `GM-${verified.uid.slice(0, 6).toUpperCase()}`,
        rating: null,
        rating_count: 0,
        avatar_initials: getInitials(displayName),
        is_admin: shouldBeAdmin ? 1 : 0,
        is_blocked: 0,
        firebase_uid: verified.uid,
        created_at: new Date().toISOString(),
      };

      db.data.users.push(user);
      db.save();
    } else {
      let updated = false;
      if (shouldBeAdmin && !user.is_admin) {
        user.is_admin = 1;
        updated = true;
      }
      if (!user.firebase_uid) {
        user.firebase_uid = verified.uid;
        updated = true;
      }
      if (requestedName && user.name === cleanEmail.split("@")[0]) {
        user.name = requestedName;
        user.avatar_initials = getInitials(requestedName);
        updated = true;
      }
      if (requestedPhone && !user.phone) {
        user.phone = requestedPhone;
        updated = true;
      }
      if (requestedCampus && !user.campus) {
        user.campus = requestedCampus;
        updated = true;
      }
      if (requestedHostel && !user.hostel) {
        user.hostel = requestedHostel;
        updated = true;
      }
      if (updated) {
        db.save();
      }
    }

    if (user.is_blocked) {
      return res
        .status(403)
        .json({ error: "This student account is currently blocked by administration." });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: toPublicUser(user),
    });
  } catch (err: any) {
    console.error("Firebase token verification failed:", err?.message || err);
    return res.status(401).json({
      error: "Unable to verify Firebase login session. Please sign in again.",
    });
  }
});

// POST /api/auth/register
router.post("/register", (req: Request, res: Response) => {
  const name = String(req.body.fullName || req.body.name || "").trim();
  const email = String(req.body.email || "").trim();
  const password = String(req.body.password || "");
  const studentId = String(req.body.studentId || req.body.student_id || "").trim();
  const phone = String(req.body.phone || "").trim();
  const campus = String(req.body.campus || "").trim();
  const hostel = String(req.body.hostel || "").trim();

  if (!name || !email || !password || !campus || !hostel || !studentId || !phone) {
    return res.status(400).json({ error: "All registration fields are required." });
  }

  const cleanEmail = email.toLowerCase();
  if (cleanEmail.length < 5 || !cleanEmail.includes("@")) {
    return res.status(400).json({ error: "Please enter a valid student email address." });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters long." });
  }

  const existing = db.data.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    return res.status(409).json({ error: "An account with this student email already exists." });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const newUser: UserRow = {
    id: db.data.nextIds.users++,
    name,
    email: cleanEmail,
    password_hash: passwordHash,
    phone,
    bio: "",
    campus,
    hostel,
    student_id: studentId,
    rating: null, // New seller shows "No reviews yet"
    rating_count: 0,
    avatar_initials: getInitials(name),
    is_admin: 0,
    is_blocked: 0,
    created_at: new Date().toISOString(),
  };

  db.data.users.push(newUser);
  db.save();

  const token = signToken(newUser);
  res.status(201).json({
    token,
    user: toPublicUser(newUser),
    message: "Welcome to StudoKart! Your student account is ready.",
  });
});

// POST /api/auth/login
router.post("/login", (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const user = db.data.users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  if (user.is_blocked) {
    return res.status(403).json({ error: "This student account is currently blocked by administration." });
  }

  const token = signToken(user);
  res.json({
    token,
    user: toPublicUser(user),
  });
});

// GET /api/auth/me
router.get("/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (!req.userData) {
    return res.status(404).json({ error: "User not found." });
  }
  res.json({ user: toPublicUser(req.userData) });
});

// GET /api/auth/users/:id
router.get("/users/:id", (req: Request, res: Response) => {
  const userId = Number(req.params.id);
  const user = db.data.users.find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }
  res.json({ user: toPublicUser(user) });
});

// POST /api/auth/switch-demo (Quick role switch for testing)
router.post("/switch-demo", (req: Request, res: Response) => {
  const role = String(req.body?.role || "aarav");
  const demoEmails: Record<string, string> = {
    aarav: "aarav@student.edu",
    priya: "priya@student.edu",
    rahul: "rahul@student.edu",
  };

  const email = demoEmails[role];
  if (!email) {
    return res.status(400).json({ error: "Only demo student accounts are available." });
  }

  const targetUser = db.data.users.find(
    (u) => u.email.toLowerCase() === email && u.is_admin !== 1 && u.is_blocked !== 1
  );
  if (!targetUser) {
    return res.status(503).json({ error: "Demo student account is not available on this server yet." });
  }

  const token = signToken(targetUser);
  return res.json({
    token,
    user: toPublicUser(targetUser),
    message: `Signed in as demo student ${targetUser.name}`,
  });
});

export default router;
