import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { ImageSource } from 'expo-image';
import { customerApiBaseUrl } from '@/lib/customer/customer-api';

const defaultHero = require('../../../assets/images/esim-travel-hero.jpg');

export function useEsimHero(fallback: ImageSource | number = defaultHero) {
  const [heroUrl, setHeroUrl] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    void fetch(customerApiBaseUrl() + '/api/public/app-esim-hero-image', {
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) return;
      const { imageUrl } = await response.json();
      if (controller.signal.aborted) return;
      setHeroUrl(typeof imageUrl === 'string' && imageUrl.startsWith('https://') ? imageUrl : null);
    }).catch(() => {
      // Keep the bundled hero when branding is unavailable.
    }).finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []));

  return {
    source: heroUrl ? { uri: heroUrl } : fallback,
    onError: () => setHeroUrl(null),
  };
}
