import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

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

type PointsSummary = { store?:{welcome?:number;balance:number;threshold:number}|null; balance: string; activity: PointsEntry[]; partnerEmployeeEligible?: boolean | null; iconsMediaOffer?: IconsMediaOffer | null };

function RewardsWordmark({ dark = false }: { dark?: boolean }) {
  return <Text style={[styles.wordmark, dark && styles.white]}><Text style={styles.brand}>VoLTE</Text> Mobile</Text>;
}

function CardArcs() {
  return <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.arcs}>
    <View style={styles.arcOuter} /><View style={styles.arcInner} />
  </View>;
}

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
          {open && <StatusBar style="light" />}
          <ScrollView contentContainerStyle={styles.passLayout}>
            <View style={styles.inline}>
              <RewardsWordmark dark />
              <Pressable accessibilityRole="button" accessibilityLabel="Close Rewards Pass" disabled={busy}
                onPress={() => { setPass(null); close(); }} style={styles.closeControl}>
                <Text style={styles.white}>×</Text>
              </Pressable>
            </View>
            {!pass && <>
              <View style={styles.passArt} importantForAccessibility="no-hide-descendants">
                <View style={styles.passBack} />
                <View style={styles.passFront}>
                  <CardArcs />
                  <Text style={styles.passTitle}>VoLTE Rewards</Text>
                  <Text style={styles.memberLabel}>MEMBER PASS</Text>
                </View>
              </View>
              <View style={styles.passCopy}>
                <Text accessibilityRole="header" style={[styles.passTitle, styles.center]}>Your Rewards Pass</Text>
                <Text style={styles.passSubtitle}>Show this pass at checkout</Text>
              </View>
              <Button variant="secondary" label={busy ? 'Opening pass…' : 'Show pass'} disabled={busy}
                onPress={() => void show()} />
              {!!message && <Text accessibilityLiveRegion="polite" style={styles.walletLabel}>{message}</Text>}
            </>}
            {pass && <Card>
              <View style={styles.section}>
                <Image accessibilityLabel="Rewards Pass QR code" cachePolicy="none" contentFit="contain"
                  source={{ uri: 'data:image/svg+xml;base64,' + btoa(pass.qrSvg) }}
                  style={{ width: 200, height: 200, alignSelf: 'center' }} />
                <Text selectable style={styles.partnerName}>{pass.code.match(/.{4}/g)?.join(' ')}</Text>
                <Text style={styles.body}>Show this code to the cashier. Expires at {new Date(pass.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.</Text>
              </View>
            </Card>}
            {pass && <Button label="Done" onPress={() => { setPass(null); close(); }} />}
          </ScrollView>
        </SafeAreaView>
    </Modal>
  );
}

function StoreWallet({store}: {store: NonNullable<PointsSummary['store']>}) {
  const {balance, threshold, welcome} = store;
  const format = (n:number) => n.toLocaleString('en-US');
  const unlocked = balance >= threshold;
  const target = balance < 1000 ? 1000 : threshold;
  const percent = Math.min(100, balance / threshold * 100);
  return (
    <View style={{marginBottom:16,borderRadius:24,overflow:'hidden',backgroundColor:'#191728'}}>
      <View style={{height:4,backgroundColor:'#CE116B'}}/>
      <View style={{padding:20,gap:12}}>
        <View style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8,justifyContent:'space-between'}}>
          <Text style={{color:'#FFB5D7',fontSize:12,letterSpacing:1.6,fontWeight:'800'}}>VoLTE POINTS</Text>
          <Text style={{fontSize:12,fontWeight:'700',color:unlocked?'#99F2D4':'#FAD3E6',paddingHorizontal:11,paddingVertical:6,borderRadius:18,backgroundColor:unlocked?'#11483F':'#43243E'}}>{unlocked?'✓  Ready to use':'Earning points'}</Text>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'white',fontSize:46,letterSpacing:-1.5,fontWeight:'800',fontVariant:['tabular-nums']}}>{format(balance)} <Text style={{fontSize:18,letterSpacing:0,color:'#D9D4E5'}}>pts</Text></Text>
        <Text style={{fontSize:16,color:'#FFFFFF',fontWeight:'600'}}>{unlocked?'Up to J {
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
      {summary?.store && <StoreWallet store={summary.store} />}
      <View style={styles.wallet}>
        <CardArcs />
        <Text style={styles.walletLabel}>Partner points balance</Text>
        {summary && <Text style={styles.balance}>{summary.balance} <Text style={styles.balanceUnit}>pts</Text></Text>}
        {summary && offer && <>
          <View accessibilityRole="progressbar" accessibilityLabel="Points toward redemption"
            accessibilityValue={{ min: 0, max: 100, now: progress }} style={styles.track}>
            <View style={[styles.progress, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.walletLabel}>{progress} of 100 points</Text>
        </>}
        {!summary && <Text accessibilityLiveRegion="polite" style={styles.walletLabel}>
          {failed ? 'Points activity is temporarily unavailable.' : 'Loading your points…'}
        </Text>}
      </View>
      <View style={styles.shortcuts}>
        <Pressable accessibilityRole="button" style={styles.tile} onPress={() => setPassOpen(true)}>
          <Text style={styles.tileLabel}>Pass</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !offer }} disabled={!offer}
          style={styles.tile} onPress={() => setTermsOpen(true)}>
          <Text style={[styles.tileLabel, !offer && styles.disabledLabel]}>Benefits</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: activityOpen }}
          style={styles.tile} onPress={() => setActivityOpen((shown) => !shown)}>
          <Text style={styles.tileLabel}>Activity</Text>
        </Pressable>
      </View>
      <RewardsPass open={passOpen} close={() => setPassOpen(false)} />
      {summary && activityOpen && <View style={styles.activity}>
        <Text accessibilityRole="header" style={styles.heading}>Recent activity</Text>
        {summary.activity.length === 0 && <Text style={styles.body}>No points activity yet.</Text>}
        {summary.activity.map((entry) => (
          <View key={entry.id} style={styles.activityRow}>
            <View style={styles.activityCopy}>
              <Text style={styles.partnerName}>{entry.description}</Text>
              <Text style={styles.date}>{new Date(entry.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>
            <Text style={styles.activityPoints}>{entry.points > 0 ? '+' : ''}{entry.points} pts</Text>
          </View>
        ))}
      </View>}
      <Modal visible={termsOpen && Boolean(offer)} animationType="slide" onRequestClose={() => setTermsOpen(false)}>
        <SafeAreaView style={styles.passScreen}>
          {termsOpen && <StatusBar style="light" />}
          <ScrollView contentContainerStyle={styles.termsLayout}>
            <View style={styles.termsHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setTermsOpen(false)} style={styles.backControl}>
                <Text style={styles.white}>←</Text>
              </Pressable>
              <Text accessibilityRole="header" style={styles.passTitle}>{offer?.name}</Text>
              <Text style={styles.termsSubtitle}>{offer?.discountPercent}% off + points</Text>
            </View>
            {offer && <View style={styles.termsSheet}>
              {[
                ['Eligible purchases', offer.eligiblePurchases],
                ['How to earn points', offer.earningTerms],
                ['How to redeem points', offer.redemptionTerms],
              ].map(([label, value]) => (
                <View key={label} style={styles.termsRow}>
                  <Text accessibilityRole="header" style={styles.partnerName}>{label}</Text>
                  <Text style={styles.body}>{value}</Text>
                </View>
              ))}
              {summary?.partnerEmployeeEligible && <Text style={styles.date}>Partner employee verified</Text>}
              <Pressable accessibilityRole="button" style={styles.done} onPress={() => setTermsOpen(false)}>
                <Text style={styles.doneLabel}>Done</Text>
              </Pressable>
            </View>}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

type PartnerBanner = { id: string; name: string; imageUrl: string };

function isPartnerBanner(value: unknown): value is PartnerBanner {
  if (!value || typeof value !== 'object') return false;
  const banner = value as Partial<PartnerBanner>;
  return typeof banner.id === 'string' && typeof banner.name === 'string' &&
    typeof banner.imageUrl === 'string' && banner.imageUrl.startsWith('https://');
}

function PartnerCarousel() {
  const [partners, setPartners] = useState<PartnerBanner[]>([]);
  const { width } = useWindowDimensions();

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(customerApiBaseUrl() + '/api/public/reward-partner-banners', {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const result = await response.json();
        if (!controller.signal.aborted && Array.isArray(result.partners)) {
          setPartners(result.partners.filter(isPartnerBanner));
        }
      } catch {
        // Rewards remains usable if partner banners cannot be loaded.
      }
    }
    void load();
    return () => controller.abort();
  }, []));

  if (!partners.length) return null;
  const available = Math.max(0, width - 32);
  const cardWidth = Math.min(420, partners.length === 1 ? available : Math.max(0, available - 28));
  return (
    <View style={styles.carousel}>
      <Text accessibilityRole="header" style={styles.heading}>Rewards partners</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={partners.length > 1}
        accessibilityLabel="Browse Rewards partners" decelerationRate="fast"
        snapToInterval={cardWidth + 12} contentContainerStyle={styles.carouselTrack}>
        {partners.map(({ id, name, imageUrl }) => (
          <View key={id} style={[styles.carouselCard, { width: cardWidth }]}>
            <Image source={{ uri: imageUrl }} accessible={false} contentFit="cover" style={styles.carouselImage} />
            <Text style={styles.carouselName}>{name}</Text>
          </View>
        ))}
      </ScrollView>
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
    <ShellScreen appearance="edge">
      <View style={styles.dashboard}>
        <RewardsWordmark />
        <Text accessibilityRole="header" style={styles.dashboardTitle}>Rewards</Text>
        <PointsCard />
        <PartnerCarousel />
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
      </View>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  carousel: { gap: 10, marginVertical: 4 },
  carouselTrack: { gap: 12, paddingBottom: 6 },
  carouselCard: { overflow: 'hidden', borderRadius: 16, backgroundColor: '#151217' },
  carouselImage: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#24212a' },
  carouselName: { paddingHorizontal: 14, paddingVertical: 12, color: '#fff', fontWeight: '700', fontSize: 15 },
  dashboard: { backgroundColor: '#FFF', padding: 16, gap: 12 },
  dashboardTitle: { color: '#151217', fontSize: 28, fontWeight: '700' },
  wordmark: { color: '#151217', fontSize: 18, fontWeight: '700' },
  brand: { color: Colors.brand.secondary },
  white: { color: '#FFF', fontSize: 20 },
  inline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeControl: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  backControl: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  wallet: { padding: 18, gap: 10, borderRadius: 16, overflow: 'hidden', backgroundColor: Colors.brand.secondary },
  arcs: { position: 'absolute', right: -82, bottom: -91, width: 205, height: 205 },
  arcOuter: { position: 'absolute', width: 205, height: 205, borderRadius: 103, borderWidth: 15, borderColor: '#FFFFFF20' },
  arcInner: { position: 'absolute', top: 29, left: 29, width: 147, height: 147, borderRadius: 74, borderWidth: 14, borderColor: '#FFFFFF14' },
  balanceUnit: { fontSize: 24 },
  tile: { flex: 1, minHeight: 62, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: '#F0EDF0', padding: 4 },
  tileLabel: { color: '#151217', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  disabledLabel: { color: '#625B63' },
  activity: { gap: 4, paddingVertical: 8 },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border.default, paddingVertical: 12 },
  activityCopy: { flex: 1, gap: 4 },
  activityPoints: { color: Colors.brand.secondary, fontSize: 15, fontWeight: '700' },
  date: { color: Colors.text.secondary, fontSize: 13 },
  termsLayout: { flexGrow: 1 },
  termsHeader: { padding: 20, gap: 8 },
  termsSubtitle: { color: '#E8E1E8', fontSize: 18 },
  termsSheet: { backgroundColor: '#FFF', flex: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, gap: 14 },
  termsRow: { gap: 6, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border.default },
  done: { backgroundColor: '#151217', minHeight: 48, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 'auto' },
  doneLabel: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  passCopy: { gap: 8, paddingTop: 8 },
  center: { textAlign: 'center' },
  passSubtitle: { color: '#DDD5DD', fontSize: 16, textAlign: 'center' },
  memberLabel: { color: '#FFF', fontSize: 13, letterSpacing: 2 },

  walletLabel: { color: '#FFF', fontSize: 14 },
  balance: { color: '#FFF', fontSize: 44, fontWeight: '700' },
  track: { height: 7, borderRadius: 4, backgroundColor: '#FFFFFF55', overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: '#FFF', borderRadius: 4 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  passArt: { alignItems: 'center', justifyContent: 'center', height: 228 },
  passBack: { position: 'absolute', width: '76%', height: 138, borderRadius: 16, backgroundColor: '#FFF', transform: [{ rotate: '-11deg' }] },
  passFront: { width: '84%', minHeight: 154, overflow: 'hidden', borderRadius: 16, padding: 18, justifyContent: 'center', gap: 8, backgroundColor: Colors.brand.secondary, transform: [{ rotate: '8deg' }] },
  passScreen: { flex: 1, backgroundColor: '#151217' },
  passLayout: { flexGrow: 1, padding: Spacing.lg, justifyContent: 'space-between', gap: Spacing.lg },
  passTitle: { color: '#FFF', fontSize: 24, fontWeight: '600' },
  benefit: { gap: Spacing.xs, borderTopColor: Colors.border.default, borderTopWidth: 1, paddingTop: Spacing.md },
  partnerName: { color: Colors.text.primary, fontSize: Typography.size.body, fontWeight: '700' },
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
+format(Math.floor(balance/100))+' off at checkout':format(target-balance)+(target-balance===1?' point':' points')+(target===1000?' to your first milestone':' to unlock discounts')}</Text>
        <View accessibilityRole="progressbar" accessibilityLabel="Progress towards checkout discounts" accessibilityValue={{min:0,max:threshold,now:Math.min(balance,threshold)}} style={{height:9,backgroundColor:'#433D56',borderRadius:6,marginTop:5}}>
          <View style={{height:9,width:`${percent}%`,borderRadius:6,backgroundColor:unlocked?'#68E6BC':'#F9479D'}}/>
          <View style={{position:'absolute',top:-2,left:'10%',marginLeft:-2,height:13,width:4,borderRadius:2,backgroundColor:'#FFFFFF'}}/>
        </View>
        <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:6}}>
          <Text style={{fontSize:12,color:'#D8D4E7'}}>{balance>=1000?'✓ ':''}1,000 milestone</Text>
          <Text style={{fontSize:12,color:'#D8D4E7'}}>{format(threshold)} unlock</Text>
        </View>
        {welcome===300&&<View style={{borderTopWidth:1,borderColor:'#3D394F',paddingTop:14,flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap'}}>
          <Text style={{fontSize:14,color:'#F6F2FA'}}>Welcome bonus included</Text>
          <Text style={{fontWeight:'700',color:'#FFAAD4'}}>+300 pts</Text>
        </View>}
      </View>
      <View style={{padding:18,backgroundColor:'#F9F1F7',gap:6}}>
        <Text style={{fontSize:15,fontWeight:'700',color:'#991052'}}>Earn 1 point per whole J$1 paid</Text>
        <Text style={{fontSize:14,lineHeight:21,color:'#393446'}}>Shop online or in store with your account. Device deposits and instalments count as you pay.</Text>
        <Text style={{fontSize:14,lineHeight:21,color:'#393446'}}>At 10,000 points, use 100 points for J$1 off eligible online orders or keep saving.</Text>
      </View>
    </View>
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
      {summary?.store&&<View style={[styles.wallet,{marginBottom:14}]}>
        <Text style={styles.walletLabel}>VoLTE Mobile • Store points</Text>
        <Text style={styles.balance}>{summary.store.balance.toLocaleString()} pts</Text>
        <View style={styles.track}><View style={[styles.progress,{width:`${Math.min(100,100*summary.store.balance/summary.store.threshold)}%`}]}/></View>
        {summary.store.welcome===300&&<Text style={styles.walletLabel}>Welcome bonus earned · +300 points</Text>}
        <Text style={styles.walletLabel}>{summary.store.balance>=summary.store.threshold?"J$"+Math.floor(summary.store.balance/100)+" available at eligible JMD checkout":summary.store.balance<1000?"First milestone • 1,000 points":"1,000 reached • "+(summary.store.threshold-summary.store.balance).toLocaleString()+" to unlock"}</Text>
        <Text style={styles.walletLabel}>Earn 1 point per J$1 on paid web eSIM and IPTV plans and posted IPTV renewals. Unlock at 10,000. Redeem 100 points per J$1 on eligible web purchases.</Text>
      </View>}
      <View style={styles.wallet}>
        <CardArcs />
        <Text style={styles.walletLabel}>Partner points balance</Text>
        {summary && <Text style={styles.balance}>{summary.balance} <Text style={styles.balanceUnit}>pts</Text></Text>}
        {summary && offer && <>
          <View accessibilityRole="progressbar" accessibilityLabel="Points toward redemption"
            accessibilityValue={{ min: 0, max: 100, now: progress }} style={styles.track}>
            <View style={[styles.progress, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.walletLabel}>{progress} of 100 points</Text>
        </>}
        {!summary && <Text accessibilityLiveRegion="polite" style={styles.walletLabel}>
          {failed ? 'Points activity is temporarily unavailable.' : 'Loading your points…'}
        </Text>}
      </View>
      <View style={styles.shortcuts}>
        <Pressable accessibilityRole="button" style={styles.tile} onPress={() => setPassOpen(true)}>
          <Text style={styles.tileLabel}>Pass</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !offer }} disabled={!offer}
          style={styles.tile} onPress={() => setTermsOpen(true)}>
          <Text style={[styles.tileLabel, !offer && styles.disabledLabel]}>Benefits</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: activityOpen }}
          style={styles.tile} onPress={() => setActivityOpen((shown) => !shown)}>
          <Text style={styles.tileLabel}>Activity</Text>
        </Pressable>
      </View>
      <RewardsPass open={passOpen} close={() => setPassOpen(false)} />
      {summary && activityOpen && <View style={styles.activity}>
        <Text accessibilityRole="header" style={styles.heading}>Recent activity</Text>
        {summary.activity.length === 0 && <Text style={styles.body}>No points activity yet.</Text>}
        {summary.activity.map((entry) => (
          <View key={entry.id} style={styles.activityRow}>
            <View style={styles.activityCopy}>
              <Text style={styles.partnerName}>{entry.description}</Text>
              <Text style={styles.date}>{new Date(entry.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>
            <Text style={styles.activityPoints}>{entry.points > 0 ? '+' : ''}{entry.points} pts</Text>
          </View>
        ))}
      </View>}
      <Modal visible={termsOpen && Boolean(offer)} animationType="slide" onRequestClose={() => setTermsOpen(false)}>
        <SafeAreaView style={styles.passScreen}>
          {termsOpen && <StatusBar style="light" />}
          <ScrollView contentContainerStyle={styles.termsLayout}>
            <View style={styles.termsHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setTermsOpen(false)} style={styles.backControl}>
                <Text style={styles.white}>←</Text>
              </Pressable>
              <Text accessibilityRole="header" style={styles.passTitle}>{offer?.name}</Text>
              <Text style={styles.termsSubtitle}>{offer?.discountPercent}% off + points</Text>
            </View>
            {offer && <View style={styles.termsSheet}>
              {[
                ['Eligible purchases', offer.eligiblePurchases],
                ['How to earn points', offer.earningTerms],
                ['How to redeem points', offer.redemptionTerms],
              ].map(([label, value]) => (
                <View key={label} style={styles.termsRow}>
                  <Text accessibilityRole="header" style={styles.partnerName}>{label}</Text>
                  <Text style={styles.body}>{value}</Text>
                </View>
              ))}
              {summary?.partnerEmployeeEligible && <Text style={styles.date}>Partner employee verified</Text>}
              <Pressable accessibilityRole="button" style={styles.done} onPress={() => setTermsOpen(false)}>
                <Text style={styles.doneLabel}>Done</Text>
              </Pressable>
            </View>}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

type PartnerBanner = { id: string; name: string; imageUrl: string };

function isPartnerBanner(value: unknown): value is PartnerBanner {
  if (!value || typeof value !== 'object') return false;
  const banner = value as Partial<PartnerBanner>;
  return typeof banner.id === 'string' && typeof banner.name === 'string' &&
    typeof banner.imageUrl === 'string' && banner.imageUrl.startsWith('https://');
}

function PartnerCarousel() {
  const [partners, setPartners] = useState<PartnerBanner[]>([]);
  const { width } = useWindowDimensions();

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(customerApiBaseUrl() + '/api/public/reward-partner-banners', {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const result = await response.json();
        if (!controller.signal.aborted && Array.isArray(result.partners)) {
          setPartners(result.partners.filter(isPartnerBanner));
        }
      } catch {
        // Rewards remains usable if partner banners cannot be loaded.
      }
    }
    void load();
    return () => controller.abort();
  }, []));

  if (!partners.length) return null;
  const available = Math.max(0, width - 32);
  const cardWidth = Math.min(420, partners.length === 1 ? available : Math.max(0, available - 28));
  return (
    <View style={styles.carousel}>
      <Text accessibilityRole="header" style={styles.heading}>Rewards partners</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={partners.length > 1}
        accessibilityLabel="Browse Rewards partners" decelerationRate="fast"
        snapToInterval={cardWidth + 12} contentContainerStyle={styles.carouselTrack}>
        {partners.map(({ id, name, imageUrl }) => (
          <View key={id} style={[styles.carouselCard, { width: cardWidth }]}>
            <Image source={{ uri: imageUrl }} accessible={false} contentFit="cover" style={styles.carouselImage} />
            <Text style={styles.carouselName}>{name}</Text>
          </View>
        ))}
      </ScrollView>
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
    <ShellScreen appearance="edge">
      <View style={styles.dashboard}>
        <RewardsWordmark />
        <Text accessibilityRole="header" style={styles.dashboardTitle}>Rewards</Text>
        <PointsCard />
        <PartnerCarousel />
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
      </View>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  carousel: { gap: 10, marginVertical: 4 },
  carouselTrack: { gap: 12, paddingBottom: 6 },
  carouselCard: { overflow: 'hidden', borderRadius: 16, backgroundColor: '#151217' },
  carouselImage: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#24212a' },
  carouselName: { paddingHorizontal: 14, paddingVertical: 12, color: '#fff', fontWeight: '700', fontSize: 15 },
  dashboard: { backgroundColor: '#FFF', padding: 16, gap: 12 },
  dashboardTitle: { color: '#151217', fontSize: 28, fontWeight: '700' },
  wordmark: { color: '#151217', fontSize: 18, fontWeight: '700' },
  brand: { color: Colors.brand.secondary },
  white: { color: '#FFF', fontSize: 20 },
  inline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeControl: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  backControl: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  wallet: { padding: 18, gap: 10, borderRadius: 16, overflow: 'hidden', backgroundColor: Colors.brand.secondary },
  arcs: { position: 'absolute', right: -82, bottom: -91, width: 205, height: 205 },
  arcOuter: { position: 'absolute', width: 205, height: 205, borderRadius: 103, borderWidth: 15, borderColor: '#FFFFFF20' },
  arcInner: { position: 'absolute', top: 29, left: 29, width: 147, height: 147, borderRadius: 74, borderWidth: 14, borderColor: '#FFFFFF14' },
  balanceUnit: { fontSize: 24 },
  tile: { flex: 1, minHeight: 62, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: '#F0EDF0', padding: 4 },
  tileLabel: { color: '#151217', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  disabledLabel: { color: '#625B63' },
  activity: { gap: 4, paddingVertical: 8 },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border.default, paddingVertical: 12 },
  activityCopy: { flex: 1, gap: 4 },
  activityPoints: { color: Colors.brand.secondary, fontSize: 15, fontWeight: '700' },
  date: { color: Colors.text.secondary, fontSize: 13 },
  termsLayout: { flexGrow: 1 },
  termsHeader: { padding: 20, gap: 8 },
  termsSubtitle: { color: '#E8E1E8', fontSize: 18 },
  termsSheet: { backgroundColor: '#FFF', flex: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, gap: 14 },
  termsRow: { gap: 6, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border.default },
  done: { backgroundColor: '#151217', minHeight: 48, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 'auto' },
  doneLabel: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  passCopy: { gap: 8, paddingTop: 8 },
  center: { textAlign: 'center' },
  passSubtitle: { color: '#DDD5DD', fontSize: 16, textAlign: 'center' },
  memberLabel: { color: '#FFF', fontSize: 13, letterSpacing: 2 },

  walletLabel: { color: '#FFF', fontSize: 14 },
  balance: { color: '#FFF', fontSize: 44, fontWeight: '700' },
  track: { height: 7, borderRadius: 4, backgroundColor: '#FFFFFF55', overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: '#FFF', borderRadius: 4 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  passArt: { alignItems: 'center', justifyContent: 'center', height: 228 },
  passBack: { position: 'absolute', width: '76%', height: 138, borderRadius: 16, backgroundColor: '#FFF', transform: [{ rotate: '-11deg' }] },
  passFront: { width: '84%', minHeight: 154, overflow: 'hidden', borderRadius: 16, padding: 18, justifyContent: 'center', gap: 8, backgroundColor: Colors.brand.secondary, transform: [{ rotate: '8deg' }] },
  passScreen: { flex: 1, backgroundColor: '#151217' },
  passLayout: { flexGrow: 1, padding: Spacing.lg, justifyContent: 'space-between', gap: Spacing.lg },
  passTitle: { color: '#FFF', fontSize: 24, fontWeight: '600' },
  benefit: { gap: Spacing.xs, borderTopColor: Colors.border.default, borderTopWidth: 1, paddingTop: Spacing.md },
  partnerName: { color: Colors.text.primary, fontSize: Typography.size.body, fontWeight: '700' },
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
