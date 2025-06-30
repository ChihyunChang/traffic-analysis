import type { DetectionData } from '@/types/detection';

import { FrameManager } from './frameManager';
import { MessageParser, type ParsedMessage } from './messageParser';

/**
 * WebSocket message handler interface
 */
export interface MessageHandler {
  onSynchronizedData: (imageUrl: string, data: DetectionData, frameIndex: number) => void;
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
   * Handle incoming WebSocket message - expects binary format with image + detection data
   */
  async handleMessage(event: MessageEvent): Promise<void> {
    try {
      const parsed = await MessageParser.parse(event.data);
      
      if ('error' in parsed && parsed.error) {
        this.handleError(parsed.error);
        return;
      }

      // Type guard ensures parsed is ParsedMessage here
      const message = parsed as ParsedMessage;

      // Add frame to manager to get URL
      const imageUrl = this.frameManager.addFrame(message.frameIndex, message.imageData);
      
      
      // Validate detection data if configured
      if (this.config.validateMessages) {
        this.validateDetectionData(message.detectionData);
      }
      
      // Call synchronized handler with all data
      this.handlers.onSynchronizedData(imageUrl, message.detectionData, message.frameIndex);
    } catch (error) {
      this.handleError(
        error instanceof Error ? error : new Error('Unknown error handling message')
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
    this.handlers.onError?.(error);
  }

  /**
   * Get frame statistics
   */
  getStats() {
    const frameStats = this.frameManager.getStats();
    return {
      activeBlobUrls: frameStats.frameCount,
      ...frameStats,
    };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.frameManager.cleanup();
  }
}