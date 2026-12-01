import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/theme/tokens';

const wallets = ['Apple Pay', 'Google Pay'];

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
          {wallets.map((wallet) => (
            <View key={wallet} style={styles.wallet}>
              <Text style={styles.walletLabel}>{wallet}</Text>
              <Text style={styles.caption}>Unavailable</Text>
            </View>
          ))}
        </View>
        <Text style={styles.separator}>or pay by card</Text>
        <View style={styles.row}>
          <View style={[styles.method, styles.selected]}>
            <Text style={styles.title}>Card</Text>
            <Text style={styles.caption}>Scotia secure checkout</Text>
          </View>
          <View style={styles.method}>
            <Text style={styles.title}>PayPal</Text>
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
  walletLabel: { color: '#56515A', fontSize: 14, fontWeight: '600' },
  separator: { textAlign: 'center', color: Colors.text.secondary, fontSize: 12 },
  method: { flex: 1, minWidth: 96, padding: 8, gap: 2, borderRadius: 12, backgroundColor: '#F3F0F2', borderWidth: 1, borderColor: 'transparent' },
  selected: { backgroundColor: '#FAF1F6', borderColor: Colors.brand.secondary },
  summary: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E7DCE2', paddingTop: 10 },
});
