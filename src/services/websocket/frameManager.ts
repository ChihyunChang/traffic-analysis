/**
 * Manages frame URLs with a circular buffer approach
 * Keeps the last N frames to prevent premature cleanup
 */
export class FrameManager {
  private frames: Map<number, { url: string; timestamp: number }> = new Map();
  private maxFrames: number;
  private cleanupDelay: number;
  private cleanupTimer?: NodeJS.Timeout;

  constructor(maxFrames = 3, cleanupDelay = 10000) {
    this.maxFrames = maxFrames;
    this.cleanupDelay = cleanupDelay;
  }

  /**
   * Add a new frame URL
   */
  addFrame(frameNumber: number, blob: Blob): string {
    const url = URL.createObjectURL(blob);
    const timestamp = Date.now();

    // Store the frame
    this.frames.set(frameNumber, { url, timestamp });

    // Schedule cleanup of old frames
    this.scheduleCleanup();

    return url;
  }

  /**
   * Get a frame URL by number
   */
  getFrame(frameNumber: number): string | undefined {
    return this.frames.get(frameNumber)?.url;
  }

  /**
   * Get the current frame (most recent)
   */
  getCurrentFrame(): string | undefined {
    if (this.frames.size === 0) return undefined;
    
    const latestFrameNumber = Math.max(...this.frames.keys());
    return this.frames.get(latestFrameNumber)?.url;
  }

  /**
   * Schedule cleanup of old frames
   */
  private scheduleCleanup(): void {
    // Clear existing timer
    if (this.cleanupTimer) {
      clearTimeout(this.cleanupTimer);
    }

    // Schedule new cleanup
    this.cleanupTimer = setTimeout(() => {
      this.cleanupOldFrames();
    }, this.cleanupDelay);
  }

  /**
   * Clean up old frames beyond the max limit
   */
  private cleanupOldFrames(): void {
    if (this.frames.size <= this.maxFrames) return;

    // Get frame numbers sorted in ascending order
    const frameNumbers = Array.from(this.frames.keys()).sort((a, b) => a - b);
    
    // Calculate how many frames to remove
    const framesToRemove = this.frames.size - this.maxFrames;

    // Remove oldest frames
    for (let i = 0; i < framesToRemove; i++) {
      const frameNumber = frameNumbers[i];
      const frame = this.frames.get(frameNumber);
      
      if (frame) {
        // Only revoke if the frame is old enough
        const age = Date.now() - frame.timestamp;
        if (age > this.cleanupDelay) {
          try {
            URL.revokeObjectURL(frame.url);
          } catch (error) {
            console.warn(`Failed to revoke blob URL for frame ${frameNumber}:`, error);
          }
          this.frames.delete(frameNumber);
        }
      }
    }
  }

  /**
   * Get frame statistics
   */
  getStats() {
    return {
      frameCount: this.frames.size,
      oldestFrame: this.frames.size > 0 ? Math.min(...this.frames.keys()) : null,
      newestFrame: this.frames.size > 0 ? Math.max(...this.frames.keys()) : null,
    };
  }

  /**
   * Clean up all frames
   */
  cleanup(): void {
    if (this.cleanupTimer) {
      clearTimeout(this.cleanupTimer);
    }

    for (const [frameNumber, frame] of this.frames) {
      try {
        URL.revokeObjectURL(frame.url);
      } catch (error) {
        console.warn(`Failed to revoke blob URL for frame ${frameNumber}:`, error);
      }
    }

    this.frames.clear();
  }
}