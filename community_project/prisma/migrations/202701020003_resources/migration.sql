-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ResourceKind" AS ENUM ('DATABASE', 'JOURNAL', 'EBOOK', 'COLLECTION', 'GOVERNMENT', 'SETTING');

-- CreateEnum
CREATE TYPE "PaperVisibility" AS ENUM ('PUBLIC', 'STAFF_ONLY', 'ADMIN_ONLY');

-- CreateTable
CREATE TABLE "Faculty" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Faculty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicUnit" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "AcademicUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Semester" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Semester_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "semesterId" TEXT,
    "unitId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "identity" TEXT NOT NULL,
    "sourceUrls" TEXT[],
    "reviewNotes" TEXT NOT NULL DEFAULT '',
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubjectImport" (
    "id" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "batch" TEXT NOT NULL,
    "proposed" JSONB NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "findings" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'REVIEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,

    CONSTRAINT "SubjectImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceCategory" (
    "id" TEXT NOT NULL,
    "kind" "ResourceKind" NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ResourceCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceEntry" (
    "id" TEXT NOT NULL,
    "kind" "ResourceKind" NOT NULL,
    "key" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "draftRevisionId" TEXT,
    "publishedRevisionId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResourceEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceRevision" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" TEXT,

    CONSTRAINT "ResourceRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceMediaUsage" (
    "mediaId" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,

    CONSTRAINT "ResourceMediaUsage_pkey" PRIMARY KEY ("mediaId","revisionId")
);

-- CreateTable
CREATE TABLE "PaperAsset" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "checksum" TEXT NOT NULL,
    "rights" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaperAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PastPaper" (
    "id" TEXT NOT NULL,
    "identity" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "draftRevisionId" TEXT,
    "publishedRevisionId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PastPaper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperRevision" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "academicYear" TEXT NOT NULL,
    "examType" TEXT NOT NULL,
    "sitting" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "visibility" "PaperVisibility" NOT NULL DEFAULT 'ADMIN_ONLY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" TEXT,

    CONSTRAINT "PaperRevision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Faculty_slug_key" ON "Faculty"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicUnit_facultyId_kind_name_key" ON "AcademicUnit"("facultyId", "kind", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Semester_facultyId_number_key" ON "Semester"("facultyId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_identity_key" ON "Subject"("identity");

-- CreateIndex
CREATE INDEX "Subject_facultyId_semesterId_status_idx" ON "Subject"("facultyId", "semesterId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SubjectImport_fingerprint_key" ON "SubjectImport"("fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "ResourceCategory_kind_name_key" ON "ResourceCategory"("kind", "name");

-- CreateIndex
CREATE UNIQUE INDEX "ResourceEntry_key_key" ON "ResourceEntry"("key");

-- CreateIndex
CREATE UNIQUE INDEX "ResourceEntry_draftRevisionId_key" ON "ResourceEntry"("draftRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "ResourceEntry_publishedRevisionId_key" ON "ResourceEntry"("publishedRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "PaperAsset_filename_key" ON "PaperAsset"("filename");

-- CreateIndex
CREATE UNIQUE INDEX "PastPaper_identity_key" ON "PastPaper"("identity");

-- CreateIndex
CREATE UNIQUE INDEX "PastPaper_draftRevisionId_key" ON "PastPaper"("draftRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "PastPaper_publishedRevisionId_key" ON "PastPaper"("publishedRevisionId");

-- CreateIndex
CREATE INDEX "PaperRevision_subjectId_year_idx" ON "PaperRevision"("subjectId", "year");

-- AddForeignKey
ALTER TABLE "AcademicUnit" ADD CONSTRAINT "AcademicUnit_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Semester" ADD CONSTRAINT "Semester_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_semesterId_fkey" FOREIGN KEY ("semesterId") REFERENCES "Semester"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "AcademicUnit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceEntry" ADD CONSTRAINT "ResourceEntry_draftRevisionId_fkey" FOREIGN KEY ("draftRevisionId") REFERENCES "ResourceRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceEntry" ADD CONSTRAINT "ResourceEntry_publishedRevisionId_fkey" FOREIGN KEY ("publishedRevisionId") REFERENCES "ResourceRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceRevision" ADD CONSTRAINT "ResourceRevision_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "ResourceEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceMediaUsage" ADD CONSTRAINT "ResourceMediaUsage_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceMediaUsage" ADD CONSTRAINT "ResourceMediaUsage_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ResourceRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PastPaper" ADD CONSTRAINT "PastPaper_draftRevisionId_fkey" FOREIGN KEY ("draftRevisionId") REFERENCES "PaperRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PastPaper" ADD CONSTRAINT "PastPaper_publishedRevisionId_fkey" FOREIGN KEY ("publishedRevisionId") REFERENCES "PaperRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperRevision" ADD CONSTRAINT "PaperRevision_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "PastPaper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperRevision" ADD CONSTRAINT "PaperRevision_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperRevision" ADD CONSTRAINT "PaperRevision_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "PaperAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

