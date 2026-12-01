import { useLocalSearchParams } from 'expo-router';
import { CheckoutPaymentMethods } from '@/components/ui/checkout-payment-methods';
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

export default function IptvScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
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
    <ShellScreen appearance="dark" header={
      <View style={styles.hero}>
        <Image
          source={require('../../../assets/iptv/watch-at-home.jpg')}
          style={styles.heroPhoto}
          resizeMode="cover"
          accessible={false}
        />
        <View style={styles.heroContent}>
          <Text style={styles.heroEyebrow}>Entertainment</Text>
          <Text accessibilityRole="header" style={styles.heroTitle}>My IPTV</Text>
          {activeService ? (
            <View style={styles.heroPackage}>
              <Text style={styles.heroPlan}>{activeService.serviceName}</Text>
              <Text style={styles.heroStatus}>Active</Text>
            </View>
          ) : null}
        </View>
      </View>
    }>
      {section === 'lineup' && <IptvChannelLineup />}
      {renewals.map((renewal) => {
        const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Jamaica',
          year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        const early = /^\d{4}-\d{2}-\d{2}$/.test(renewal.renewalDate) && renewal.renewalDate > today;
        return (
          <View key={renewal.subscriptionId} style={styles.renewalPanel}>
            <View style={styles.card}>
              <View style={styles.renewalHeader}>
                <Text style={styles.renewalLabel}>Subscription renewal</Text>
                <Text accessibilityRole="header" style={[styles.title, styles.onRenewal]}>{renewal.serviceName}</Text>
              </View>
              {early ? <Text style={styles.upcoming}>Upcoming · No payment due yet</Text> : null}
              <Text style={styles.renewalAmount}>{`J$${(renewal.amountCents / 100).toFixed(2)}`}</Text>
              <Text style={styles.onRenewal}>Renews {formatDate(renewal.renewalDate)}</Text>
              <View style={styles.paymentSurface}><CheckoutPaymentMethods /></View>
              <SlideToConfirm muted={early} busy={paying}
                label={early ? 'Slide to renew early' : 'Slide to pay renewal'}
                confirmationTitle={early ? 'Renew early?' : 'Pay renewal?'}
                confirmationMessage="Continue to Scotia to pay for your IPTV renewal."
                onConfirm={() => void payRenewal(renewal.subscriptionId)} />
            </View>
          </View>
        );
      })}
      {renewalError ? <Text accessibilityLiveRegion="polite" style={styles.helper}>{renewalError}</Text> : null}
      <IptvUpgrade onActivated={() => { void load(); void loadRenewals(); }} />
      {section !== 'lineup' && <IptvChannelLineup />}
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

      {state ===
        'ready' &&
      services.length > 0 ? (
        <View
          style={
            styles.list
          }
        >
          {services.map(
            (service) => (
              <IptvCard
                key={
                  service.id
                }
                service={
                  service
                }
              />
            ),
          )}
        </View>
      ) : null}
    </ShellScreen>
  );
}

const styles =
  StyleSheet.create({
    hero: {
      borderRadius: 24,
      backgroundColor: '#17121D',
      overflow: 'hidden',
    },
    heroPhoto: { width: '100%', aspectRatio: 1.5 },
    heroContent: { padding: 20, gap: 6 },
    heroEyebrow: {
      color: '#F3AFD0',
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.4,
      textTransform: 'uppercase',
    },
    heroTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '600', letterSpacing: -1.4 },
    heroPackage: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6, marginTop: 6 },
    heroPlan: { color: '#F3EEF4', fontSize: 16, fontWeight: '600', flexShrink: 1 },
    heroStatus: {
      color: '#B6F3D2',
      backgroundColor: '#244138',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      fontWeight: '700',
    },
    renewalPanel: { backgroundColor: '#71234A', borderRadius: 24, padding: 20, marginTop: -22 },
    renewalAmount: { color: '#FFF', fontSize: 28, fontWeight: '600' },
    paymentSurface: { padding: 12, backgroundColor: '#FFF', borderRadius: 14 },
    onRenewal: { color: '#FFF' },
    renewalHeader: { gap: 4 },
    renewalLabel: { color: '#F9D7E8', fontSize: 13, fontWeight: '600' },
    upcoming: { color: '#F9D7E8', fontWeight: '700' },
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
