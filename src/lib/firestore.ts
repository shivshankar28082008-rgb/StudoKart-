import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import type { User as FirebaseUser } from "firebase/auth";
import { db, auth } from "../firebase";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function makeInitials(name: string): string {
  const result = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return (result || "S").slice(0, 4);
}

/**
 * Syncs verified Firebase Auth user profile into split public/private Firestore docs,
 * respecting all schema boundaries in firebase-blueprint.json and firestore.rules.
 */
export async function syncProfileToFirestore(
  fbUser: FirebaseUser,
  extra?: {
    name?: string;
    fullName?: string;
    campus?: string;
    hostel?: string;
    phone?: string;
    studentId?: string;
  }
): Promise<void> {
  if (!fbUser.emailVerified || !fbUser.email) {
    return;
  }

  const uid = fbUser.uid;
  const email = fbUser.email.trim().slice(0, 160);
  const rawName =
    (extra?.fullName || extra?.name || fbUser.displayName || email.split("@")[0] || "Student").trim();
  const safeName = rawName.slice(0, 100) || "Student";
  const safeCampus = (extra?.campus || "Main Engineering Campus").trim().slice(0, 120) || "Main Engineering Campus";
  const safeHostel = (extra?.hostel || "Campus Hostel").trim().slice(0, 120) || "Campus Hostel";
  const safeInitials = makeInitials(safeName);

  const publicPath = `users/${uid}`;
  const publicRef = doc(db, "users", uid);
  try {
    const snap = await getDoc(publicRef);
    if (!snap.exists()) {
      await setDoc(publicRef, {
        ownerId: uid,
        name: safeName,
        campus: safeCampus,
        hostel: safeHostel,
        initials: safeInitials,
        rating: null,
        ratingCount: 0,
        isBlocked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, publicPath);
  }

  const privatePath = `users/${uid}/private/info`;
  const privateRef = doc(db, "users", uid, "private", "info");
  try {
    const snap = await getDoc(privateRef);
    if (!snap.exists()) {
      await setDoc(privateRef, {
        ownerId: uid,
        email,
        phone: (extra?.phone || "").trim().slice(0, 32),
        studentId: (extra?.studentId || `STU-${uid.slice(0, 6).toUpperCase()}`).trim().slice(0, 64),
        bio: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, privatePath);
  }
}
