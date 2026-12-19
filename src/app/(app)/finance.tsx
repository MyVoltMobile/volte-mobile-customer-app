import { authenticatedCustomerFetch } from '@/lib/customer/customer-api';
import { DeviceFinanceOffer } from '@/components/finance/device-finance-offer';
import { FinancingDocuments } from '@/components/finance/financing-documents';
import { CheckoutPaymentMethods } from '@/components/ui/checkout-payment-methods';
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';

import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Card,
} from '@/components/ui/card';

import {
  ShellScreen,
} from '@/components/shell/shell-screen';

import {
  getCustomerFinanceAccounts,
  startCustomerInstallmentCheckout,
  type CustomerFinanceAccount,
} from '@/lib/customer/customer-finance';

import {
  Colors,
  Radius,
  Spacing,
  Typography,
} from '@/theme/tokens';

type Agreement = { id: string; signed: boolean; depositDue: number };

function AgreementCards({ onEmpty }: { onEmpty: (empty: boolean) => void }) {
  const [items, setItems] = useState<Agreement[]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const reload = useCallback(async () => {
    const current = ++generation.current;
    try {
      const response = await authenticatedCustomerFetch('/api/public/customer-finance-agreements');
      if (!response.ok) throw new Error();
      const { agreements } = await response.json();
      if (!Array.isArray(agreements)) throw new Error();
      if (current === generation.current) {
        setItems(agreements);
        onEmpty(agreements.length === 0);
        setFailed(false);
      }
    } catch {
      if (current === generation.current) {
        setItems([]);
        onEmpty(false);
        setFailed(true);
      }
    }
  }, [onEmpty]);

  useFocusEffect(useCallback(() => {
    void reload();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void reload();
    });
    return () => {
      sub.remove();
      onEmpty(false);
      generation.current++;
      setItems([]);
    };
  }, [reload, onEmpty]));

  async function openAgreement(id: string) {
    if (busy || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return;
    setBusy(true);
    try {
      await WebBrowser.openBrowserAsync('https://voltemobile.com/account/financing/agreement/' + id);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (failed) return <Card>
    <Text style={styles.helper}>Unable to open financing agreements.</Text>
    <Pressable accessibilityRole="button" style={styles.retry} onPress={() => void reload()}>
      <Text style={styles.retryText}>Retry</Text>
    </Pressable>
  </Card>;

  return <>{items.map(item => <Card key={item.id}>
    <View style={styles.state}>
      <Text style={styles.stateTitle}>{item.signed ? 'Agreement signed' : 'Your agreement is ready'}</Text>
      <View style={{gap:4,paddingVertical:12,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:Colors.border.default}}><Text style={styles.helper}>Device deposit outstanding</Text><Text style={{color:Colors.text.primary,fontSize:30,fontWeight:'700',letterSpacing:-0.8,fontVariant:['tabular-nums']}}>{money(item.depositDue)}</Text></View>
      <Text style={styles.helper}>Review any upfront services in My Account. Sign in with the same VoLTE Mobile account if prompted.</Text>
      <Pressable accessibilityRole="button" style={styles.retry} disabled={busy}
        onPress={() => void openAgreement(item.id)}>
        <Text style={styles.retryText}>{item.signed ? 'View agreement & payment' : 'Review and sign'}</Text>
      </Pressable>
    </View>
  </Card>)}</>;
}

function money(value: number | null) {
  return value === null
    ? 'Unavailable'
    : `J$${value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
}

function paymentDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Unavailable';
  }

  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? 'Unavailable'
    : date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
}

function FinanceCard({
  account,
  onPay,
  busy,
}: {
  onPay: () => void;
  busy: boolean;
  account:
    CustomerFinanceAccount;
}) {
  return (
    <Card>
      <View
        style={
          styles.account
        }
      >
        <View
          style={
            styles.header
          }
        >
          <View
            style={
              styles.heading
            }
          >
            <Text
              style={
                styles.device
              }
            >
              {account.deviceName}
            </Text>

            <Text
              style={
                styles.helper
              }
            >
              Device finance
            </Text>
          </View>

          <Text
            style={
              styles.status
            }
          >
            {account.status}
          </Text>
        </View>

        <View style={styles.balanceBlock}>
          <Text style={styles.balanceLabel}>Outstanding balance</Text>
          <Text style={styles.balance}>{money(account.balanceRemaining)}</Text>
          <Text style={styles.balanceLabel}>Next payment due · {paymentDate(account.nextDueDate)}</Text>
        </View>

        {account.installmentCheckoutEnabled ? (
          <>
          <CheckoutPaymentMethods />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={onPay}
            style={({ pressed }) => [styles.pay, (busy || pressed) && styles.payPressed]}
          >
            <Text style={styles.retryText}>{busy ? 'Opening checkout…' : 'Pay instalment'}</Text>
          </Pressable>
          </>
        ) : null}

        <View style={styles.details}>
          {[
            ['Original financed amount', money(account.originalFinancedAmount)],
            ['Maturity date', paymentDate(account.maturityDate)],
            ['Payment amount', money(account.monthlyPayment)],
            ['Payment frequency', account.paymentFrequency ?? 'Unavailable'],
            ['Term', account.termMonths
              ? `${account.termMonths} ${account.termMonths === 1 ? 'month' : 'months'}`
              : 'Unavailable'],
          ].map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.rowLabel}>{label}</Text>
              <Text style={styles.rowValue}>{value}</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

export default function FinanceScreen() {
  const [noAgreement, setNoAgreement] = useState(false);
  const [noApplication, setNoApplication] = useState(false);
  const [noAcceptedOffer, setNoAcceptedOffer] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    let generation = 0;
    const check = async () => {
      const current = ++generation;
      setNoAcceptedOffer(false);
      try {
        const [welcome, trade] = await Promise.all([
          authenticatedCustomerFetch('/api/public/customer-welcome-offer'),
          authenticatedCustomerFetch('/api/public/customer-trade-up-offers'),
        ]);
        if (!welcome.ok || !trade.ok) return;
        const [a, b] = await Promise.all([welcome.json(), trade.json()]);
        if (active && current === generation && a && 'offer' in a && Array.isArray(b?.offers)) {
          setNoAcceptedOffer(!a.offer?.firstInstallmentWaiver?.acceptedAt &&
            !b.offers.some((offer: { selectedOptionId?: string }) => !!offer.selectedOptionId));
        }
      } catch { /* Hide advertising while customer eligibility is unknown. */ }
    };
    void check();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void check();
    });
    return () => { active = false; sub.remove(); setNoAcceptedOffer(false); };
  }, []));
  const { offerDevice } = useLocalSearchParams<{ offerDevice?: string }>();
  const offeredDevice = typeof offerDevice === 'string' ? offerDevice : undefined;
  const [
    accounts,
    setAccounts,
  ] =
    useState<
      CustomerFinanceAccount[]
    >([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    failed,
    setFailed,
  ] =
    useState(false);

  const [checkoutError, setCheckoutError] = useState('');
  const [paying, setPaying] = useState(false);
  const openingCheckout = useRef(false);

  const load =
    useCallback(
      async () => {
        setLoading(
          true,
        );

        setFailed(
          false,
        );

        try {
          const result =
            await getCustomerFinanceAccounts();

          setAccounts(
            result,
          );
        } catch {
          setAccounts([]);
          setFailed(true);
        } finally {
          setLoading(
            false,
          );
        }
      },
      [],
    );

  useFocusEffect(useCallback(() => {
    void load();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => subscription.remove();
  }, [load]));

  async function pay(accountId: string) {
    if (openingCheckout.current) return;
    openingCheckout.current = true;
    setPaying(true);
    setCheckoutError('');
    try {
      const url = await startCustomerInstallmentCheckout(accountId);
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Secure checkout could not be opened.');
    } finally {
      openingCheckout.current = false;
      setPaying(false);
    }
  }

  return (
    <ShellScreen
      title="Finance"
      description="Device payments and balances"
    >
      {offeredDevice && (
        <Card>
          <View style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={styles.rowValue}>{offeredDevice}</Text>
            <Text style={styles.helper}>Application started. Your document checklist will appear here once VoLTE Mobile completes the profile review.</Text>
          </View>
        </Card>
      )}
      <AgreementCards onEmpty={setNoAgreement} />
      <FinancingDocuments onEmpty={setNoApplication} />
      {noAgreement && noApplication && noAcceptedOffer && !offeredDevice && !loading && !failed ? <DeviceFinanceOffer devices={accounts.map(account => account.deviceName)} /> : null}
      {loading ? (
        <Card>
          <View
            style={
              styles.loading
            }
          >
            <ActivityIndicator />

            <Text
              style={
                styles.helper
              }
            >
              Loading your finance information…
            </Text>
          </View>
        </Card>
      ) : null}

      {!loading &&
      failed ? (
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
              Finance information unavailable
            </Text>

            <Text
              style={
                styles.helper
              }
            >
              We could not load
              your finance accounts
              right now.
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

      {!loading &&
      !failed &&
      accounts.length ===
        0 ? (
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
              No active device finance accounts
            </Text>

            <Text
              style={
                styles.helper
              }
            >
              Active VoLTE Mobile
              device-finance accounts
              will appear here.
            </Text>
          </View>
        </Card>
      ) : null}

      {!loading &&
      !failed &&
      accounts.length > 0 ? (
        <View
          style={
            styles.list
          }
        >
          {accounts.map(
            (account) => (
              <FinanceCard
                key={
                  account.id
                }
                account={
                  account
                }
               onPay={() => void pay(account.id)} busy={paying} />
            ),
          )}
        </View>
      ) : null}

      {checkoutError ? <Card><Text accessibilityLiveRegion="polite" style={styles.helper}>{checkoutError}</Text></Card> : null}
      {accounts.length > 0 && !accounts.some((account) => account.installmentCheckoutEnabled) ? (
        <Card><Text style={styles.helper}>In-app instalment payments are currently unavailable.</Text></Card>
      ) : null}
    </ShellScreen>
  );
}

const styles =
  StyleSheet.create({
    list: {
      gap:
        Spacing.md,
    },

    account: {
      gap:
        Spacing.lg,
    },

    header: {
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

    device: {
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

    balanceBlock: {
      gap: Spacing.xs,
      backgroundColor: '#17121D',
      borderRadius: Radius.lg,
      padding: Spacing.lg,
    },
    balanceLabel: { color: '#E3DAE8', fontSize: Typography.size.bodySmall },
    balance: {
      color: Colors.text.inverse,
      fontSize: 34,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
      letterSpacing: -0.6,
    },
    pay: {
      alignItems: 'center',
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: Colors.brand.secondary,
      minHeight: 48,
      justifyContent: 'center',
    },
    payPressed: { backgroundColor: Colors.brand.secondaryPressed },
    details: {
      borderTopWidth: 1,
      borderTopColor:
        Colors.border.default,
    },

    row: {
      gap: Spacing.xs,
      paddingVertical:
        Spacing.md,
      borderBottomWidth: 1,
      borderBottomColor:
        Colors.border.default,
    },

    rowLabel: {
      color:
        Colors.text.secondary,
      fontSize:
        Typography.size
          .bodySmall,
    },

    rowValue: {
      color:
        Colors.text.primary,
      fontSize:
        Typography.size
          .bodySmall,
      fontWeight:
        '600',
    },

    loading: {
      flexDirection:
        'row',
      alignItems:
        'center',
      gap:
        Spacing.md,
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
      marginTop:
        Spacing.sm,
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

    notice: {
      gap:
        Spacing.sm,
    },

    noticeTitle: {
      color:
        Colors.text.primary,
      fontSize:
        Typography.size.body,
      fontWeight:
        '700',
    },
  });
