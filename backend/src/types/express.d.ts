import "express-session";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    storeId?: string;
    role?: "owner" | "staff";
    absoluteExpiresAt?: number;
  }
}

export interface AuthUser {
  id: string;
  storeId: string;
  email: string;
  name: string;
  role: "owner" | "staff";
  mustChangePassword: boolean;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

export {};
