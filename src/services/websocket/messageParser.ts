import type { DetectionData } from '@/types/detection';

// Message format types - simplified since we only have one format
export enum MessageFormat {
  BINARY_WITH_HEADER = 'binary_with_header',
}

// Parsed message result - Always contains both image and detection data
export interface ParsedMessage {
  imageData: Blob;
  detectionData: DetectionData;
  frameIndex: number;
  error?: Error;
}

// Header structure for binary format
interface BinaryHeader {
  imageSize: number;
  jsonSize: number;
}

export class MessageParser {
  private static readonly HEADER_SIZE = 8; // 4 bytes for image size + 4 bytes for JSON size
  private static readonly MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
  private static readonly MAX_JSON_SIZE = 1 * 1024 * 1024; // 1MB

  /**
   * Parse incoming WebSocket message - expects binary format with image + detection data
   */
  static async parse(data: string | ArrayBuffer | Blob): Promise<ParsedMessage | { error: Error }> {
    try {
      if (typeof data === 'string') {
        throw new Error('Expected binary message with image and detection data, but received string');
      }

      const arrayBuffer = data instanceof ArrayBuffer 
        ? data 
        : await data.arrayBuffer();

      return this.parseBinaryMessage(arrayBuffer);
    } catch (error) {
      return {
        error: error instanceof Error ? error : new Error('Unknown parsing error'),
      };
    }
  }

  /**
   * Parse binary format with header (image + JSON)
   */
  private static parseBinaryMessage(data: ArrayBuffer): ParsedMessage {
    const uint8Array = new Uint8Array(data);
    
    if (data.byteLength < this.HEADER_SIZE) {
      throw new Error(`Message too small. Expected at least ${this.HEADER_SIZE} bytes, got ${data.byteLength}`);
    }

    // Read header
    const header = this.readHeader(uint8Array);
    
    // Validate header
    this.validateHeader(header, data.byteLength);

    // Extract image and JSON data
    const imageStart = this.HEADER_SIZE;
    const imageEnd = imageStart + header.imageSize;
    const jsonStart = imageEnd;
    const jsonEnd = jsonStart + header.jsonSize;

    const imageData = data.slice(imageStart, imageEnd);
    const jsonData = data.slice(jsonStart, jsonEnd);

    // Create image blob
    const imageBlob = new Blob([imageData], { type: 'image/jpeg' });

    // Parse JSON
    const jsonString = new TextDecoder('utf-8').decode(jsonData);
    
    let detectionData: DetectionData;
    
    try {
      detectionData = JSON.parse(jsonString);
    } catch (error) {
      throw new Error(`Failed to parse detection data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Validate detection data has frame_index
    if (detectionData.frame_index === undefined) {
      throw new Error('Detection data missing required frame_index');
    }

    return {
      detectionData,
      frameIndex: detectionData.frame_index,
      imageData: imageBlob,
    };
  }

  /**
   * Read header from binary data
   */
  private static readHeader(data: Uint8Array): BinaryHeader {
    // Read 4 bytes for image size (big-endian)
    const imageSize = (data[0] << 24) | (data[1] << 16) | (data[2] << 8) | data[3];
    
    // Read 4 bytes for JSON size (big-endian)
    const jsonSize = (data[4] << 24) | (data[5] << 16) | (data[6] << 8) | data[7];

    return { imageSize, jsonSize };
  }

  /**
   * Validate header values
   */
  private static validateHeader(header: BinaryHeader, totalSize: number): void {
    if (header.imageSize <= 0 || header.jsonSize <= 0) {
      throw new Error(`Invalid header sizes - Image: ${header.imageSize}, JSON: ${header.jsonSize}`);
    }

    if (header.imageSize > this.MAX_IMAGE_SIZE) {
      throw new Error(`Image size ${header.imageSize} exceeds maximum ${this.MAX_IMAGE_SIZE}`);
    }

    if (header.jsonSize > this.MAX_JSON_SIZE) {
      throw new Error(`JSON size ${header.jsonSize} exceeds maximum ${this.MAX_JSON_SIZE}`);
    }

    const expectedSize = this.HEADER_SIZE + header.imageSize + header.jsonSize;
    if (expectedSize !== totalSize) {
      throw new Error(
        `Size mismatch. Expected ${expectedSize} bytes (header: ${this.HEADER_SIZE}, ` +
        `image: ${header.imageSize}, json: ${header.jsonSize}), but got ${totalSize} bytes`
      );
    }
  }
}