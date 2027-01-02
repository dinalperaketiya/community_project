-- CreateEnum
CREATE TYPE "SiteKind" AS ENUM ('PAGE', 'FORM', 'GUIDE', 'EVENT', 'ARTICLE', 'FAQ', 'SETTINGS');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'RESOLVED');

-- CreateTable
CREATE TABLE "SiteEntry" (
    "id" TEXT NOT NULL,
    "kind" "SiteKind" NOT NULL,
    "key" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "draftRevisionId" TEXT,
    "publishedRevisionId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteRevision" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" TEXT,

    CONSTRAINT "SiteRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteMediaUsage" (
    "mediaId" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,

    CONSTRAINT "SiteMediaUsage_pkey" PRIMARY KEY ("mediaId","revisionId")
);

-- CreateTable
CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "faculty" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnquiryNote" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EnquiryNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteEntry_draftRevisionId_key" ON "SiteEntry"("draftRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "SiteEntry_publishedRevisionId_key" ON "SiteEntry"("publishedRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "SiteEntry_kind_key_key" ON "SiteEntry"("kind", "key");

-- CreateIndex
CREATE INDEX "SiteRevision_entryId_createdAt_idx" ON "SiteRevision"("entryId", "createdAt");

-- CreateIndex
CREATE INDEX "Enquiry_status_createdAt_idx" ON "Enquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "EnquiryNote_enquiryId_createdAt_idx" ON "EnquiryNote"("enquiryId", "createdAt");

-- AddForeignKey
ALTER TABLE "SiteEntry" ADD CONSTRAINT "SiteEntry_draftRevisionId_fkey" FOREIGN KEY ("draftRevisionId") REFERENCES "SiteRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteEntry" ADD CONSTRAINT "SiteEntry_publishedRevisionId_fkey" FOREIGN KEY ("publishedRevisionId") REFERENCES "SiteRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteRevision" ADD CONSTRAINT "SiteRevision_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "SiteEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteMediaUsage" ADD CONSTRAINT "SiteMediaUsage_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteMediaUsage" ADD CONSTRAINT "SiteMediaUsage_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "SiteRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryNote" ADD CONSTRAINT "EnquiryNote_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

