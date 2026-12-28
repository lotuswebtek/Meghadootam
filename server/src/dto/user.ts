import type { User } from "../generated/prisma/client.js";

export type PublicUserDto = {
  handle: string;
  avatarId: string | null;
  interestTags: string[];
  verified: boolean;
  city: string | null;
  neighborhood: string | null;
};

export type OwnUserDto = PublicUserDto & {
  id: string;
  gender: "MAN" | "WOMAN" | null;
  verificationStatus: User["verificationStatus"];
  onboardingComplete: boolean;
  email: string | null;
};

export function toPublicUserDto(user: User): PublicUserDto {
  return {
    handle: user.displayHandle,
    avatarId: user.avatarId,
    interestTags: user.interestTags,
    verified: user.verificationStatus === "VERIFIED",
    city: user.city,
    neighborhood: user.neighborhood,
  };
}

export function toOwnUserDto(user: User, email: string | null): OwnUserDto {
  return {
    ...toPublicUserDto(user),
    id: user.id,
    gender: user.gender,
    verificationStatus: user.verificationStatus,
    onboardingComplete: user.onboardingComplete,
    email,
  };
}

export function publicDtoHasPrivateFields(payload: unknown): boolean {
  const text = JSON.stringify(payload);
  return ["legalName", "email", "phone", "passwordHash", "firebaseUid"].some((field) =>
    text.includes(`"${field}"`),
  );
}
