import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db, UserRow } from "../db";
import firebaseAppletConfig from "../../firebase-applet-config.json";

export const JWT_SECRET =
  process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");

const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || firebaseAppletConfig.projectId;
const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (Object.keys(cachedCerts).length > 0 && now < certsExpiresAt) {
    return cachedCerts;
  }

  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${response.status})`);
  }

  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  cachedCerts = certs;
  certsExpiresAt = now + maxAgeSeconds * 1000;
  return cachedCerts;
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

/**
 * Cryptographically verifies a Firebase Auth ID token (RS256) against
 * Google's published x509 certificates without requiring Admin SDK IAM keys.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseToken> {
  if (!idToken || typeof idToken !== "string") {
    throw new Error("Missing Firebase ID token.");
  }

  const decodedComplete = jwt.decode(idToken, { complete: true });
  if (
    !decodedComplete ||
    typeof decodedComplete !== "object" ||
    !decodedComplete.header?.kid ||
    decodedComplete.header.alg !== "RS256"
  ) {
    throw new Error("Invalid Firebase token format.");
  }

  const certs = await getGooglePublicCerts();
  const cert = certs[decodedComplete.header.kid];
  if (!cert) {
    // Force refresh once in case Google rotated keys
    certsExpiresAt = 0;
    const refreshedCerts = await getGooglePublicCerts();
    const refreshedCert = refreshedCerts[decodedComplete.header.kid];
    if (!refreshedCert) {
      throw new Error("Unable to match Firebase signing certificate.");
    }
    return verifyWithCert(idToken, refreshedCert);
  }

  return verifyWithCert(idToken, cert);
}

function verifyWithCert(idToken: string, cert: string): VerifiedFirebaseToken {
  const payload = jwt.verify(idToken, cert, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    audience: FIREBASE_PROJECT_ID,
  }) as jwt.JwtPayload;

  const uid = typeof payload.sub === "string" ? payload.sub.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";

  if (!uid) {
    throw new Error("Firebase token is missing subject identifier.");
  }
  if (!email) {
    throw new Error("Firebase account must include an email address.");
  }

  return {
    uid,
    email,
    emailVerified: Boolean(payload.email_verified),
    name: typeof payload.name === "string" ? payload.name.trim() : undefined,
    picture: typeof payload.picture === "string" ? payload.picture.trim() : undefined,
  };
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    isAdmin: boolean;
  };
  userData?: UserRow;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Authentication required. Please login." });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: number | string };
    const user = db.data.users.find((u) => u.id === payload.sub);

    if (!user) {
      return res.status(401).json({ error: "User account no longer exists." });
    }

    if (user.is_blocked) {
      return res.status(403).json({ error: "Your account has been suspended by campus moderators." });
    }

    req.user = {
      id: user.id,
      email: user.email,
      isAdmin: !!user.is_admin,
    };
    req.userData = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired session token. Please login again." });
  }
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return next();
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: number | string };
    const user = db.data.users.find((u) => u.id === payload.sub);
    if (user && !user.is_blocked) {
      req.user = {
        id: user.id,
        email: user.email,
        isAdmin: !!user.is_admin,
      };
      req.userData = user;
    }
  } catch (err) {
    // Ignore invalid token in optionalAuth
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Administrator privileges required." });
    }
    next();
  });
}
