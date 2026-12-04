import { CheckoutPaymentMethods } from '@/components/ui/checkout-payment-methods';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SlideToConfirm } from '@/components/ui/slide-to-confirm';
import { IptvUpgrade } from '@/components/ui/iptv-upgrade';
import { IptvChannelLineup } from '@/components/ui/iptv-channel-lineup';
import * as WebBrowser from 'expo-web-browser';
import { authenticatedCustomerFetch } from '@/lib/customer/customer-api';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Image,
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Button,
} from '@/components/ui/button';

import {
  Card,
} from '@/components/ui/card';

import {
  ShellScreen,
} from '@/components/shell/shell-screen';

import {
  getCustomerIptv,
  type CustomerIptvService,
} from '@/lib/customer/customer-iptv';

import {
  Colors,
  Radius,
  Spacing,
  Typography,
} from '@/theme/tokens';

const SHOP_URL =
  'https://voltemobile.com/shop';

type LoadState =
  | 'loading'
  | 'ready'
  | 'error';

function formatDate(
  value: string | null,
) {
  if (!value) {
    return null;
  }

  const date =
    new Date(value);

  return Number.isNaN(
    date.getTime(),
  )
    ? value
    : date.toLocaleDateString(
        'en-US',
        {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          timeZone: /^\d{4}-\d{2}-\d{2}$/.test(value) ? 'UTC' : undefined,
        },
      );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  if (!value) {
    return null;
  }

  return (
    <View
      style={
        styles.detail
      }
    >
      <Text
        style={
          styles.label
        }
      >
        {label}
      </Text>

      <Text
        selectable
        style={
          styles.value
        }
      >
        {value}
      </Text>
    </View>
  );
}

function IptvCard({
  service,
}: {
  service: CustomerIptvService;
}) {
  return (
    <Card>
      <View
        style={
          styles.card
        }
      >
        <View
          style={
            styles.cardHeader
          }
        >
          <View
            style={
              styles.heading
            }
          >
            <Text
              style={
                styles.title
              }
            >
              {service.serviceName}
            </Text>

            <Text
              style={
                styles.helper
              }
            >
              VoLTE Mobile IPTV
            </Text>
          </View>

          <Text
            style={
              styles.status
            }
          >
            {
              service
                .subscriptionStatus ||
              service.status ||
              'Active'
            }
          </Text>
        </View>

        <View>
          <Detail
            label="Username"
            value={
              service.username
            }
          />

          <Detail
            label="Connections"
            value={
              String(
                service
                  .maxConnections,
              )
            }
          />

          <Detail
            label="Next renewal"
            value={
              formatDate(
                service
                  .nextRenewalDate,
              )
            }
          />

          <Detail
            label="Expires"
            value={
              formatDate(
                service.expiresAt,
              )
            }
          />
        </View>

        <Text
          style={
            styles.note
          }
        >
          IPTV passwords are not
          displayed in the app.
          Contact Support if you
          need help with your
          service credentials.
        </Text>
      </View>
    </Card>
  );
}

type IptvSection = 'package' | 'lineup' | 'details';

function Disclosure({ label, expanded, toggle, children }: {
  label: string;
  expanded: boolean;
  toggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.disclosure}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={toggle} style={styles.disclosureRow}>
        <Text style={styles.onRenewal}>{label}</Text>
        <Text accessible={false} style={styles.disclosureIcon}>{expanded ? '⌄' : '›'}</Text>
      </Pressable>
      {expanded && children}
    </View>
  );
}

export default function IptvScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const router = useRouter();
  const [expanded, setExpanded] = useState<IptvSection | null>(section === 'lineup' ? 'lineup' : null);
  useEffect(() => {
    setExpanded(section === 'lineup' ? 'lineup' : null);
  }, [section]);
  const toggle = (item: IptvSection) => setExpanded((current) => current === item ? null : item);
  const [
    services,
    setServices,
  ] =
    useState<
      CustomerIptvService[]
    >([]);

  const [
    state,
    setState,
  ] =
    useState<LoadState>(
      'loading',
    );

  const [renewals, setRenewals] = useState<{ subscriptionId: string; serviceName: string; amountCents: number; renewalDate: string }[]>([]);
  const [renewalError, setRenewalError] = useState('');
  const [paying, setPaying] = useState(false);
  const opening = useRef(false);

  const loadRenewals = useCallback(async () => {
    try {
      const response = await authenticatedCustomerFetch('/api/public/customer-iptv-renewals');
      const result = await response.json();
      setRenewals(response.ok && result.renewalCheckoutEnabled === true && Array.isArray(result.renewals) ? result.renewals : []);
    } catch {
      setRenewals([]);
    }
  }, []);

  async function payRenewal(subscriptionId: string) {
    if (opening.current) return;
    opening.current = true;
    setPaying(true);
    setRenewalError('');
    try {
      const response = await authenticatedCustomerFetch('/api/public/customer-iptv-renewals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptionId }),
      });
      const result = await response.json();
      const url = result?.checkout?.launchUrl;
      if (!response.ok || typeof url !== 'string' ||
          !/^https:\/\/pay\.voltemobile\.com\/api\/customer-installments\/launch\/VLT-IR-[a-f0-9]{32}$/.test(url)) {
        throw new Error(result?.error || 'Secure renewal checkout could not be opened.');
      }
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      setRenewalError(error instanceof Error ? error.message : 'Secure renewal checkout could not be opened.');
    } finally {
      setPaying(false);
      opening.current = false;
    }
  }

  const load =
    useCallback(
      async () => {
        setState(
          'loading',
        );

        try {
          const result =
            await getCustomerIptv();

          setServices(
            result,
          );

          setState(
            'ready',
          );
        } catch {
          setServices([]);

          setState(
            'error',
          );
        }
      },
      [],
    );

  useEffect(() => {
    void load();
    void loadRenewals();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void load();
        void loadRenewals();
      }
    });
    return () => subscription.remove();
  }, [load, loadRenewals]);

  const activeService = state === 'ready'
    ? services.find((service) =>
        (service.subscriptionStatus || service.status)?.trim().toLowerCase() === 'active')
    : undefined;

  return (
    <ShellScreen appearance="dark-edge" header={
      <View style={styles.hero}>
        <StatusBar style="light" />
        <Image source={require('../../../assets/iptv/watch-at-home.jpg')}
          style={styles.heroPhoto} resizeMode="cover" accessible={false} />
        <Image source={require('../../../assets/images/services-photo-fade.png')}
          style={styles.heroFade} resizeMode="stretch" accessible={false} />
        <View style={styles.heroContent}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.back}
            onPress={() => router.canGoBack() ? router.back() : router.navigate('/services')}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.heroTitle}>My IPTV</Text>
          <View style={styles.backSpacer} />
        </View>
      </View>
    }>
      <View style={styles.pageBody}>
        {renewals.map((renewal, index) => {
          const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Jamaica',
            year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
          const early = /^\d{4}-\d{2}-\d{2}$/.test(renewal.renewalDate) && renewal.renewalDate > today;
          const amount = 'J$' + (renewal.amountCents / 100).toLocaleString('en-JM', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          return (
            <View key={renewal.subscriptionId} style={[styles.renewalPanel, index === 0 && styles.firstRenewal]}>
              <View style={styles.renewalBody}>
                <View style={styles.renewalHeader}>
                  <Text style={styles.renewalLabel}>Your subscription</Text>
                  <View style={styles.renewalRow}>
                    <Text accessibilityRole="header" style={[styles.title, styles.onRenewal, styles.renewalName]}>{renewal.serviceName}</Text>
                    {activeService?.serviceName === renewal.serviceName && <Text style={styles.heroStatus}>Active</Text>}
                  </View>
                </View>
                <View style={styles.renewalRow}>
                  <Text style={styles.renewalAmount}>{amount}</Text>
                  <Text style={styles.onRenewal}>Renews {formatDate(renewal.renewalDate)}</Text>
                </View>
                {early && <Text style={styles.upcoming}>No payment due yet</Text>}
                <SlideToConfirm muted={early} busy={paying}
                  label={early ? 'Slide to renew early' : 'Slide to pay renewal'}
                  confirmationTitle={early ? 'Renew early?' : 'Pay renewal?'}
                  confirmationMessage="Continue to Scotia to pay for your IPTV renewal."
                  onConfirm={() => void payRenewal(renewal.subscriptionId)} />
                <CheckoutPaymentMethods amount={amount} />
              </View>
            </View>
          );
        })}
        {renewalError ? <Text accessibilityLiveRegion="polite" style={styles.walletNote}>{renewalError}</Text> : null}
        <Disclosure label="Change package" expanded={expanded === 'package'} toggle={() => toggle('package')}>
          <IptvUpgrade onActivated={() => { void load(); void loadRenewals(); }} />
        </Disclosure>
        <Disclosure label="Channel lineup" expanded={expanded === 'lineup'} toggle={() => toggle('lineup')}>
          <IptvChannelLineup />
        </Disclosure>
        {state ===
        'loading' ? (
          <Card>
            <View
              style={
                styles.state
              }
            >
              <ActivityIndicator />

              <Text
                style={
                  styles.stateTitle
                }
              >
                Loading your IPTV
              </Text>
            </View>
          </Card>
        ) : null}

        {state ===
        'error' ? (
          <Card>
            <View
              style={
                styles.state
              }
            >
              <Text
                style={
                  styles.stateTitle
                }
              >
                IPTV unavailable
              </Text>

              <Text
                style={
                  styles.helper
                }
              >
                We could not load
                your IPTV service
                information.
              </Text>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void load();
                }}
                style={
                  styles.retry
                }
              >
                <Text
                  style={
                    styles.retryText
                  }
                >
                  Try again
                </Text>
              </Pressable>
            </View>
          </Card>
        ) : null}

        {state ===
          'ready' &&
        services.length === 0 ? (
          <View
            style={
              styles.empty
            }
          >
            <Card>
              <View
                style={
                  styles.state
                }
              >
                <Text
                  style={
                    styles.stateTitle
                  }
                >
                  No IPTV subscription yet
                </Text>

                <Text
                  style={
                    styles.helper
                  }
                >
                  Explore VoLTE Mobile
                  IPTV packages and get
                  connected.
                </Text>
              </View>
            </Card>

            <Button
              label="Explore IPTV"
              onPress={() => {
                void Linking.openURL(
                  SHOP_URL,
                );
              }}
            />
          </View>
        ) : null}

        {state === 'ready' && services.length > 0 && (
          <Disclosure label="Subscription details" expanded={expanded === 'details'} toggle={() => toggle('details')}>
            <View style={styles.list}>
              {services.map((service) => <IptvCard key={service.id} service={service} />)}
            </View>
          </Disclosure>
        )}
      </View>
    </ShellScreen>
  );
}

const styles =
  StyleSheet.create({
    hero: { height: 224, backgroundColor: '#151217', overflow: 'hidden' },
    pageBody: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, gap: 12 },
    heroPhoto: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
    heroFade: { position: 'absolute', bottom: 0, width: '100%', height: 155, tintColor: '#151217' },
    heroContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#15121750', paddingHorizontal: 16, paddingVertical: 8 },
    back: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#29232D', alignItems: 'center', justifyContent: 'center' },
    backSpacer: { width: 44 },
    backText: { color: '#FFF', fontSize: 28 },
    heroTitle: { color: '#FFF', fontSize: 18, fontWeight: '600' },
    heroStatus: { color: '#21563F', backgroundColor: '#E2F1E8', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, fontWeight: '600' },
    renewalPanel: { backgroundColor: Colors.brand.secondary, borderRadius: 24, padding: 16, gap: 10 },
    renewalBody: { gap: 10 },
    firstRenewal: { marginTop: -28 },
    renewalRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 10, rowGap: 4 },
    renewalName: { flexShrink: 1 },
    renewalAmount: { color: '#FFF', fontSize: 26, fontWeight: '600' },
    onRenewal: { color: '#FFF', fontSize: 15 },
    renewalHeader: { gap: 4 },
    renewalLabel: { color: '#F9D7E8', fontSize: 13, fontWeight: '600' },
    upcoming: { color: '#F9D7E8' },
    walletNote: { color: '#F9D7E8', textAlign: 'center', fontSize: 12 },
    disclosure: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#574653' },
    disclosureRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
    disclosureIcon: { color: '#F9D7E8', fontSize: 23 },
    list: {
      gap:
        Spacing.md,
    },

    card: {
      gap:
        Spacing.lg,
    },

    cardHeader: {
      flexDirection:
        'row',
      justifyContent:
        'space-between',
      alignItems:
        'flex-start',
      gap:
        Spacing.md,
    },

    heading: {
      flex: 1,
      gap:
        Spacing.xs,
    },

    title: {
      color:
        Colors.text.primary,
      fontSize:
        Typography.size
          .titleSmall,
      lineHeight:
        Typography.lineHeight
          .titleSmall,
      fontWeight:
        '700',
    },

    helper: {
      color:
        Colors.text.secondary,
      fontSize:
        Typography.size
          .bodySmall,
      lineHeight:
        Typography.lineHeight
          .bodySmall,
    },

    status: {
      color:
        Colors.brand.secondary,
      fontSize:
        Typography.size.caption,
      fontWeight:
        '700',
    },

    detail: {
      flexDirection:
        'row',
      justifyContent:
        'space-between',
      gap:
        Spacing.lg,
      paddingVertical:
        Spacing.md,
      borderTopWidth: 1,
      borderTopColor:
        Colors.border.default,
    },

    label: {
      color:
        Colors.text.secondary,
      fontSize:
        Typography.size
          .bodySmall,
    },

    value: {
      flex: 1,
      color:
        Colors.text.primary,
      fontSize:
        Typography.size
          .bodySmall,
      textAlign:
        'right',
      fontWeight:
        '600',
    },

    note: {
      color:
        Colors.text.secondary,
      fontSize:
        Typography.size.caption,
      lineHeight:
        Typography.lineHeight
          .caption,
    },

    state: {
      gap:
        Spacing.sm,
    },

    stateTitle: {
      color:
        Colors.text.primary,
      fontSize:
        Typography.size.body,
      fontWeight:
        '700',
    },

    retry: {
      alignSelf:
        'flex-start',
      paddingHorizontal:
        Spacing.lg,
      paddingVertical:
        Spacing.md,
      borderRadius:
        Radius.md,
      backgroundColor:
        Colors.brand.secondary,
    },

    retryText: {
      color:
        Colors.text.inverse,
      fontWeight:
        '700',
    },

    empty: {
      gap:
        Spacing.md,
    },
  });
