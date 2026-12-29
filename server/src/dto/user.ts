import type { User } from "../generated/prisma/client.js";

export type PublicUserDto = {
  handle: string;
  avatarId: string | null;
  interestTags: string[];
  verified: boolean;
  city: string | null;
  neighborhood: string | null;
  locationLabel: string | null;
};

export type OwnUserDto = PublicUserDto & {
  id: string;
  gender: "MAN" | "WOMAN" | null;
  verificationStatus: User["verificationStatus"];
  onboardingComplete: boolean;
  email: string | null;
  role: User["role"];
  showNeighborhood: boolean;
  showPhoto: boolean;
  connectionPolicy: User["connectionPolicy"];
  notifyJoins: boolean;
  notifyLounge: boolean;
  notifyConnections: boolean;
  notifyReminders: boolean;
};

export function locationLabel(user: Pick<User, "city" | "neighborhood" | "showNeighborhood">): string | null {
  if (user.city && user.neighborhood && user.showNeighborhood) {
    return `${user.neighborhood}, ${user.city}`;
  }
  if (user.city) return `${user.city} · Within 5 km`;
  return null;
}

export function toPublicUserDto(user: User): PublicUserDto {
  return {
    handle: user.displayHandle,
    avatarId: user.showPhoto ? user.avatarId : null,
    interestTags: user.interestTags,
    verified: user.verificationStatus === "VERIFIED",
    city: user.city,
    neighborhood: user.showNeighborhood ? user.neighborhood : null,
    locationLabel: locationLabel(user),
  };
}

export function toOwnUserDto(user: User, email: string | null): OwnUserDto {
  return {
    handle: user.displayHandle,
    avatarId: user.avatarId,
    interestTags: user.interestTags,
    verified: user.verificationStatus === "VERIFIED",
    city: user.city,
    neighborhood: user.neighborhood,
    locationLabel: locationLabel({ ...user, showNeighborhood: true }),
    id: user.id,
    gender: user.gender,
    verificationStatus: user.verificationStatus,
    onboardingComplete: user.onboardingComplete,
    email,
    role: user.role,
    showNeighborhood: user.showNeighborhood,
    showPhoto: user.showPhoto,
    connectionPolicy: user.connectionPolicy,
    notifyJoins: user.notifyJoins,
    notifyLounge: user.notifyLounge,
    notifyConnections: user.notifyConnections,
    notifyReminders: user.notifyReminders,
  };
}

export function publicDtoHasPrivateFields(payload: unknown): boolean {
  const text = JSON.stringify(payload);
  return ["legalName", "email", "phone", "passwordHash", "firebaseUid", "personaInquiryId", "exactVenue"].some(
    (field) => text.includes(`"${field}"`),
  );
}
