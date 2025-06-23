import { handleError } from '@/lib/errors/error-handler';

/**
 * Convert a base64 data URL to a File object
 */
export async function dataURLToFile(dataURL: string, fileName: string): Promise<File> {
  const response = await fetch(dataURL);
  const blob = await response.blob();
  return new File([blob], fileName, { type: blob.type });
}

/**
 * Extract base64 data from a data URL
 */
export function extractBase64(dataURL: string): string {
  const base64Index = dataURL.indexOf('base64,');
  if (base64Index === -1) {
    throw new Error('Invalid data URL: missing base64 prefix');
  }
  return dataURL.substring(base64Index + 7);
}

/**
 * Convert extracted frame data to File
 */
export async function convertExtractedFrameToFile(extractedFrame: string | null): Promise<File | null> {
  if (!extractedFrame) return null;

  try {
    // Parse the extracted frame JSON
    const frameData = JSON.parse(extractedFrame);
    
    if (frameData.imageDataUrl) {
      const fileName = frameData.filename || 'frame.jpg';
      return await dataURLToFile(frameData.imageDataUrl, fileName);
    }
  } catch (error) {
    handleError(error, {
      action: 'convert',
      resource: 'extracted_frame',
      details: { functionName: 'convertExtractedFrameToFile' }
    }, {
      showNotification: false, // Don't show notification for this utility function
    });
  }

  return null;
}

/**
 * Construct full URL for recipe frame images
 * Handles both relative paths (e.g., "recipes/123/123.jpg") and absolute URLs
 * @param framePath - The frame path returned from the API
 * @returns The full URL to access the image
 */
export function constructRecipeFrameUrl(framePath: string | null | undefined): string {
  if (!framePath) return '';
  
  // If it's a data URL, return as-is
  if (framePath.startsWith('data:')) {
    return framePath;
  }
  
  // If it's already a full URL (http/https), return as-is
  if (framePath.startsWith('http://') || framePath.startsWith('https://')) {
    return framePath;
  }
  
  // If it's an absolute path starting with /, return as-is (will use current domain)
  if (framePath.startsWith('/')) {
    return framePath;
  }
  
  // For relative paths like "recipes/123/123.jpg", prepend the images API endpoint
  // The backend serves images at /api/v1/images/
  return `/api/v1/images/${framePath}`;
}