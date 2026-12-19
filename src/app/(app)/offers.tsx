import { useCallback, useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import * as DocumentPicker from 'expo-document-picker';
import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ShellScreen } from '@/components/shell/shell-screen';
import { authenticatedCustomerFetch } from '@/lib/customer/customer-api';
import { Colors, Spacing, Typography } from '@/theme/tokens';

const endpoint = '/api/public/customer-trade-up-offers';

type Quote = {
  id: string;
  termMonths: number;
  monthlyPaymentCents: number;
  dueTodayCents: number;
  totalPayableCents: number;
};

type Offer = {
  id: string;
  deviceName?: string;
  currentMonthlyCents: number;
  options: Quote[];
  subjectToAvailability: boolean;
  selectedOptionId: string | null;
  reconfirmation: { updatesNeeded: boolean } | null;
  updateRequest: { notes: string } | null;
};

const questions = [
  ['addressCurrent', 'Is your address still current?'],
  ['employmentCurrent', 'Is your employment still current?'],
  ['incomeSameOrHigher', 'Is your income the same or higher?'],
  ['documentsCurrent', 'Are your documents on file still valid?'],
] as const;

type Answers = Partial<Record<(typeof questions)[number][0], boolean>>;

function money(cents: number) {
  return 'J$' + (cents / 100).toLocaleString('en-JM', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

async function request(suffix = '', body?: object) {
  const response = await authenticatedCustomerFetch(endpoint + suffix, body ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  } : { method: 'GET' });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(result?.error ?? 'Your offers are temporarily unavailable.');
  }
  return result;
}

const documentTypes = [
  ['GOVERNMENT_ID', 'Government ID'],
  ['TRN', 'TRN'],
  ['JOB_LETTER', 'Job letter'],
  ['PROOF_OF_ADDRESS', 'Proof of address'],
  ['PAYSLIP', 'Payslip'],
  ['OTHER', 'Other document'],
] as const;

const documentMimeTypes = ['application/pdf', 'image/jpeg', 'image/png'];

function ReplacementDocuments({ offerId }: { offerId: string }) {
  const [documentType, setDocumentType] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const uploading = useRef(false);

  async function upload() {
    if (uploading.current || !documentType) return;
    uploading.current = true;
    setBusy(true);
    setStatus('');
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: documentMimeTypes,
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled) return;
      const asset = picked.assets[0];
      const name = asset.name.toLowerCase();
      const mime = asset.mimeType && documentMimeTypes.includes(asset.mimeType)
        ? asset.mimeType
        : name.endsWith('.pdf') ? 'application/pdf'
        : /\.jpe?g$/.test(name) ? 'image/jpeg'
        : name.endsWith('.png') ? 'image/png' : '';
      if (!mime) throw new Error('Choose a PDF, JPEG, or PNG.');
      if (asset.size !== undefined && (asset.size < 1 || asset.size > 3 * 1024 * 1024)) {
        throw new Error('Choose a file no larger than 3 MB.');
      }

      const form = new FormData();
      form.append('documentType', documentType);
      // React Native serializes a local file descriptor as a multipart file.
      form.append('file', (asset.file ?? { uri: asset.uri, name: asset.name, type: mime }) as Blob);
      const response = await authenticatedCustomerFetch(
        endpoint + '/' + encodeURIComponent(offerId) + '/documents',
        { method: 'POST', body: form },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.document?.id) {
        throw new Error(result?.error ?? 'Your document could not be saved.');
      }
      setStatus('Document uploaded for staff review.');
      setDocumentType('');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Your document could not be uploaded.');
    } finally {
      uploading.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.content}>
      <Text style={styles.title}>Upload a replacement document</Text>
      <Text style={styles.detail}>Choose a document type, then select a PDF, JPEG, or PNG up to 3 MB.</Text>
      <View style={styles.documentTypes}>
        {documentTypes.map(([value, label]) => (
          <Button key={value} label={label} variant={value === documentType ? 'primary' : 'secondary'}
            disabled={busy} onPress={() => setDocumentType(value)} />
        ))}
      </View>
      <Button label={busy ? 'Uploading…' : 'Choose file and upload'} disabled={busy || !documentType}
        onPress={() => void upload()} />
      {!!status && <Text accessibilityLiveRegion="polite" style={styles.detail}>{status}</Text>}
    </View>
  );
}

function OfferCard({ offer, busy, submit }: {
  offer: Offer;
  busy: boolean;
  submit: (suffix: string, body: object) => void;
}) {
  const [answers, setAnswers] = useState<Answers>({});
  const selected = offer.options.find((option) => option.id === offer.selectedOptionId);

  return (
    <Card>
      <View style={styles.content}>
        <View style={styles.offerHero}>
          <Text style={styles.offerEyebrow}>Device Trade-up</Text>
          <Text accessibilityRole="header" style={styles.offerTitle}>{offer.deviceName || 'Your upgrade offer'}</Text>
          <View style={styles.currentPayment}>
            <Text style={styles.heroDetail}>Current monthly payment</Text>
            <Text style={styles.heroAmount}>{money(offer.currentMonthlyCents)}</Text>
          </View>
          {offer.subjectToAvailability && <Text style={styles.stockNote}>Subject to availability. We’ll confirm supply before fulfilment.</Text>}
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {offer.selectedOptionId ? 'Your selected plan' : 'Compare payment plans'}
        </Text>

        {(offer.selectedOptionId ? (selected ? [selected] : []) : offer.options).map((option) => (
          <View key={option.id} style={styles.plan}>
            <Text style={styles.term}>{option.termMonths}-month term</Text>
            <Text style={styles.monthly}>{money(option.monthlyPaymentCents)}<Text style={styles.detail}> / month</Text></Text>
            <View style={styles.planFigures}>
              <View style={styles.figure}>
                <Text style={styles.detail}>Due upfront</Text>
                <Text style={styles.figureAmount}>{money(option.dueTodayCents)}</Text>
              </View>
              <View style={styles.figure}>
                <Text style={styles.detail}>Total payable</Text>
                <Text style={styles.figureAmount}>{money(option.totalPayableCents)}</Text>
              </View>
            </View>
            {!offer.selectedOptionId && (
              <Button label="Choose this option" variant="secondary" disabled={busy} onPress={() => {
                Alert.alert('Choose this payment option?', 'Your selection will be saved before you confirm your finance details.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Confirm selection', onPress: () => submit('', { offerId: offer.id, optionId: option.id }) },
                ]);
              }} />
            )}
          </View>
        ))}

        {offer.selectedOptionId && !offer.reconfirmation && (
          <View style={styles.content}>
            <Text style={styles.title}>Confirm your finance details</Text>
            {questions.map(([key, label]) => (
              <View key={key} style={styles.option}>
                <Text style={styles.detail}>{label}</Text>
                <View style={styles.answers}>
                  <Button label="Yes" variant={answers[key] === true ? 'primary' : 'secondary'} disabled={busy}
                    onPress={() => setAnswers((current) => ({ ...current, [key]: true }))} />
                  <Button label="No" variant={answers[key] === false ? 'primary' : 'secondary'} disabled={busy}
                    onPress={() => setAnswers((current) => ({ ...current, [key]: false }))} />
                </View>
              </View>
            ))}
            <Button label="Submit details" disabled={busy || questions.some(([key]) => answers[key] === undefined)}
              onPress={() => submit('/reconfirm', { offerId: offer.id, ...answers })} />
          </View>
        )}

        {offer.reconfirmation && <Text style={styles.detail}>
          {offer.reconfirmation.updatesNeeded ? 'Details submitted. VoLTE Mobile will review the updates needed.' : 'Details confirmed. VoLTE Mobile will review your trade-up.'}
        </Text>}
        {!!offer.updateRequest?.notes && <Text style={styles.detail}>{offer.updateRequest.notes}</Text>}
        {offer.updateRequest && <ReplacementDocuments offerId={offer.id} />}
      </View>
    </Card>
  );
}

type WelcomeOffer = {
  id: string;
  headline: string;
  description: string | null;
  cta_label: string | null;
  cta_url: string | null;
  firstInstallmentWaiver?: { acceptedAt: string | null; expiresAt?: string; applicationStarted?: boolean } | null;
};

function safeOfferLink(value: string | null) {
  if (!value) return null;
  const relative = value.startsWith('/') && !value.startsWith('//') && !value.includes('\\');
  const candidate = relative ? 'https://voltemobile.com' + value : value;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

type WelcomeCatalogueProduct = {
  slug: string;
  image: string | null;
  description: string | null;
  storage: string[];
  colors: string[];
  price: number | null;
  financingFrom: number | null;
};

function catalogueOptions(value: unknown) {
  return Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === 'string' && !!item.trim()))].slice(0, 8)
    : [];
}

function positivePrice(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function useWelcomeCatalogueProduct(slug: string | undefined) {
  const [product, setProduct] = useState<WelcomeCatalogueProduct | null>(null);
  useEffect(() => {
    setProduct(null);
    if (!slug) return;
    const controller = new AbortController();
    void fetch('https://voltemobile.com/api/catalog', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        const match = Array.isArray(data?.products) ? data.products.find((item: { slug?: string } | null) =>
          item?.slug === slug) : null;
        if (!match || controller.signal.aborted) return;
        setProduct({
          slug,
          image: typeof match.image === 'string' ? safeOfferLink(match.image) : null,
          description: typeof match.description === 'string' ? match.description : null,
          storage: catalogueOptions(match.catalogueOptions?.storage),
          colors: catalogueOptions(match.catalogueOptions?.colors),
          price: positivePrice(match.price),
          financingFrom: match.financeEligible === true ? positivePrice(match.financingFrom) : null,
        });
      }).catch(() => {});
    return () => controller.abort();
  }, [slug]);
  return product?.slug === slug ? product : null;
}

export default function OffersScreen() {
  const [welcome, setWelcome] = useState<WelcomeOffer | null>(null);
  const accepting = useRef(false);
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState('');
  const waiver = welcome?.firstInstallmentWaiver;
  const waiverExpired = !waiver?.acceptedAt && !!waiver?.expiresAt && Date.now() >= Date.parse(waiver.expiresAt);

  async function acceptWelcomeOffer() {
    if (!welcome?.id || !waiver || waiver.acceptedAt || waiverExpired || accepting.current) return;
    accepting.current = true;
    setClaimBusy(true);
    setClaimError('');
    const id = welcome.id;
    try {
      const response = await authenticatedCustomerFetch('/api/public/customer-welcome-offer', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: id }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.acceptedAt !== 'string') {
        throw new Error(result.error || 'Your acceptance could not be saved.');
      }
      setWelcome(current => current?.id === id ? { ...current, firstInstallmentWaiver: { ...waiver, acceptedAt: result.acceptedAt } } : current);
    } catch (error) {
      setClaimError(error instanceof Error ? error.message : 'Your acceptance could not be saved.');
    } finally {
      accepting.current = false;
      setClaimBusy(false);
    }
  }
  async function startWaiverApplication() {
    if (!welcome?.id || !waiver?.acceptedAt || waiver.applicationStarted || accepting.current) return;
    accepting.current = true;
    setClaimBusy(true);
    setClaimError('');
    try {
      const response = await authenticatedCustomerFetch('/api/public/customer-welcome-offer', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: welcome.id }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.applicationId !== 'string') {
        throw new Error(result.error || 'Your financing application could not be started.');
      }
      setWelcome(current => current?.id === welcome.id && current.firstInstallmentWaiver
        ? { ...current, firstInstallmentWaiver: { ...current.firstInstallmentWaiver, applicationStarted: true } }
        : current);
      router.push({ pathname: '/(app)/finance', params: { offerDevice: welcome.headline } });
    } catch (error) {
      setClaimError(error instanceof Error ? error.message : 'Your financing application could not be started.');
    } finally {
      accepting.current = false;
      setClaimBusy(false);
    }
  }

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    void authenticatedCustomerFetch('/api/public/customer-welcome-offer', { signal: controller.signal })
      .then(async response => response.ok ? await response.json() : null)
      .then(result => {
        if (!controller.signal.aborted) setWelcome(typeof result?.offer?.headline === 'string' ? result.offer : null);
      }).catch(() => {
        if (!controller.signal.aborted) setWelcome(null);
      });
    return () => controller.abort();
  }, []));
  const [invite,setInvite]=useState<{id:string;model:string;expires:string;accepted:boolean}|null>(null);
  useEffect(()=>{
    if(!invite || invite.accepted) return;
    const timer=setInterval(()=>{if(Date.now()>=Date.parse(invite.expires)) setInvite(null)},30000);
    return ()=>clearInterval(timer);
  },[invite]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const loadVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setLoading(true);
    setLoadError('');
    try {
      const result = await request();
      if (!Array.isArray(result.offers)) throw new Error('Your offers could not be loaded.');
      if (version === loadVersion.current) {setOffers(result.offers); setInvite(result.invitation || null);}
    } catch (error) {
      if (version === loadVersion.current) {
        setOffers([]); setInvite(null);
        setLoadError(error instanceof Error ? error.message : 'Your offers could not be loaded.');
      }
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { loadVersion.current += 1; };
  }, [load]));

  async function submit(suffix: string, body: object) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setActionError('');
    try {
      await request(suffix, body);
      await load();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Your changes could not be saved.');
      await load();
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const offerLink = safeOfferLink(welcome?.cta_url ?? null);
  const productPath = offerLink ? new URL(offerLink) : null;
  const catalogueSlug = productPath?.origin === 'https://voltemobile.com'
    ? productPath.pathname.match(/^\/shop\/([a-z0-9-]+)\/?$/)?.[1]
    : undefined;
  const catalogueProduct = useWelcomeCatalogueProduct(catalogueSlug);
  const showEmpty = !invite && !welcome && !offers.length && !loading && !loadError;

  return (
    <ShellScreen appearance={!invite && !welcome && !loading && !loadError && !offers.length ? 'dark' : 'light'}
      header={<View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}><Text accessibilityRole="header" style={[styles.pageTitle, showEmpty && styles.emptyTitle]}>Your Offers</Text><Pressable accessibilityRole="button" accessibilityLabel="Close offers" onPress={() => router.canGoBack() ? router.back() : router.navigate('/home')} style={{width:44,height:44,borderRadius:22,backgroundColor:showEmpty?'#39343E':'#E8E9EB',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:24,color:showEmpty?'#FFF':'#29292D'}}>×</Text></Pressable></View>}>
      <View style={styles.content}>
        {invite && !loading && !loadError && <View style={styles.welcomeCard}>
          <Text style={styles.welcomeEyebrow}>DEVICE TRADE-UP</Text>
          <Text style={styles.welcomeTitle}>{invite.model}</Text>
          {invite.accepted?<Text style={styles.welcomeDetail}>Request received. Your representative will review availability and pricing. Your plan stays unchanged.</Text>:<>
            <Text style={styles.welcomeDetail}>Accept to request a quote. Credit depends on inspection and approval. Supply must be confirmed. No charge or change to your current plan.</Text>
            <Text style={styles.welcomeDetail}>Accept by {new Date(invite.expires).toLocaleString('en-JM',{timeZone:'America/Jamaica'})} Jamaica time</Text>
            <Button label="Accept" disabled={busy} onPress={()=>void submit('',{invitationId:invite.id})}/>
          </>}
        </View>}
        {welcome && waiver?.acceptedAt && (
          <View style={[styles.welcomeCard, styles.acceptedCard]}>
            <Text style={{color:"#9E185B",fontSize:12,fontWeight:"700",letterSpacing:1}}>OFFER ACCEPTED</Text>
            {!!catalogueProduct?.image && <Image source={{uri:catalogueProduct.image}} style={{height:164,width:'100%'}} contentFit="contain" accessible={false}/>}
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.acceptedTitle}>{waiver.applicationStarted ? 'Application underway' : 'Your offer is saved'}</Text>
            <Text style={styles.acceptedDevice}>{welcome.headline}</Text>
            <Text style={styles.acceptedCopy}>
              {waiver.applicationStarted
                ? 'Your application is underway. You can track your progress and manage documents in Finance.'
                : 'Your J$0 first device instalment offer is saved. Continue to financing to take the next step.'}
            </Text>
            <Text style={styles.waiverFinePrint}>Subject to approval on a 12-month or longer plan. Deposit and add-ons remain due. Availability must be confirmed before fulfilment.</Text>
            {!!claimError && <Text accessibilityLiveRegion="polite" style={styles.welcomeDetail}>{claimError}</Text>}
            {waiver.applicationStarted && <Button label="View financing" variant="secondary" onPress={() => router.navigate('/finance')} />}
            {!waiver.applicationStarted && <Button label={claimBusy ? 'Opening application…' : 'Continue to financing'}
              disabled={claimBusy} onPress={() => void startWaiverApplication()} />}
          </View>
        )}
        {welcome && !waiver?.acceptedAt && <View style={styles.welcomeCard}>
          {!!catalogueProduct?.image && <View style={styles.welcomePhotoPanel}>
            <Image source={{ uri: catalogueProduct.image }}
              accessible accessibilityLabel={welcome.headline}
              contentFit="contain" style={styles.welcomePhoto} />
          </View>}
          <View style={styles.welcomeCopy}>
            <Text style={styles.welcomeEyebrow}>{waiverExpired ? 'Offer expired' : 'Your offer is ready'}</Text>
            <Text accessibilityRole="header" style={styles.welcomeTitle}>{welcome.headline}</Text>
            {waiver && <View style={styles.waiverCallout}>
              <Text style={styles.waiverAmount}>J$0</Text>
              <Text style={styles.waiverHeadline}>on your first device instalment</Text>
              <Text style={styles.waiverFinePrint}>Subject to approval on a 12-month or longer plan. Deposit and add-ons remain due. Availability must be confirmed before fulfilment.</Text>
              <Text style={styles.waiverFinePrint}>
                {waiverExpired ? 'The 30-day acceptance window has ended.' : waiver.expiresAt ? 'Accept by '+new Date(waiver.expiresAt).toLocaleString('en-JM',{timeZone:'America/Jamaica',dateStyle:'medium',timeStyle:'short'})+' (Jamaica time)' : 'Accept within 30 days of receiving this offer.'}
              </Text>
            </View>}
            {!!catalogueProduct?.description && <Text style={styles.welcomeDetail} numberOfLines={3}>
              {catalogueProduct.description}
            </Text>}
            {!!catalogueProduct?.storage.length && <View style={styles.welcomeOptions}>
              <Text style={styles.welcomeLabel}>Storage</Text>
              <View style={styles.welcomeTags}>
                {catalogueProduct.storage.map(value => <Text key={value} style={styles.welcomeTag}>{value}</Text>)}
              </View>
            </View>}
            {!!catalogueProduct?.colors.length && <View style={styles.welcomeOptions}>
              <Text style={styles.welcomeLabel}>Colour</Text>
              <View style={styles.welcomeTags}>
                {catalogueProduct.colors.map(value => <Text key={value} style={styles.welcomeTag}>{value}</Text>)}
              </View>
            </View>}
            {!!catalogueProduct?.price && <View style={styles.welcomePrices}>
              <View style={styles.welcomePrice}>
                <Text style={styles.welcomeLabel}>Pay in full</Text>
                <Text style={styles.welcomePriceAmount}>{money(Math.round(catalogueProduct.price * 100))}</Text>
              </View>
              {!!catalogueProduct.financingFrom && <View style={styles.welcomePrice}>
                <Text style={styles.welcomeLabel}>Finance from</Text>
                <Text style={styles.welcomePriceAmount}>{money(Math.round(catalogueProduct.financingFrom * 100))}</Text>
                <Text style={styles.welcomeLabel}>per month</Text>
              </View>}
            </View>}
            {!!welcome.description && <Text style={styles.welcomeDetail}>{welcome.description}</Text>}
            {waiver && !waiver.acceptedAt && !waiverExpired && <Button label={claimBusy ? 'Accepting…' : 'Accept offer'}
              disabled={claimBusy} onPress={() => void acceptWelcomeOffer()} />}
            {!!claimError && <Text accessibilityLiveRegion="polite" style={styles.welcomeDetail}>{claimError}</Text>}
            {!waiver && offerLink && <Button label={welcome.cta_label || 'View offer'} onPress={() => {
              void Linking.openURL(offerLink).catch(() => Alert.alert('Unable to open the offer'));
            }} />}
          </View>
        </View>}
        {loading && <ActivityIndicator accessibilityLabel="Loading your offers" />}
        {!loading && !!loadError && <Card>
          <View style={styles.content}>
            <Text style={styles.detail}>{loadError}</Text>
            <Button label="Try again" variant="secondary" onPress={() => void load()} />
          </View>
        </Card>}
        {!!actionError && <Text accessibilityLiveRegion="polite" style={styles.detail}>{actionError}</Text>}
        {!loading && !loadError && (offers.length ? offers.map((offer) => (
          <OfferCard key={offer.id} offer={offer} busy={busy} submit={(suffix, body) => void submit(suffix, body)} />
        )) : !invite && !welcome && <View style={styles.empty}>
          <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.art}>
            <View style={[styles.artCard, styles.artBack]}><View style={styles.backRing} /></View>
            <View style={[styles.artCard, styles.artFront]}><View style={styles.frontRing} /></View>
          </View>
          <Text accessibilityRole="header" style={styles.emptyTitle}>No offers available yet</Text>
          <Text style={styles.emptyMessage}>New offers will appear here.</Text>
        </View>)}
        {showEmpty && <Button label="Explore VoLTE Mobile"
          onPress={() => void Linking.openURL('https://voltemobile.com/shop').catch(() => {})} />}
      </View>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.md },
  option: { gap: Spacing.sm, padding: Spacing.md, borderRadius: 14, backgroundColor: Colors.background.subtle },
  welcomeCard: { overflow: 'hidden', borderRadius: 22, borderWidth: 1, borderColor: '#DCE0E7', backgroundColor: '#FFFFFF' },
  welcomePhotoPanel: { backgroundColor: '#F2F3F5', padding: Spacing.md },
  welcomePhoto: { width: '100%', aspectRatio: 1.42 },
  welcomeOptions: { gap: 5 },
  welcomeTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  welcomeLabel: { color: '#47505E', fontSize: 13, fontWeight: '600' },
  welcomeTag: { color: '#252931', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
    backgroundColor: '#F0F1F4', fontSize: 12, fontWeight: '600' },
  welcomePrices: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, padding: 14, borderRadius: 14, backgroundColor: '#F5F4F6' },
  welcomePrice: { flexGrow: 1, flexBasis: 120, gap: 3 },
  welcomePriceAmount: { color: '#20212A', fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  welcomeCopy: { padding: Spacing.lg, gap: 12 },
  welcomeEyebrow: { color: '#8B245F', fontSize: 13, fontWeight: '700' },
  welcomeTitle: { color: '#181B22', fontSize: 25, fontWeight: '800', letterSpacing: -0.55 },
  welcomeDetail: { color: '#48515F', fontSize: 14, lineHeight: 21, marginBottom: 4 },
  waiverCallout: { gap: 5, padding: 13, borderRadius: 12, backgroundColor: '#F9EAF3' },
  waiverAmount: { color: '#891753', fontSize: 49, lineHeight: 56, fontWeight: '900', letterSpacing: -2 },
  waiverHeadline: { color: '#7A194E', fontSize: 17, fontWeight: '800' },
  waiverFinePrint: { color: '#5F4355', fontSize: 12, lineHeight: 17 },
  acceptedCard: { backgroundColor: "#FFF", borderColor: "#E4E5E7", padding: Spacing.lg, gap: 14 },
  acceptedTitle: { color:'#18181B', fontSize:26, fontWeight:'700', letterSpacing:-0.6 },
  acceptedDevice: { color:'#232327', fontSize:18, fontWeight:'600' },
  acceptedCopy: { color:'#52525B', fontSize:15, lineHeight:22 },
  giftStage: { alignSelf: 'center', width: 176, height: 128 },
  giftBox: { position: 'absolute', top: 70, left: 44, width: 94, height: 53,
    borderBottomLeftRadius: 12, borderBottomRightRadius: 12, backgroundColor: '#B81969', overflow: 'hidden' },
  giftOpening: { position: 'absolute', top: 59, left: 44, width: 94, height: 22, borderRadius: 9, backgroundColor: '#691344' },
  giftLid: { position: 'absolute', top: 29, left: 32, width: 108, height: 22,
    borderRadius: 6, backgroundColor: '#E74797', transform: [{ rotate: '-16deg' }], overflow: 'hidden' },
  giftRibbon: { alignSelf: 'center', width: 17, height: '100%', backgroundColor: '#F9C3DF' },
  giftSpark: { position: 'absolute', width: 10, height: 10, borderRadius: 2,
    backgroundColor: '#C44986', transform: [{ rotate: '45deg' }] },
  giftSparkLeft: { top: 45, left: 13 },
  giftSparkRight: { top: 16, right: 22 },
  offerHero: { borderRadius: 16, borderTopWidth: 3, borderTopColor: Colors.brand.secondary,
    padding: Spacing.lg, gap: Spacing.sm, backgroundColor: '#191424' },
  offerEyebrow: { color: '#EABCD5', fontSize: 13, fontWeight: '700' },
  offerTitle: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  currentPayment: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#69576B', paddingTop: Spacing.sm },
  heroDetail: { color: '#DDD1DE', fontSize: 13 },
  heroAmount: { color: '#FFF', fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  stockNote: { color: '#F0D3A4', fontSize: 13 },
  plan: { gap: Spacing.sm, padding: Spacing.md, borderRadius: 14, borderWidth: 1,
    borderColor: Colors.border.default, backgroundColor: Colors.background.subtle },
  term: { color: Colors.text.secondary, fontSize: 13, fontWeight: '700' },
  monthly: { color: Colors.text.primary, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  planFigures: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  figure: { flexGrow: 1, flexBasis: 104, gap: 2 },
  figureAmount: { color: Colors.text.primary, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  pageTitle: { fontSize: 24, fontWeight: '600', color: Colors.text.primary },
  empty: { gap: Spacing.sm, paddingVertical: Spacing.xxl, alignItems: 'center' },
  art: { height: 204, width: '100%', alignItems: 'center', justifyContent: 'center' },
  artCard: { width: '67%', maxWidth: 250, height: 120, borderRadius: 18, overflow: 'hidden' },
  backRing: { position: 'absolute', right: -26, top: 12, width: 108, height: 108, borderRadius: 54, borderWidth: 18, borderColor: Colors.brand.secondary },
  frontRing: { position: 'absolute', right: -26, top: 12, width: 108, height: 108, borderRadius: 54, borderWidth: 18, borderColor: '#FFF' },
  artBack: { position: 'absolute', backgroundColor: '#FFF', transform: [{ rotate: '-12deg' }, { translateY: 15 }] },
  artFront: { backgroundColor: Colors.brand.secondary, transform: [{ rotate: '9deg' }, { translateY: -12 }] },
  emptyTitle: { color: Colors.text.inverse, fontSize: Typography.size.titleSmall, fontWeight: '800' },
  emptyMessage: { color: '#E3DAE8', fontSize: Typography.size.bodySmall },
  documentTypes: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  answers: { flexDirection: 'row', gap: Spacing.sm },
  title: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  detail: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
