import {
  Global,
  Injectable,
  Logger,
  Module,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { prismaClientWithExtensions, ExtendedPrismaClient } from './prisma-extensions';

/**
 * PrismaService with Client Extensions enabled
 * 
 * Key changes from standard PrismaClient:
 * 1. Uses prismaClientWithExtensions instead of direct PrismaClient inheritance
 * 2. Automatically converts BigInt → Number for JSON serialization
 * 3. Maintains all original functionality (logging, connection management, etc.)
 * 
 * Why we need this:
 * - PostgreSQL BigInt values cannot be serialized to JSON by default
 * - Client extensions transform data automatically on read/write
 * - Ensures fileSize and other BigInt fields work with JSON responses
 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  
  private client: ExtendedPrismaClient;

  constructor() {
    this.client = prismaClientWithExtensions;
  }

  async onModuleInit() {
    try {
      await this.client.$connect();
      this.logger.log('✅ Database connected successfully');
    } catch (error) {
      this.logger.error('❌ Failed to connect to database', error as Error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
    this.logger.log('Database disconnected');
  }

  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Cannot clean database in production');
    }

    const models = Reflect.ownKeys(this.client).filter(
      (key) => (key as string)[0] !== '_' && key !== 'constructor',
    );

    return Promise.all(
      models.map((modelKey) => {
        const model = (this.client as Record<string, unknown>)[modelKey as string] as {
          deleteMany?: () => Promise<unknown>;
        };

        if (model && typeof model.deleteMany === 'function') {
          return model.deleteMany();
        }
        return undefined;
      }),
    );
  }

  /**
   * Expose Prisma models through getters
   * This allows usage like: prismaService.videoIngestion.findMany()
   * instead of: prismaService.client.videoIngestion.findMany()
   */
  
  // Video-related models
  get video() {
    return this.client.video;
  }

  get videoIngestion() {
    return this.client.videoIngestion;
  }

  get videoProcessing() {
    return this.client.videoProcessing;
  }

  // Clip-related models
  get clip() {
    return this.client.clip;
  }

  // Athlete-related models
  get athlete() {
    return this.client.athlete;
  }

  get athleteAppearance() {
    return this.client.athleteAppearance;
  }

  get athleteDetection() {
    return this.client.athleteDetection;
  }

  // Event-related models
  get event() {
    return this.client.event;
  }

  get eventVideo() {
    return this.client.eventVideo;
  }

  // User model
  get user() {
    return this.client.user;
  }

  // Processing jobs
  get processingJob() {
    return this.client.processingJob;
  }

  /**
   * Expose Prisma utility methods
   * These need to be bound to maintain proper 'this' context
   */
  
  get $transaction() {
    return this.client.$transaction.bind(this.client);
  }

  get $queryRaw() {
    return this.client.$queryRaw.bind(this.client);
  }

  get $executeRaw() {
    return this.client.$executeRaw.bind(this.client);
  }

  get $queryRawUnsafe() {
    return this.client.$queryRawUnsafe.bind(this.client);
  }

  get $executeRawUnsafe() {
    return this.client.$executeRawUnsafe.bind(this.client);
  }

  get $connect() {
    return this.client.$connect.bind(this.client);
  }

  get $disconnect() {
    return this.client.$disconnect.bind(this.client);
  }
}

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}