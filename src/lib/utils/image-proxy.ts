/**
 * Convert image URL to proxied URL if needed
 */
export function getProxiedImageUrl(imageUrl: string): string {
  if (!imageUrl) return '';
  
  // If it's already a relative URL, return as-is
  if (!imageUrl.startsWith('http')) {
    return imageUrl;
  }
  
  // Check if the URL is from our backend
  const backendUrl = import.meta.env.VITE_API_BASE_URL || '';
  if (imageUrl.startsWith(backendUrl)) {
    // Extract the path after the backend URL
    const path = imageUrl.substring(backendUrl.length);
    
    // Check if it's an image endpoint
    if (path.includes('/winedge-v/api/v1/images')) {
      // Convert to proxy path
      const imagePath = path.replace('/winedge-v/api/v1/images', '/api/v1/images');
      console.log('Proxying image:', imageUrl, '->', imagePath);
      return imagePath;
    }
  }
  
  // Return original URL if no proxy needed
  return imageUrl;
}