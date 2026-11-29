import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';

import { ShellScreen } from '@/components/shell/shell-screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getCustomerEsims } from '@/lib/customer/customer-esims';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

const categories = ['Attractions', 'Restaurants', 'Hotels and stays'] as const;

function countryName(code: string) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export default function DestinationGuide() {
  const router = useRouter();
  const [countries, setCountries] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [mapError, setMapError] = useState(false);

  useFocusEffect(useCallback(() => {
    let current = true;
    setState('loading');
    setMapError(false);
    void getCustomerEsims().then((esims) => {
      if (!current) return;
      const codes = esims.flatMap((esim) => esim.countryCodes)
        .map((code) => code.toUpperCase())
        .filter((code) => /^[A-Z]{2}$/.test(code));
      const available = [...new Set(codes)];
      setCountries(available);
      setSelected((previous) => previous && available.includes(previous)
        ? previous
        : available.length === 1 ? available[0] : undefined);
      setState('ready');
    }).catch(() => {
      if (current) setState('error');
    });
    return () => { current = false; };
  }, [retry]));

  async function openMap(category: string, code: string) {
    setMapError(false);
    const query = encodeURIComponent(category + ' in ' + countryName(code));
    try {
      await Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + query);
    } catch {
      setMapError(true);
    }
  }

  return (
    <ShellScreen header={
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.title}>Destination Guide</Text>
        <Text style={styles.subtitle}>Explore the countries covered by your eSIMs.</Text>
      </View>
    }>
      {state === 'loading' && <ActivityIndicator accessibilityLabel="Loading eSIM destinations" />}
      {state === 'error' && (
        <Card>
          <View style={styles.section}>
            <Text style={styles.body}>Your eSIM destinations could not be loaded.</Text>
            <Button label="Try again" onPress={() => setRetry((count) => count + 1)} />
          </View>
        </Card>
      )}
      {state === 'ready' && countries.length === 0 && (
        <Card>
          <View style={styles.section}>
            <Text style={styles.body}>There are no country details available for your eSIMs yet.</Text>
            <Button label="Open Global eSIM" variant="secondary" onPress={() => router.navigate('/esim')} />
          </View>
        </Card>
      )}
      {state === 'ready' && countries.length > 1 && (
        <Card>
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>Choose a destination</Text>
            {countries.map((code) => (
              <Button key={code} label={countryName(code)}
                variant={code === selected ? 'primary' : 'secondary'}
                onPress={() => { setSelected(code); setMapError(false); }} />
            ))}
          </View>
        </Card>
      )}
      {state === 'ready' && selected && (
        <Card>
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>{countryName(selected)}</Text>
            <Text style={styles.body}>Open Google Maps to browse places by category.</Text>
            {categories.map((category) => (
              <Button key={category} label={category} variant="secondary"
                onPress={() => void openMap(category, selected)} />
            ))}
            {mapError && <Text accessibilityLiveRegion="polite" style={styles.body}>Google Maps could not be opened.</Text>}
          </View>
        </Card>
      )}
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#17121D', padding: Spacing.xl, borderRadius: Radius.xl, gap: Spacing.sm },
  title: { color: Colors.text.inverse, fontSize: Typography.size.display, fontWeight: '800' },
  subtitle: { color: '#E3DAE8', fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
