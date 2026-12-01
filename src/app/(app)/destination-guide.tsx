import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { WebView } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';

import { ShellScreen } from '@/components/shell/shell-screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { esimDestinationCodes, getCustomerEsims } from '@/lib/customer/customer-esims';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

const guideUrl = 'https://portal.voltemobile.com/customer/destination-guide';

const coverNames: Record<string, string> = { US: 'United States', JP: 'Japan', CN: 'China' };

const destinationCovers: Readonly<Record<string, number>> = {
  US: require('../../../assets/images/destination-us.jpg'),
  JP: require('../../../assets/images/destination-jp.jpg'),
  CN: require('../../../assets/images/destination-cn.jpg'),
};

function countryName(code: string) {
  if (coverNames[code]) return coverNames[code];
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export default function DestinationGuide() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { esimId } = useLocalSearchParams<{ esimId?: string }>();
  const [countries, setCountries] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [mapError, setMapError] = useState(false);
  const [open, setOpen] = useState(false);
  const [mapAttempt, setMapAttempt] = useState(0);
  const params = new URLSearchParams();
  if (selected) params.set('country', selected);
  if (Platform.OS !== 'web') {
    params.set('embed', '1');
    params.set('nativeHeader', '1');
  }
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

  const cover = state === 'ready' && selected ? destinationCovers[selected] : undefined;

  return (
    <ShellScreen appearance="dark-edge">
      <View style={[styles.hero, { minHeight: Math.max(420, height - insets.top - insets.bottom - 78) }]}>
        {!open && <StatusBar style="light" />}
        {cover !== undefined && (
          <Image source={cover}
            style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        )}
        <View pointerEvents="none" style={styles.coverShade} />
        <Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.back}
          onPress={() => router.canGoBack() ? router.back() : router.navigate('/esim')}>
          <Text style={styles.backLabel}>‹  Back</Text>
        </Pressable>
        <View style={styles.coverCopy}>
          <Text style={styles.subtitle}>Destination Guide</Text>
          <Text accessibilityRole="header" style={styles.title}>{state === 'ready' && selected ? countryName(selected) : 'Where are you headed?'}</Text>
          <Text style={styles.subtitle}>{state === 'ready' && selected ? 'Covered by your eSIM' : 'Explore countries covered by your eSIMs.'}</Text>
          {state === 'ready' && selected && <Pressable accessibilityRole="button" style={styles.explore} onPress={() => void openGuide()}>
            <Text style={styles.exploreLabel}>Explore destination</Text>
            <Text accessible={false} style={styles.backLabel}>›</Text>
          </Pressable>}
        </View>
        {state === 'ready' && selected && (
          <View style={styles.countryBadge}>
            <Text style={styles.exploreLabel}>{countryName(selected)}</Text>
            <Text accessible={false} style={styles.backLabel}>✓</Text>
          </View>
        )}
      </View>
      <View style={styles.controls}>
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
      {state === 'ready' && !esimId && countries.length === 0 && (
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
      {mapError && !open && selected && <Text accessibilityLiveRegion="polite" style={styles.body}>The guide could not be opened.</Text>}
      </View>
      {Platform.OS !== 'web' && open && (
        <Modal visible animationType="slide" onRequestClose={() => setOpen(false)}>
          <SafeAreaView style={styles.modal}>
            <StatusBar style="dark" />
            <View style={styles.modalHeader}>
              <Text accessibilityRole="header" style={styles.modalTitle}>{selected ? countryName(selected) : 'Destination Explorer'}</Text>
              <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.done}>
                <Text style={styles.doneLabel}>Done</Text>
              </Pressable>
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
  modal: { flex: 1, backgroundColor: '#F8EDF3' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, gap: 12 },
  modalTitle: { flexShrink: 1, color: '#151217', fontSize: 24, fontWeight: '700' },
  done: { minHeight: 44, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  doneLabel: { color: Colors.brand.secondary, fontWeight: '700', fontSize: 16 },
  modalBar: { padding: Spacing.md, gap: Spacing.sm },
  controls: { padding: Spacing.lg, gap: Spacing.md },
  coverCopy: { justifyContent: 'center', flex: 1, padding: Spacing.lg, gap: Spacing.md, alignItems: 'center' },
  hero: { backgroundColor: '#151217', paddingHorizontal: 18, paddingBottom: 14 },
  coverShade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#10172155' },
  back: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44, paddingHorizontal: 4 },
  backLabel: { color: '#FFF', fontSize: 17 },
  explore: { minHeight: 50, width: '100%', maxWidth: 360, borderWidth: 1.5, borderColor: '#FFF', borderRadius: 28,
    paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: '#15121730' },
  exploreLabel: { color: '#FFF', fontWeight: '700', fontSize: 16, flexShrink: 1 },
  countryBadge: { minHeight: 48, backgroundColor: '#15121765', borderColor: '#FFFFFF88', borderWidth: 1, borderRadius: 25,
    paddingHorizontal: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  title: { color: Colors.text.inverse, fontSize: 36, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#E3DAE8', fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body, textAlign: 'center' },
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
