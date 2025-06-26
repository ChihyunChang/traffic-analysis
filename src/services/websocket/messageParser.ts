import type { DetectionData } from '@/types/detection';

// Message format types
export enum MessageFormat {
  JPEG_IMAGE = 'jpeg_image',
  PNG_IMAGE = 'png_image',
  BINARY_WITH_HEADER = 'binary_with_header',
  JSON_DATA = 'json_data',
  UNKNOWN = 'unknown',
}

// Parsed message result
export interface ParsedMessage {
  format: MessageFormat;
  imageData?: Blob;
  detectionData?: DetectionData;
  error?: Error;
}

// File signatures
const FILE_SIGNATURES = {
  JPEG: [0xff, 0xd8, 0xff],
  PNG: [0x89, 0x50, 0x4e, 0x47],
} as const;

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
   * Parse incoming WebSocket message
   */
  static async parse(data: string | ArrayBuffer | Blob): Promise<ParsedMessage> {
    try {
      
      if (typeof data === 'string') {
        return this.parseJsonMessage(data);
      }

      const arrayBuffer = data instanceof ArrayBuffer 
        ? data 
        : await data.arrayBuffer();

      return this.parseBinaryMessage(arrayBuffer);
    } catch (error) {
      return {
        error: error instanceof Error ? error : new Error('Unknown parsing error'),
        format: MessageFormat.UNKNOWN,
      };
    }
  }

  /**
   * Parse JSON message
   */
  private static parseJsonMessage(data: string): ParsedMessage {
    try {
      const detectionData: DetectionData = JSON.parse(data);
      return {
        detectionData,
        format: MessageFormat.JSON_DATA,
      };
    } catch (error) {
      throw new Error(`Failed to parse JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Parse binary message (could be image or binary with header)
   */
  private static parseBinaryMessage(data: ArrayBuffer): ParsedMessage {
    if (data.byteLength === 0) {
      throw new Error('Empty message received');
    }

    const uint8Array = new Uint8Array(data);
    
    // Check for direct image formats
    const imageFormat = this.detectImageFormat(uint8Array);
    if (imageFormat !== MessageFormat.UNKNOWN) {
      return {
        format: imageFormat,
        imageData: new Blob([data], { 
          type: imageFormat === MessageFormat.JPEG_IMAGE ? 'image/jpeg' : 'image/png' 
        }),
      };
    }

    // Try to parse as binary format with header
    return this.parseBinaryWithHeader(data, uint8Array);
  }

  /**
   * Detect if data is a direct image format
   */
  private static detectImageFormat(data: Uint8Array): MessageFormat {
    if (data.length < 4) {
      return MessageFormat.UNKNOWN;
    }

    // Check JPEG signature
    if (this.matchesSignature(data, FILE_SIGNATURES.JPEG)) {
      return MessageFormat.JPEG_IMAGE;
    }

    // Check PNG signature
    if (this.matchesSignature(data, FILE_SIGNATURES.PNG)) {
      return MessageFormat.PNG_IMAGE;
    }

    return MessageFormat.UNKNOWN;
  }

  /**
   * Check if data matches a file signature
   */
  private static matchesSignature(data: Uint8Array, signature: readonly number[]): boolean {
    if (data.length < signature.length) {
      return false;
    }

    return signature.every((byte, index) => data[index] === byte);
  }

  /**
   * Parse binary format with header (image + JSON)
   */
  private static parseBinaryWithHeader(data: ArrayBuffer, uint8Array: Uint8Array): ParsedMessage {
    if (data.byteLength < this.HEADER_SIZE) {
      throw new Error(`Message too small for binary format. Expected at least ${this.HEADER_SIZE} bytes, got ${data.byteLength}`);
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
      throw new Error(`Failed to parse embedded JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
      detectionData,
      format: MessageFormat.BINARY_WITH_HEADER,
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
        `Size mismatch - Expected: ${expectedSize}, Actual: ${totalSize} ` +
        `(Header: ${this.HEADER_SIZE}, Image: ${header.imageSize}, JSON: ${header.jsonSize})`
      );
    }
  }
}