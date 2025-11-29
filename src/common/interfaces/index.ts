/**
 * Common interfaces used across the application
 */

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: any[];
}

export interface CacheOptions {
  ttl?: number;
  key?: string;
}

export interface JobOptions {
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  priority?: number;
  delay?: number;
}

export interface KafkaMessage<T = any> {
  topic: string;
  key?: string;
  value: T;
  timestamp?: string;
  headers?: Record<string, string>;
}

export interface VideoMetadata {
  views?: number;
  likes?: number;
  uploadDate?: string;
  channelName?: string;
  channelId?: string;
  tags?: string[];
  [key: string]: any;
}

export interface ClipMetadata {
  technique?: string;
  position?: string;
  outcome?: string;
  points?: number;
  submission?: string;
  [key: string]: any;
}

export interface AthleteMetadata {
  socialMedia?: {
    instagram?: string;
    twitter?: string;
    facebook?: string;
    youtube?: string;
  };
  achievements?: string[];
  rankings?: {
    organization: string;
    rank: number;
    year: number;
  }[];
  [key: string]: any;
}

export interface EventMetadata {
  venue?: string;
  capacity?: number;
  ticketPrice?: string;
  streaming?: {
    platform: string;
    url: string;
  };
  divisions?: string[];
  rules?: string[];
  [key: string]: any;
}

export enum VideoStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum UserRole {
  USER = 'user',
  MODERATOR = 'moderator',
  ADMIN = 'admin',
}

export enum BeltLevel {
  WHITE = 'white',
  BLUE = 'blue',
  PURPLE = 'purple',
  BROWN = 'brown',
  BLACK = 'black',
}

export enum EventCategory {
  GI = 'gi',
  NOGI = 'nogi',
  MMA = 'mma',
}

export enum VideoSource {
  YOUTUBE = 'youtube',
  VIMEO = 'vimeo',
  CUSTOM = 'custom',
}

export enum DetectionType {
  MANUAL = 'manual',
  AI_FACE = 'ai_face',
  AI_NAME = 'ai_name',
  AI_VOICE = 'ai_voice',
}

export enum AthleteRole {
  COMPETITOR_1 = 'competitor_1',
  COMPETITOR_2 = 'competitor_2',
  REFEREE = 'referee',
  CORNER = 'corner',
  COMMENTATOR = 'commentator',
}

export enum MatchOutcome {
  WIN = 'win',
  LOSS = 'loss',
  DRAW = 'draw',
}