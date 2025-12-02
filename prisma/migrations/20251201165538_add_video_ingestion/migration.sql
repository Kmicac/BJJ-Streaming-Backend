-- CreateEnum
CREATE TYPE "IngestionStatus" AS ENUM ('PENDING', 'DOWNLOADING', 'DOWNLOADED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "video_ingestions" (
    "id" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "youtubeUrl" TEXT NOT NULL,
    "youtubeId" TEXT NOT NULL,
    "status" "IngestionStatus" NOT NULL DEFAULT 'PENDING',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "originalPath" TEXT,
    "fileSize" BIGINT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "video_ingestions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "video_ingestions_videoId_key" ON "video_ingestions"("videoId");

-- CreateIndex
CREATE INDEX "video_ingestions_status_idx" ON "video_ingestions"("status");

-- CreateIndex
CREATE INDEX "video_ingestions_youtubeId_idx" ON "video_ingestions"("youtubeId");

-- AddForeignKey
ALTER TABLE "video_ingestions" ADD CONSTRAINT "video_ingestions_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "videos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
