import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ShellScreen } from '@/components/shell/shell-screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

export default function RewardsScreen() {
  const router = useRouter();

  return (
    <ShellScreen header={
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.title}>Rewards &amp; Points</Text>
        <Text style={styles.subtitle}>Everyday benefits with participating businesses.</Text>
      </View>
    }>
      <Card>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Partner rewards are coming</Text>
          <Text style={styles.body}>
            Participating businesses will offer a discount or points on everyday purchases and services.
          </Text>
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
  section: { gap: Spacing.md },
  heading: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  body: { color: Colors.text.secondary, fontSize: Typography.size.body, lineHeight: Typography.lineHeight.body },
});
