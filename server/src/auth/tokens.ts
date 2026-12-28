import jwt from "jsonwebtoken";

export type AuthTokenPayload = {
  sub: string;
  uid: string;
};

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) {
    throw new Error("JWT_SECRET is required");
  }
  return value;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, secret(), { expiresIn: "14d" });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, secret()) as AuthTokenPayload;
}
