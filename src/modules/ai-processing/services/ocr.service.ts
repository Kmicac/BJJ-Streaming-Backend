import { Injectable, Logger } from '@nestjs/common';
import { createWorker, Worker } from 'tesseract.js';
import * as sharp from 'sharp';
import leven from 'leven';

export interface OcrResult {
  text: string;
  confidence: number;
  timestamp?: number;
}

export interface AthleteMatch {
  athleteId: string;
  athleteName: string;
  detectedText: string;
  confidence: number;
  matchScore: number; // 0-1, lower is better (Levenshtein distance normalized)
}

@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);
  private worker: Worker | null = null;
  private isInitialized = false;

  /**
   * Initialize Tesseract worker
   */
async initialize(): Promise<void> {
  if (this.isInitialized) {
    return;
  }

  try {
    this.logger.log('Initializing Tesseract OCR worker...');
    
    // Initialize with multiple languages: English, Spanish, Portuguese
    this.worker = await createWorker(['eng', 'spa', 'por']);
    
    // Configure for better detection of names (including Spanish/Portuguese characters)
    await this.worker.setParameters({
      tessedit_char_whitelist:
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÁÉÍÓÚáéíóúÀÈÌÒÙàèìòùÂÊÎÔÛâêîôûÃÕãõÇç ',
      preserve_interword_spaces: '1',
    });

    this.isInitialized = true;
    this.logger.log('Tesseract OCR worker initialized successfully with eng+spa+por');
  } catch (error) {
    this.logger.error('Failed to initialize Tesseract worker:', error);
    throw error;
  }
}

  /**
   * Preprocess image for better OCR results
   */
  private async preprocessImage(imagePath: string): Promise<Buffer> {
    try {
      // Convert to grayscale, increase contrast, sharpen
      return await sharp(imagePath)
        .grayscale()
        .normalize()
        .sharpen()
        .toBuffer();
    } catch (error) {
      this.logger.error('Image preprocessing failed:', error);
      throw error;
    }
  }

  /**
   * Extract text from image
   */
  async extractText(imagePath: string): Promise<OcrResult> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      // Preprocess image
      const processedImage = await this.preprocessImage(imagePath);

      // Perform OCR
      const result = await this.worker!.recognize(processedImage);

      // Clean and normalize text
      const cleanedText = this.cleanText(result.data.text);
      const confidence = result.data.confidence / 100; // Convert 0-100 to 0-1

      this.logger.debug(
        `OCR result: "${cleanedText}" (confidence: ${confidence.toFixed(2)})`,
      );

      return {
        text: cleanedText,
        confidence,
      };
    } catch (error) {
      this.logger.error('OCR extraction failed:', error);
      throw error;
    }
  }

  /**
   * Extract text from multiple images
   */
  async extractTextBatch(imagePaths: string[]): Promise<OcrResult[]> {
    this.logger.log(`Processing ${imagePaths.length} images with OCR...`);

    const results: OcrResult[] = [];

    for (const imagePath of imagePaths) {
      try {
        const result = await this.extractText(imagePath);
        results.push(result);
      } catch (error) {
        this.logger.warn(`Failed to process ${imagePath}:`, error);
        // Continue with other images
      }
    }

    this.logger.log(
      `OCR batch completed: ${results.length}/${imagePaths.length} successful`,
    );

    return results;
  }

  /**
   * Clean and normalize OCR text
   */
  private cleanText(text: string): string {
    return text
      .toUpperCase() // Normalize to uppercase
      .replace(/[^A-Z\s]/g, '') // Remove non-letters except spaces
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  /**
   * Match detected text with athlete names using fuzzy matching
   */
  matchAthlete(
    detectedText: string,
    athletes: Array<{
      id: string;
      name: string;
      aliases?: string[];
    }>,
    maxDistance: number = 3,
  ): AthleteMatch | null {
    const cleanedDetection = this.cleanText(detectedText);

    if (!cleanedDetection || cleanedDetection.length < 3) {
      return null; // Text too short to match
    }

    let bestMatch: AthleteMatch | null = null;
    let bestDistance = Infinity;

    for (const athlete of athletes) {
      const namesToCheck = [
        athlete.name,
        ...(athlete.aliases || []),
      ];

      for (const name of namesToCheck) {
        const cleanedName = this.cleanText(name);
        
        // Calculate Levenshtein distance
        const distance = leven(cleanedDetection, cleanedName);
        
        // Normalize by length
        const maxLength = Math.max(cleanedDetection.length, cleanedName.length);
        const normalizedDistance = distance / maxLength;

        if (distance <= maxDistance && distance < bestDistance) {
          bestDistance = distance;
          bestMatch = {
            athleteId: athlete.id,
            athleteName: athlete.name,
            detectedText: cleanedDetection,
            confidence: 1 - normalizedDistance, // Higher is better
            matchScore: normalizedDistance,
          };
        }
      }
    }

    if (bestMatch) {
      this.logger.debug(
        `Matched "${detectedText}" -> "${bestMatch.athleteName}" ` +
        `(confidence: ${bestMatch.confidence.toFixed(2)})`,
      );
    }

    return bestMatch;
  }

  /**
   * Extract potential athlete names from text
   * Looks for patterns like "LASTNAME FIRSTNAME" or "FIRSTNAME LASTNAME"
   */
  extractNames(text: string): string[] {
    const cleaned = this.cleanText(text);
    const words = cleaned.split(' ').filter((w) => w.length >= 2);

    const names: string[] = [];

    // Look for consecutive capitalized words (potential names)
    for (let i = 0; i < words.length - 1; i++) {
      const twoWordName = `${words[i]} ${words[i + 1]}`;
      if (twoWordName.length >= 6) {
        // Minimum name length
        names.push(twoWordName);
      }
    }

    // Also include single words that might be last names
    names.push(...words.filter((w) => w.length >= 4));

    return [...new Set(names)]; // Remove duplicates
  }

  /**
   * Cleanup worker on module destroy
   */
  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
      this.logger.log('Tesseract OCR worker terminated');
    }
  }
}