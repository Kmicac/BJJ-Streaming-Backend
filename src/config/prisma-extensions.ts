import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Prisma Client Extension para convertir BigInt a Number automáticamente
 */

export const prismaClientWithExtensions = new PrismaClient().$extends({
  name: 'bigint-to-number',
  
  result: {
    videoIngestion: {
      fileSize: {
        needs: { fileSize: true },
        
        compute(videoIngestion) {
          return videoIngestion.fileSize 
            ? Number(videoIngestion.fileSize) 
            : null;
        },
      },
    },
  },
});

export type ExtendedPrismaClient = typeof prismaClientWithExtensions;

/**
 * // Antes:
 * const ingestion = await prisma.videoIngestion.findUnique({ where: { id } });
 * console.log(typeof ingestion.fileSize); // "bigint"
 * JSON.stringify(ingestion); // ❌ ERROR
 * 
 * // Después (con extensión):
 * const ingestion = await prisma.videoIngestion.findUnique({ where: { id } });
 * console.log(typeof ingestion.fileSize); // "number"
 * JSON.stringify(ingestion); // ✅ Funciona
 */