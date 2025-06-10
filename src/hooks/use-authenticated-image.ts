import { useEffect, useState } from 'react';

export type ImageStatus = 'loading' | 'loaded' | 'failed';

export function useAuthenticatedImage(url: string): [HTMLImageElement | undefined, ImageStatus] {
  const [image, setImage] = useState<HTMLImageElement | undefined>();
  const [status, setStatus] = useState<ImageStatus>('loading');

  useEffect(() => {
    if (!url) {
      setStatus('failed');
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    // Get auth token from localStorage
    const token = localStorage.getItem('token');
    
    // Create a function to load image with auth
    const loadImageWithAuth = async () => {
      try {
        setStatus('loading');
        
        // Fetch the image with auth headers
        const response = await fetch(url, {
          headers: {
            'Authorization': token ? `Token ${token}` : '',
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status}`);
        }

        // Convert to blob and create object URL
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        
        // Load the object URL into image
        img.onload = () => {
          setImage(img);
          setStatus('loaded');
        };
        
        img.onerror = () => {
          console.error('Image load error:', url);
          setStatus('failed');
          URL.revokeObjectURL(objectUrl);
        };
        
        img.src = objectUrl;
      } catch (error) {
        console.error('Failed to load authenticated image:', error);
        setStatus('failed');
      }
    };

    loadImageWithAuth();

    // Cleanup
    return () => {
      if (img.src && img.src.startsWith('blob:')) {
        URL.revokeObjectURL(img.src);
      }
    };
  }, [url]);

  return [image, status];
}