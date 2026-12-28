-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MAN', 'WOMAN');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING', 'VERIFIED', 'FAILED');

-- CreateEnum
CREATE TYPE "NoteMode" AS ENUM ('ONLINE', 'IN_PERSON');

-- CreateEnum
CREATE TYPE "NoteStatus" AS ENUM ('OPEN', 'FILLED', 'DISSOLVED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "firebaseUid" TEXT NOT NULL,
    "displayHandle" TEXT NOT NULL,
    "gender" "Gender",
    "city" TEXT,
    "neighborhood" TEXT,
    "avatarId" TEXT,
    "interestTags" TEXT[],
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "onboardingComplete" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivateProfile" (
    "userId" TEXT NOT NULL,
    "legalName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "passwordHash" TEXT,

    CONSTRAINT "PrivateProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "CloudNote" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "interestTags" TEXT[],
    "mode" "NoteMode" NOT NULL,
    "city" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "status" "NoteStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CloudNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteJoin" (
    "id" TEXT NOT NULL,
    "noteId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoteJoin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lounge" (
    "id" TEXT NOT NULL,
    "noteId" TEXT NOT NULL,
    "videoLink" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lounge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoungeMember" (
    "loungeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "LoungeMember_pkey" PRIMARY KEY ("loungeId","userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_firebaseUid_key" ON "User"("firebaseUid");

-- CreateIndex
CREATE UNIQUE INDEX "User_displayHandle_key" ON "User"("displayHandle");

-- CreateIndex
CREATE INDEX "User_city_idx" ON "User"("city");

-- CreateIndex
CREATE INDEX "User_verificationStatus_idx" ON "User"("verificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "PrivateProfile_email_key" ON "PrivateProfile"("email");

-- CreateIndex
CREATE INDEX "CloudNote_status_expiresAt_idx" ON "CloudNote"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "CloudNote_city_idx" ON "CloudNote"("city");

-- CreateIndex
CREATE UNIQUE INDEX "NoteJoin_noteId_userId_key" ON "NoteJoin"("noteId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Lounge_noteId_key" ON "Lounge"("noteId");

-- AddForeignKey
ALTER TABLE "PrivateProfile" ADD CONSTRAINT "PrivateProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CloudNote" ADD CONSTRAINT "CloudNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteJoin" ADD CONSTRAINT "NoteJoin_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "CloudNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteJoin" ADD CONSTRAINT "NoteJoin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lounge" ADD CONSTRAINT "Lounge_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "CloudNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoungeMember" ADD CONSTRAINT "LoungeMember_loungeId_fkey" FOREIGN KEY ("loungeId") REFERENCES "Lounge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoungeMember" ADD CONSTRAINT "LoungeMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
