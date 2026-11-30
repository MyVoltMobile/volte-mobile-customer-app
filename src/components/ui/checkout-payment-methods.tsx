import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

const wallets = ['Apple Pay', 'Google Pay', 'PayPal'];

export function CheckoutPaymentMethods() {
  return (
    <View style={styles.methods}>
      <Text style={styles.card}>Credit card · Scotia secure checkout</Text>
      <View style={styles.wallets}>
        {wallets.map((wallet) => (
          <Text key={wallet} accessibilityState={{ disabled: true }} style={styles.wallet}>
            {wallet} · Unavailable
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  methods: { gap: Spacing.sm },
  card: { color: Colors.text.primary, fontSize: Typography.size.bodySmall, fontWeight: '700' },
  wallets: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  wallet: {
    color: Colors.text.secondary,
    fontSize: Typography.size.caption,
    backgroundColor: Colors.background.subtle,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
});
