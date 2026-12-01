import { useCallback, useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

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

function RewardsPass({ open, close }: { open: boolean; close: () => void }) {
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
    <Modal visible={open} animationType="slide" onRequestClose={() => { setPass(null); close(); }}>
        <SafeAreaView style={styles.passScreen}>
          <ScrollView contentContainerStyle={styles.passLayout}>
            <Text accessibilityRole="header" style={styles.passTitle}>Your Rewards Pass</Text>
            {!pass && <>
              <View style={styles.passArt} importantForAccessibility="no-hide-descendants">
                <View style={styles.passBack} />
                <View style={styles.passFront}>
                  <Text style={styles.passTitle}>VoLTE Rewards</Text>
                  <Text style={styles.walletLabel}>MEMBER PASS</Text>
                </View>
              </View>
              <Text style={styles.walletLabel}>Show this pass at checkout.</Text>
              <Button variant="secondary" label={busy ? 'Opening pass…' : 'Show pass'} disabled={busy}
                onPress={() => void show()} />
              {!!message && <Text accessibilityLiveRegion="polite" style={styles.walletLabel}>{message}</Text>}
            </>}
            {pass &&             <Card>
              {pass && <View style={styles.section}>
                <Image accessibilityLabel="Rewards Pass QR code" cachePolicy="none" contentFit="contain"
                  source={{ uri: 'data:image/svg+xml;base64,' + btoa(pass.qrSvg) }}
                  style={{ width: 200, height: 200, alignSelf: 'center' }} />
                <Text selectable style={styles.partnerName}>{pass.code.match(/.{4}/g)?.join(' ')}</Text>
                <Text style={styles.body}>Show this code to the cashier. Expires at {new Date(pass.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.</Text>
              </View>}
            </Card>}
            <Button label="Done" disabled={busy} onPress={() => { setPass(null); close(); }} />
          </ScrollView>
        </SafeAreaView>
    </Modal>
  );
}

function PointsCard() {
  const [summary, setSummary] = useState<PointsSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(true);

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

  const offer = summary?.iconsMediaOffer;
  const points = Number(summary?.balance);
  const progress = Math.min(100, Math.max(0, points));

  return (
    <View style={styles.section}>
      <View style={styles.wallet}>
        <Text style={styles.walletLabel}>Points balance</Text>
        {summary && <Text style={styles.balance}>{summary.balance} points</Text>}
        {summary && offer && <>
          <View accessibilityRole="progressbar" accessibilityLabel="Points toward redemption"
            accessibilityValue={{ min: 0, max: 100, now: progress }} style={styles.track}>
            <View style={[styles.progress, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.walletLabel}>{progress} of 100 points toward redemption</Text>
        </>}
        {!summary && <Text accessibilityLiveRegion="polite" style={styles.walletLabel}>
          {failed ? 'Points activity is temporarily unavailable.' : 'Loading your points…'}
        </Text>}
      </View>
      <View style={styles.shortcuts}>
        <Button label="Pass" variant="secondary" onPress={() => setPassOpen(true)} />
        {offer && <Button label="Benefits" variant="secondary" onPress={() => setTermsOpen(true)} />}
        <Button label={activityOpen ? 'Hide activity' : 'Activity'} variant="secondary" onPress={() => setActivityOpen((shown) => !shown)} />
      </View>
      <RewardsPass open={passOpen} close={() => setPassOpen(false)} />
      <Card>
      <View style={styles.section}>
        {summary ? (
          <>
            {summary.partnerEmployeeEligible === true && (
              <Text style={styles.partnerName}>Partner employee verified</Text>
            )}
            {summary.iconsMediaOffer && (
              <View style={styles.benefit}>
                <Text accessibilityRole="header" style={styles.heading}>{summary.iconsMediaOffer.name}</Text>
                <Text style={styles.partnerName}>{summary.iconsMediaOffer.discountPercent}% off + points</Text>
                <Button label="How it works" variant="secondary" onPress={() => setTermsOpen(true)} />
              </View>
            )}
            {activityOpen && <>
            <Text accessibilityRole="header" style={styles.partnerName}>Recent activity</Text>
            {summary.activity.length === 0 && <Text style={styles.body}>No points activity yet.</Text>}
            {summary.activity.map((entry) => (
              <View key={entry.id} style={styles.benefit}>
                <Text style={styles.partnerName}>{entry.description}</Text>
                <Text style={styles.body}>{entry.points > 0 ? '+' : ''}{entry.points} points · {new Date(entry.created_at).toLocaleDateString()}</Text>
              </View>
            ))}
            </>}
          </>
        ) : null}
      </View>
      </Card>
      <Modal visible={termsOpen && Boolean(offer)} animationType="slide" onRequestClose={() => setTermsOpen(false)}>
        <SafeAreaView style={styles.passScreen}>
          <ScrollView contentContainerStyle={styles.passLayout}>
            <Text accessibilityRole="header" style={styles.passTitle}>{offer?.name}</Text>
            {offer && <Card><View style={styles.section}>
              <Text style={styles.heading}>{offer.discountPercent}% off + points</Text>
              <Text style={styles.body}>{offer.eligiblePurchases}</Text>
              <Text style={styles.body}>{offer.earningTerms}</Text>
              <Text style={styles.body}>{offer.redemptionTerms}</Text>
              <Text style={styles.body}>Ask staff to record your rewards when you pay.</Text>
            </View></Card>}
            <Button label="Done" onPress={() => setTermsOpen(false)} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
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
    <ShellScreen title="Rewards">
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
  wallet: { padding: Spacing.xl, gap: Spacing.sm, borderRadius: Radius.xl, backgroundColor: Colors.brand.secondary },
  walletLabel: { color: '#FFF', fontSize: 14 },
  balance: { color: '#FFF', fontSize: 32, fontWeight: '600' },
  track: { height: 7, borderRadius: 4, backgroundColor: '#FFFFFF55', overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: '#FFF', borderRadius: 4 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  passArt: { alignItems: 'center', justifyContent: 'center', height: 228 },
  passBack: { position: 'absolute', width: '76%', height: 138, borderRadius: 16, backgroundColor: '#FFF', transform: [{ rotate: '-11deg' }] },
  passFront: { width: '80%', height: 138, borderRadius: 16, padding: 18, justifyContent: 'center', gap: 8, backgroundColor: Colors.brand.secondary, transform: [{ rotate: '8deg' }] },
  passScreen: { flex: 1, backgroundColor: '#151217' },
  passLayout: { padding: Spacing.lg, gap: Spacing.lg },
  passTitle: { color: '#FFF', fontSize: 24, fontWeight: '600' },
  benefit: { gap: Spacing.xs, borderTopColor: Colors.border.default, borderTopWidth: 1, paddingTop: Spacing.md },
  partnerName: { color: Colors.text.primary, fontSize: Typography.size.body, fontWeight: '700' },
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
