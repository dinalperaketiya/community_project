-- The former ADMIN had full account and website administration rights.
ALTER TYPE "Role" RENAME VALUE 'ADMIN' TO 'SUPER_ADMIN';
ALTER TYPE "Role" RENAME VALUE 'PUBLISHER' TO 'LIBRARIAN';
ALTER TYPE "Role" RENAME VALUE 'EDITOR' TO 'CONTENT_EDITOR';
ALTER TYPE "Role" ADD VALUE 'ADMIN';

ALTER TABLE "Administrator"
  ADD COLUMN "username" TEXT,
  ADD COLUMN "permissionExclusions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
CREATE UNIQUE INDEX "Administrator_username_key" ON "Administrator"("username");

-- Keep existing publishers' access to private enquiries and taxonomy unchanged.
UPDATE "Administrator" SET "permissionExclusions" = ARRAY['inbox','taxonomy'] WHERE "role" = 'LIBRARIAN';

CREATE TABLE "PasswordReset" (
  "administratorId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("administratorId"),
  CONSTRAINT "PasswordReset_administratorId_fkey" FOREIGN KEY ("administratorId")
    REFERENCES "Administrator"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PasswordReset_tokenHash_key" ON "PasswordReset"("tokenHash");
CREATE INDEX "PasswordReset_expiresAt_idx" ON "PasswordReset"("expiresAt");
