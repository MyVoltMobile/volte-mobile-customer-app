import { useCallback, useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ShellScreen } from '@/components/shell/shell-screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { authenticatedCustomerFetch, customerApiBaseUrl } from '@/lib/customer/customer-api';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

type PartnerBenefit = { name: string; city: string; country: string; partnerBenefit: string };

function isPartnerBenefit(value: unknown): value is PartnerBenefit {
  if (!value || typeof value !== 'object') return false;
  const { name, city, country, partnerBenefit } = value as Partial<PartnerBenefit>;
  return typeof name === 'string' && typeof city === 'string' &&
    typeof country === 'string' && typeof partnerBenefit === 'string' && Boolean(partnerBenefit.trim());
}

type PointsEntry = { id: string; points: number; description: string; created_at: string };
type IconsMediaOffer = {
  name: string;
  discountPercent: number;
  eligiblePurchases: string;
  earningTerms: string;
  redemptionTerms: string;
};

type PointsSummary = { balance: string; activity: PointsEntry[]; partnerEmployeeEligible?: boolean | null; iconsMediaOffer?: IconsMediaOffer | null };

function RewardsPass() {
  const [pass, setPass] = useState<{ code: string; qrSvg: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!pass) return;
    const timeout = setTimeout(() => setPass(null), Math.max(0, Date.parse(pass.expiresAt) - Date.now()));
    return () => clearTimeout(timeout);
  }, [pass]);

  async function show() {
    setBusy(true);
    setMessage('');
    try {
      const response = await authenticatedCustomerFetch('/api/public/reward-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'issue' }),
      });
      const result = await response.json();
      if (!response.ok || !/^[A-F0-9]{24}$/.test(result.code) ||
          typeof result.qrSvg !== 'string' || !(Date.parse(result.expiresAt) > Date.now())) throw new Error();
      setPass(result);
    } catch {
      setMessage('Could not open your Rewards Pass. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Rewards Pass</Text>
        <Button label={pass ? 'Hide Rewards Pass' : 'Show Rewards Pass'} disabled={busy}
          onPress={() => pass ? setPass(null) : void show()} />
        {pass && <>
          <Image accessibilityLabel="Rewards Pass QR code" cachePolicy="none" contentFit="contain"
            source={{ uri: 'data:image/svg+xml;base64,' + btoa(pass.qrSvg) }}
            style={{ width: 200, height: 200, alignSelf: 'center' }} />
          <Text selectable style={styles.partnerName}>{pass.code.match(/.{4}/g)?.join(' ')}</Text>
          <Text style={styles.body}>Show this code to the cashier. It expires in five minutes.</Text>
        </>}
        {!!message && <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text>}
      </View>
    </Card>
  );
}

function PointsCard() {
  const [summary, setSummary] = useState<PointsSummary | null>(null);
  const [failed, setFailed] = useState(false);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setSummary(null);
    setFailed(false);
    void authenticatedCustomerFetch('/api/public/customer-rewards', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (typeof result.balance !== 'string' || !/^-?\d+$/.test(result.balance) ||
            !Array.isArray(result.activity)) throw new Error();
        if (!controller.signal.aborted) setSummary(result);
      }).catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []));

  return (
    <Card>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Points balance</Text>
        {summary ? (
          <>
            <Text style={styles.balance}>{summary.balance} points</Text>
            {summary.partnerEmployeeEligible === true && (
              <Text style={styles.partnerName}>Partner employee verified</Text>
            )}
            {summary.iconsMediaOffer && (
              <View style={styles.benefit}>
                <Text accessibilityRole="header" style={styles.heading}>{summary.iconsMediaOffer.name}</Text>
                <Text style={styles.partnerName}>{summary.iconsMediaOffer.discountPercent}% off + points</Text>
                <Text style={styles.body}>{summary.iconsMediaOffer.eligiblePurchases}</Text>
                <Text style={styles.body}>{summary.iconsMediaOffer.earningTerms}</Text>
                <Text style={styles.body}>{summary.iconsMediaOffer.redemptionTerms}</Text>
                <Text style={styles.body}>Ask staff to record your rewards when you pay.</Text>
              </View>
            )}
            <Text accessibilityRole="header" style={styles.partnerName}>Recent activity</Text>
            {summary.activity.length === 0 && <Text style={styles.body}>No points activity yet.</Text>}
            {summary.activity.map((entry) => (
              <View key={entry.id} style={styles.benefit}>
                <Text style={styles.partnerName}>{entry.description}</Text>
                <Text style={styles.body}>{entry.points > 0 ? '+' : ''}{entry.points} points · {new Date(entry.created_at).toLocaleDateString()}</Text>
              </View>
            ))}
          </>
        ) : <Text accessibilityLiveRegion="polite" style={styles.body}>
          {failed ? 'Points activity is temporarily unavailable.' : 'Loading your points…'}
        </Text>}
      </View>
    </Card>
  );
}

export default function RewardsScreen() {
  const router = useRouter();
  const [benefits, setBenefits] = useState<PartnerBenefit[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoadState('loading');
    async function load() {
      try {
        const response = await fetch(customerApiBaseUrl() + '/api/public/destination-guide-listings', {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (!Array.isArray(result.listings)) throw new Error();
        if (!controller.signal.aborted) {
          setBenefits(result.listings.filter(isPartnerBenefit));
          setLoadState('ready');
        }
      } catch {
        if (!controller.signal.aborted) setLoadState('error');
      }
    }
    void load();
    return () => controller.abort();
  }, []));

  return (
    <ShellScreen header={
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.title}>Rewards &amp; Points</Text>
        <Text style={styles.subtitle}>Everyday benefits with participating businesses.</Text>
      </View>
    }>
      <RewardsPass />
      <PointsCard />
      <Card>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Partner benefits</Text>
          {loadState === 'loading' && <Text style={styles.body}>Loading partner benefits…</Text>}
          {loadState === 'error' && <Text style={styles.body}>Partner benefits are temporarily unavailable.</Text>}
          {loadState === 'ready' && (benefits.length ? benefits.map((place, index) => (
            <View key={place.country + place.city + place.name + index} style={styles.benefit}>
              <Text style={styles.partnerName}>{place.name}</Text>
              <Text style={styles.body}>{place.city}, {place.country}</Text>
              <Text style={styles.body}>{place.partnerBenefit}</Text>
            </View>
          )) : <Text style={styles.body}>No partner benefits have been published yet.</Text>)}
        </View>
      </Card>

      <Card>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Your Offers</Text>
          <Text style={styles.body}>View personalized offers from VoLTE Mobile.</Text>
          <Button label="View offers" variant="secondary" onPress={() => router.navigate('/offers')} />
        </View>
      </Card>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: '#17121D',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  title: {
    color: Colors.text.inverse,
    fontSize: Typography.size.display,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: '#E3DAE8',
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
  },
  balance: { color: Colors.brand.secondary, fontSize: Typography.size.display, fontWeight: '800' },
  benefit: { gap: Spacing.xs, borderTopColor: Colors.border.default, borderTopWidth: 1, paddingTop: Spacing.md },
  partnerName: { color: Colors.text.primary, fontSize: Typography.size.body, fontWeight: '700' },
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
