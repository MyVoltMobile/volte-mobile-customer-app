import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/theme/tokens';

const wallets = [
  { label: 'Apple Pay', logo: require('../../../assets/brand/payment/apple-pay.svg') },
  { label: 'Google Pay', logo: require('../../../assets/brand/payment/google-pay.png') },
] as const;

const paypalLogo = require('../../../assets/brand/payment/paypal.svg');

export function CheckoutPaymentMethods({ amount }: { amount?: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.panel}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
        onPress={() => setExpanded((open) => !open)} style={styles.trigger}>
        <View style={styles.copy}>
          <Text style={styles.title}>Payment details</Text>
          <Text style={styles.caption}>Card via Scotia</Text>
        </View>
        <Text accessible={false} style={styles.chevron}>{expanded ? '⌄' : '›'}</Text>
      </Pressable>
      {expanded && <View style={styles.body}>
        <Text accessibilityRole="header" style={styles.title}>Pay with</Text>
        <View style={styles.row}>
          {wallets.map(({ label, logo }) => (
            <View key={label} style={styles.wallet} accessible accessibilityLabel={label + ", unavailable"} accessibilityState={{ disabled: true }}>
              <Image source={logo} style={styles.walletMark} contentFit="contain" accessible={false} />
              <Text style={styles.caption}>Unavailable</Text>
            </View>
          ))}
        </View>
        <View style={styles.divider}>
          <View style={styles.rule} />
          <Text style={styles.caption}>OR</Text>
          <View style={styles.rule} />
        </View>
        <View style={styles.row}>
          <View style={[styles.method, styles.selected]}>
            <Text style={styles.title}>Card</Text>
            <Text style={styles.caption}>Scotia secure checkout</Text>
          </View>
          <View style={styles.method}>
            <Image source={paypalLogo} style={styles.walletMark} contentFit="contain" accessibilityLabel="PayPal" />
            <Text style={styles.caption}>Unavailable</Text>
          </View>
        </View>
        <Text style={styles.caption}>Enter card and billing details in Scotia checkout.</Text>
        {amount && <View style={styles.summary}>
          <Text style={styles.title}>Payment amount</Text>
          <Text style={styles.title}>{amount}</Text>
        </View>}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: '#FFF', borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: '#E7DCE2' },
  trigger: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  copy: { flex: 1, gap: 2 },
  title: { color: Colors.text.primary, fontSize: 14, fontWeight: '600' },
  caption: { color: Colors.text.secondary, fontSize: 12, lineHeight: 17 },
  chevron: { color: Colors.brand.secondary, fontSize: 22 },
  body: { padding: 12, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E7DCE2' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wallet: { flex: 1, minWidth: 96, alignItems: 'center', padding: 8, gap: 2, borderRadius: 12, backgroundColor: '#F3F0F2' },
  walletMark: { width: 72, height: 32 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#E7DCE2' },
  method: { flex: 1, minWidth: 96, padding: 8, gap: 2, borderRadius: 12, backgroundColor: '#F3F0F2', borderWidth: 1, borderColor: 'transparent' },
  selected: { backgroundColor: '#FAF1F6', borderColor: Colors.brand.secondary },
  summary: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E7DCE2', paddingTop: 10 },
});
