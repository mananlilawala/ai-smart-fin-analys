import { useState, useEffect } from 'react';

export function useMediaQuery(query: string): boolean {
  const getMatches = (mediaQueryString: string): boolean => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(mediaQueryString).matches;
    }
    return false;
  };

  const [matches, setMatches] = useState<boolean>(() => getMatches(query));

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const matchMedia = window.matchMedia(query);
    const handleChange = () => setMatches(matchMedia.matches);

    // Initial check
    handleChange();

    if (matchMedia.addEventListener) {
      matchMedia.addEventListener('change', handleChange);
    } else {
      // Fallback for older browsers
      matchMedia.addListener(handleChange);
    }

    return () => {
      if (matchMedia.removeEventListener) {
        matchMedia.removeEventListener('change', handleChange);
      } else {
        matchMedia.removeListener(handleChange);
      }
    };
  }, [query]);

  return matches;
}
