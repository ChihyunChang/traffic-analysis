/**
 * Manages blob URLs with proper cleanup and lifecycle
 */
export class BlobUrlManager {
  private urls: Map<string, { url: string; timeout?: NodeJS.Timeout }> = new Map();
  private defaultCleanupDelay: number;

  constructor(defaultCleanupDelay = 1000) {
    this.defaultCleanupDelay = defaultCleanupDelay;
  }

  /**
   * Create a blob URL and schedule cleanup
   */
  createUrl(blob: Blob, key: string, autoCleanup = false): string {
    // Don't immediately cleanup existing URL - let it be cleaned up by scheduled timeout
    const existingEntry = this.urls.get(key);
    if (existingEntry && existingEntry.timeout) {
      // Let the scheduled cleanup handle it
      console.log(`Blob URL for ${key} will be cleaned up by scheduled timeout`);
    }

    const url = URL.createObjectURL(blob);

    // Store the URL
    this.urls.set(key, { url });

    // Only auto-schedule cleanup if requested
    if (autoCleanup) {
      this.scheduleCleanup(key, this.defaultCleanupDelay);
    }

    return url;
  }

  /**
   * Schedule cleanup for a URL
   */
  scheduleCleanup(key: string, delay?: number): void {
    const entry = this.urls.get(key);
    if (!entry) return;

    // Clear any existing timeout
    if (entry.timeout) {
      clearTimeout(entry.timeout);
    }

    // Schedule new cleanup
    const cleanupDelay = delay ?? this.defaultCleanupDelay;
    entry.timeout = setTimeout(() => {
      this.revokeUrl(key);
    }, cleanupDelay);
  }

  /**
   * Revoke a URL immediately
   */
  revokeUrl(key: string): void {
    const entry = this.urls.get(key);
    if (!entry) return;

    // Clear timeout if exists
    if (entry.timeout) {
      clearTimeout(entry.timeout);
    }

    // Revoke the URL safely
    try {
      URL.revokeObjectURL(entry.url);
    } catch (error) {
      console.warn(`Failed to revoke blob URL for ${key}:`, error);
    }
    
    this.urls.delete(key);
  }

  /**
   * Get a URL by key
   */
  getUrl(key: string): string | undefined {
    return this.urls.get(key)?.url;
  }

  /**
   * Cleanup all URLs
   */
  cleanup(): void {
    for (const [key] of this.urls) {
      this.revokeUrl(key);
    }
    this.urls.clear();
  }

  /**
   * Get the number of managed URLs
   */
  get size(): number {
    return this.urls.size;
  }
}