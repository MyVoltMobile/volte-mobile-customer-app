import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';

import { ShellScreen } from '@/components/shell/shell-screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { esimDestinationCodes, getCustomerEsims } from '@/lib/customer/customer-esims';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

const guideUrl = 'https://portal.voltemobile.com/customer/destination-guide';

function countryName(code: string) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export default function DestinationGuide() {
  const router = useRouter();
  const { esimId } = useLocalSearchParams<{ esimId?: string }>();
  const [planName, setPlanName] = useState<string | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [mapError, setMapError] = useState(false);
  const [open, setOpen] = useState(false);
  const [mapAttempt, setMapAttempt] = useState(0);
  const params = new URLSearchParams();
  if (selected) params.set('country', selected);
  if (Platform.OS !== 'web') params.set('embed', '1');
  const query = params.toString();
  const url = query ? guideUrl + '?' + query : guideUrl;

  useFocusEffect(useCallback(() => {
    let current = true;
    setState('loading');
    setMapError(false);
    void getCustomerEsims().then((esims) => {
      if (!current) return;
      const matchingPlan = esimId ? esims.find((esim) => esim.id === esimId) : undefined;
      const plans = esimId ? (matchingPlan ? [matchingPlan] : []) : esims;
      const available = [...new Set(plans.flatMap(esimDestinationCodes))];
      setPlanName(matchingPlan?.planName ?? null);
      setCountries(available);
      const tripCode = matchingPlan?.tripDestinationCode;
      setSelected(tripCode && available.includes(tripCode)
        ? tripCode
        : available.length === 1 ? available[0] : undefined);
      setState('ready');
    }).catch(() => {
      if (current) setState('error');
    });
    return () => { current = false; };
  }, [esimId, retry]));

  async function openGuide() {
    setMapError(false);
    if (Platform.OS !== 'web') {
      setOpen(true);
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      setMapError(true);
    }
  }

  return (
    <ShellScreen header={
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.title}>Destination Guide</Text>
        <Text style={styles.subtitle}>{state === 'ready' && planName ? planName : 'Explore the countries covered by your eSIMs.'}</Text>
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
            <Text style={styles.body}>{esimId ? 'This eSIM has no available destination details.' : 'There are no country details available for your eSIMs yet.'}</Text>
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
      {state === 'ready' && (selected || (!esimId && countries.length === 0)) && (
        <Card>
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>
              {selected ? countryName(selected) : 'Browse a city'}
            </Text>
            <Text style={styles.body}>Find attractions, restaurants and stays on the VoLTE Mobile map.</Text>
            <Button label="Explore destination" onPress={() => void openGuide()} />
            {mapError && !open && <Text accessibilityLiveRegion="polite" style={styles.body}>The guide could not be opened.</Text>}
          </View>
        </Card>
      )}
      {Platform.OS !== 'web' && open && (
        <Modal visible animationType="slide" onRequestClose={() => setOpen(false)}>
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalBar}>
              <Button variant="secondary" label="Done" onPress={() => setOpen(false)} />
            </View>
            {mapError ? (
              <View style={styles.modalBar}>
                <Text accessibilityLiveRegion="polite" style={styles.body}>The guide could not be loaded.</Text>
                <Button label="Try again" onPress={() => { setMapError(false); setMapAttempt((value) => value + 1); }} />
              </View>
            ) : (
              <WebView
                key={mapAttempt}
                source={{ uri: url }}
                originWhitelist={['*']}
                onShouldStartLoadWithRequest={(request) =>
                  request.url === guideUrl || request.url.startsWith(guideUrl + '?')}
                javaScriptCanOpenWindowsAutomatically={false}
                setSupportMultipleWindows={false}
                startInLoadingState
                onError={() => setMapError(true)}
                onHttpError={({ nativeEvent }) => { if (nativeEvent.url === url) setMapError(true); }}
              />
            )}
          </SafeAreaView>
        </Modal>
      )}
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  modal: { flex: 1, backgroundColor: Colors.background.surface },
  modalBar: { padding: Spacing.md, gap: Spacing.sm },
  hero: { backgroundColor: '#17121D', padding: Spacing.xl, borderRadius: Radius.xl, gap: Spacing.sm },
  title: { color: Colors.text.inverse, fontSize: Typography.size.display, fontWeight: '800' },
  subtitle: { color: '#E3DAE8', fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
