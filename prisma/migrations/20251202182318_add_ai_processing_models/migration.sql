-- CreateEnum
CREATE TYPE "ProcessingStatus" AS ENUM ('PENDING', 'ANALYZING', 'GENERATING_CLIPS', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DetectionMethod" AS ENUM ('OCR', 'AUDIO', 'MANUAL', 'COMBINED');

-- CreateEnum
CREATE TYPE "DetectionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'UNCERTAIN');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('DOWNLOAD_VIDEO', 'EXTRACT_SCENES', 'RUN_OCR', 'TRANSCRIBE_AUDIO', 'DETECT_FACES', 'GENERATE_CLIPS', 'ASSOCIATE_ATHLETES');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED', 'RETRYING');

-- CreateTable
CREATE TABLE "video_processing" (
    "id" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "status" "ProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "sceneDetectionDone" BOOLEAN NOT NULL DEFAULT false,
    "ocrDone" BOOLEAN NOT NULL DEFAULT false,
    "audioTranscriptDone" BOOLEAN NOT NULL DEFAULT false,
    "clipGenerationDone" BOOLEAN NOT NULL DEFAULT false,
    "totalScenes" INTEGER,
    "totalDetections" INTEGER,
    "totalClipsGenerated" INTEGER,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "video_processing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "athlete_detections" (
    "id" TEXT NOT NULL,
    "video_processing_id" TEXT NOT NULL,
    "athlete_id" TEXT,
    "detected_name" TEXT NOT NULL,
    "timestamp" DOUBLE PRECISION NOT NULL,
    "duration" DOUBLE PRECISION,
    "method" "DetectionMethod" NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "status" "DetectionStatus" NOT NULL DEFAULT 'PENDING',
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "athlete_detections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processing_jobs" (
    "id" TEXT NOT NULL,
    "video_id" TEXT NOT NULL,
    "type" "JobType" NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 5,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "input" JSONB,
    "output" JSONB,
    "error_message" TEXT,
    "queued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "failed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "processing_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "video_processing_videoId_key" ON "video_processing"("videoId");

-- CreateIndex
CREATE INDEX "video_processing_status_idx" ON "video_processing"("status");

-- CreateIndex
CREATE INDEX "video_processing_videoId_idx" ON "video_processing"("videoId");

-- CreateIndex
CREATE INDEX "athlete_detections_video_processing_id_idx" ON "athlete_detections"("video_processing_id");

-- CreateIndex
CREATE INDEX "athlete_detections_athlete_id_idx" ON "athlete_detections"("athlete_id");

-- CreateIndex
CREATE INDEX "athlete_detections_status_idx" ON "athlete_detections"("status");

-- CreateIndex
CREATE INDEX "athlete_detections_timestamp_idx" ON "athlete_detections"("timestamp");

-- CreateIndex
CREATE INDEX "processing_jobs_video_id_idx" ON "processing_jobs"("video_id");

-- CreateIndex
CREATE INDEX "processing_jobs_status_idx" ON "processing_jobs"("status");

-- CreateIndex
CREATE INDEX "processing_jobs_type_idx" ON "processing_jobs"("type");

-- AddForeignKey
ALTER TABLE "video_processing" ADD CONSTRAINT "video_processing_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "videos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_detections" ADD CONSTRAINT "athlete_detections_video_processing_id_fkey" FOREIGN KEY ("video_processing_id") REFERENCES "video_processing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_detections" ADD CONSTRAINT "athlete_detections_athlete_id_fkey" FOREIGN KEY ("athlete_id") REFERENCES "athletes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
