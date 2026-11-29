import { useEffect, useState } from 'react';
import { customerApiBaseUrl } from '@/lib/customer/customer-api';

export function useEsimHero() {
  const [heroUrl, setHeroUrl] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    void fetch(customerApiBaseUrl() + '/api/public/app-esim-hero-image', {
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) return;
      const { imageUrl } = await response.json();
      if (!controller.signal.aborted && typeof imageUrl === 'string' && imageUrl.startsWith('https://')) {
        setHeroUrl(imageUrl);
      }
    }).catch(() => {
      // Keep the bundled hero when branding is unavailable.
    }).finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return {
    source: heroUrl ? { uri: heroUrl } : require('../../../assets/images/esim-travel-hero.jpg'),
    onError: () => setHeroUrl(null),
  };
}
