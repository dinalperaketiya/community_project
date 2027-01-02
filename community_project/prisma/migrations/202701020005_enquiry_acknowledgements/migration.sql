CREATE TYPE "EnquiryAcknowledgementStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

ALTER TABLE "Enquiry"
    ADD COLUMN "acknowledgementStatus" "EnquiryAcknowledgementStatus",
    ADD COLUMN "acknowledgementAttemptedAt" TIMESTAMP(3),
    ADD COLUMN "acknowledgementSentAt" TIMESTAMP(3),
    ADD COLUMN "acknowledgementError" TEXT;
