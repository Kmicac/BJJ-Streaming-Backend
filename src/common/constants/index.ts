/**
 * Global constants used across the application
 */

// Cache TTL values (in seconds)
export const CACHE_TTL = {
  SHORT: 60, // 1 minute
  MEDIUM: 300, // 5 minutes
  LONG: 600, // 10 minutes
  VERY_LONG: 3600, // 1 hour
} as const;

// Cache key prefixes
export const CACHE_KEYS = {
  VIDEO: 'video',
  VIDEO_LIST: 'video:list',
  CLIP: 'clip',
  CLIP_VIDEO: 'clip:video',
  CLIP_ATHLETE: 'clip:athlete',
  ATHLETE: 'athlete',
  ATHLETE_LIST: 'athlete:list',
  EVENT: 'event',
  EVENT_LIST: 'event:list',
  SEARCH: 'search',
} as const;

// Kafka topics
export const KAFKA_TOPICS = {
  VIDEO_INGESTED: 'video.ingested',
  VIDEO_PROCESSED: 'video.processed',
  VIDEO_PROCESSING_FAILED: 'video.processing.failed',
  CLIP_CREATED: 'clip.created',
  CLIP_UPDATED: 'clip.updated',
  ATHLETE_CREATED: 'athlete.created',
  EVENT_CREATED: 'event.created',
} as const;

// Queue names
export const QUEUES = {
  VIDEO_PROCESSING: 'video-processing',
  CLIP_GENERATION: 'clip-generation',
  ATHLETE_DETECTION: 'athlete-detection',
  THUMBNAIL_GENERATION: 'thumbnail-generation',
} as const;

// Job names
export const JOBS = {
  PROCESS_VIDEO: 'process-video',
  GENERATE_CLIPS: 'generate-clips',
  DETECT_ATHLETES: 'detect-athletes',
  GENERATE_THUMBNAIL: 'generate-thumbnail',
  EXTRACT_METADATA: 'extract-metadata',
} as const;

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MIN_LIMIT: 1,
} as const;

// Video constraints
export const VIDEO_CONSTRAINTS = {
  MIN_DURATION: 10, // 10 seconds
  MAX_DURATION: 14400, // 4 hours
  SUPPORTED_SOURCES: ['youtube', 'vimeo', 'custom'],
} as const;

// Clip constraints
export const CLIP_CONSTRAINTS = {
  MIN_DURATION: 5, // 5 seconds
  MAX_DURATION: 1800, // 30 minutes
} as const;

// JWT configuration
export const JWT_CONFIG = {
  ACCESS_TOKEN_EXPIRATION: '7d',
  REFRESH_TOKEN_EXPIRATION: '30d',
} as const;

// Rate limiting
export const RATE_LIMIT = {
  GENERAL: {
    windowMs: 60 * 1000, // 1 minute
    max: 100, // 100 requests per minute
  },
  AUTH: {
    windowMs: 60 * 1000, // 1 minute
    max: 5, // 5 requests per minute
  },
  SEARCH: {
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 requests per minute
  },
} as const;

// Processing configuration
export const PROCESSING_CONFIG = {
  MAX_CONCURRENT_JOBS: 5,
  JOB_TIMEOUT: 300000, // 5 minutes
  MAX_RETRIES: 3,
  BACKOFF_DELAY: 2000, // 2 seconds
} as const;

// Athlete detection confidence threshold
export const DETECTION = {
  MIN_CONFIDENCE: 0.7, // 70%
  HIGH_CONFIDENCE: 0.9, // 90%
} as const;

// Search configuration
export const SEARCH_CONFIG = {
  MIN_QUERY_LENGTH: 2,
  MAX_QUERY_LENGTH: 100,
  MAX_RESULTS: 50,
} as const;

// File upload (for future use)
export const UPLOAD = {
  MAX_FILE_SIZE: 1024 * 1024 * 1024, // 1GB
  ALLOWED_VIDEO_TYPES: ['video/mp4', 'video/webm', 'video/ogg'],
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
} as const;

// Error messages
export const ERROR_MESSAGES = {
  VIDEO_NOT_FOUND: 'Video not found',
  CLIP_NOT_FOUND: 'Clip not found',
  ATHLETE_NOT_FOUND: 'Athlete not found',
  EVENT_NOT_FOUND: 'Event not found',
  USER_NOT_FOUND: 'User not found',
  INVALID_CREDENTIALS: 'Invalid credentials',
  UNAUTHORIZED: 'Unauthorized access',
  FORBIDDEN: 'Forbidden access',
  VALIDATION_ERROR: 'Validation error',
  INTERNAL_ERROR: 'Internal server error',
  VIDEO_ALREADY_EXISTS: 'Video already exists',
  INVALID_TIME_RANGE: 'Invalid time range for clip',
  INVALID_VIDEO_SOURCE: 'Invalid video source',
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  VIDEO_CREATED: 'Video created successfully',
  CLIP_CREATED: 'Clip created successfully',
  ATHLETE_CREATED: 'Athlete created successfully',
  EVENT_CREATED: 'Event created successfully',
  VIDEO_UPDATED: 'Video updated successfully',
  CLIP_UPDATED: 'Clip updated successfully',
  ATHLETE_UPDATED: 'Athlete updated successfully',
  EVENT_UPDATED: 'Event updated successfully',
  VIDEO_DELETED: 'Video deleted successfully',
  CLIP_DELETED: 'Clip deleted successfully',
  ATHLETE_DELETED: 'Athlete deleted successfully',
  EVENT_DELETED: 'Event deleted successfully',
  PROCESSING_ENQUEUED: 'Video processing enqueued successfully',
} as const;

// Logging levels
export const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug',
} as const;

// Organizations
export const ORGANIZATIONS = [
  'OPEN',
  'IBJJF',
  'ADCC',
  'UAEJJF',
  'NAGA',
  'Grappling Industries',
  'Fight To Win',
  'EBI',
  'Polaris',
  'Third Coast Grappling',
  'WNO',
] as const;

// Weight classes
export const WEIGHT_CLASSES = {
  GI: [
    'roosterweight',
    'light-featherweight',
    'featherweight',
    'lightweight',
    'middleweight',
    'medium-heavyweight',
    'heavyweight',
    'super-heavyweight',
    'ultra-heavyweight',
  ],
  NOGI: [
    'roosterweight',
    'light-featherweight',
    'featherweight',
    'lightweight',
    'welterweight',
    'middleweight',
    'light-heavyweight',
    'heavyweight',
    'super-heavyweight',
  ],
} as const;

// Belt colors
export const BELT_COLORS = [
  'white',
  'blue',
  'purple',
  'brown',
  'black',
  'red-black',
  'red',
] as const;

// Techniques categories
export const TECHNIQUE_CATEGORIES = [
  'takedown',
  'guard_pass',
  'sweep',
  'submission',
  'escape',
  'position',
  'transition',
] as const;

// Common submissions
export const SUBMISSIONS = [
  'rear_naked_choke',
  'armbar',
  'triangle',
  'kimura',
  'guillotine',
  'heel_hook',
  'ankle_lock',
  'knee_bar',
  'toe_hold',
  'americana',
  'ezekiel',
  'north_south_choke',
  'bow_and_arrow',
  'darce',
  'anaconda',
  'omoplata',
  'wrist_lock',
] as const;

// Common positions
export const POSITIONS = [
  'guard',
  'closed_guard',
  'open_guard',
  'half_guard',
  'side_control',
  'mount',
  'back_control',
  'knee_on_belly',
  'turtle',
  'standing',
  'north_south',
  'x_guard',
  'de_la_riva',
  'spider_guard',
  'butterfly_guard',
  'ashi_garami',
  '50_50',
] as const;