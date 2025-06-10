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
    console.error('Failed to convert extracted frame:', error);
  }

  return null;
}