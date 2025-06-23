import type { DetectionData } from '@/types/detection';

import { FrameManager } from './frameManager';
import { MessageParser } from './messageParser';

/**
 * WebSocket message handler interface
 */
export interface MessageHandler {
  onDetectionData?: (data: DetectionData) => void;
  onFrameData?: (imageUrl: string) => void;
  onError?: (error: Error) => void;
}

/**
 * WebSocket protocol configuration
 */
export interface ProtocolConfig {
  blobCleanupDelay?: number;
  validateMessages?: boolean;
}

/**
 * WebSocket protocol handler
 * Abstracts message parsing and handling
 */
export class WebSocketProtocol {
  private frameManager: FrameManager;
  public handlers: MessageHandler; // Made public for efficient updates
  private config: Required<ProtocolConfig>;
  private frameCounter = 0;

  constructor(handlers: MessageHandler, config: ProtocolConfig = {}) {
    this.handlers = handlers;
    this.config = {
      blobCleanupDelay: config.blobCleanupDelay ?? 5000,
      validateMessages: config.validateMessages ?? true,
    };
    // Keep last 3 frames with cleanup delay
    this.frameManager = new FrameManager(3, this.config.blobCleanupDelay);
  }

  /**
   * Handle incoming WebSocket message
   */
  async handleMessage(event: MessageEvent): Promise<void> {
    try {
      const parsed = await MessageParser.parse(event.data);
      
      if (parsed.error) {
        this.handleError(parsed.error);
        return;
      }

      // Handle image data
      if (parsed.imageData) {
        this.handleImageData(parsed.imageData);
      }

      // Handle detection data
      if (parsed.detectionData) {
        this.handleDetectionData(parsed.detectionData);
      }
    } catch (error) {
      this.handleError(
        error instanceof Error ? error : new Error('Unknown error handling message')
      );
    }
  }

  /**
   * Handle image data
   */
  private handleImageData(blob: Blob): void {
    try {
      // Add frame to manager
      const newUrl = this.frameManager.addFrame(this.frameCounter, blob);
      
      // Increment frame counter
      this.frameCounter++;
      
      // Notify handler
      this.handlers.onFrameData?.(newUrl);
    } catch (error) {
      this.handleError(
        error instanceof Error ? error : new Error('Failed to handle image data')
      );
    }
  }

  /**
   * Handle detection data
   */
  private handleDetectionData(data: DetectionData): void {
    try {
      // Validate data if configured
      if (this.config.validateMessages) {
        this.validateDetectionData(data);
      }

      // Notify handler
      this.handlers.onDetectionData?.(data);
    } catch (error) {
      this.handleError(
        error instanceof Error ? error : new Error('Failed to handle detection data')
      );
    }
  }

  /**
   * Validate detection data structure
   */
  private validateDetectionData(data: DetectionData): void {
    // Basic validation - can be expanded based on requirements
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid detection data: not an object');
    }

    // Check required fields based on detection type
    if ('predictions' in data && !Array.isArray(data.predictions)) {
      throw new Error('Invalid detection data: predictions must be an array');
    }

    if ('results' in data && !Array.isArray(data.results)) {
      throw new Error('Invalid detection data: results must be an array');
    }
  }

  /**
   * Handle errors
   */
  private handleError(error: Error): void {
    console.error('WebSocket protocol error:', error);
    this.handlers.onError?.(error);
  }

  /**
   * Get frame statistics
   */
  getStats() {
    const frameStats = this.frameManager.getStats();
    return {
      activeBlobUrls: frameStats.frameCount,
      framesReceived: this.frameCounter,
      ...frameStats,
    };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.frameManager.cleanup();
    this.frameCounter = 0;
  }
}