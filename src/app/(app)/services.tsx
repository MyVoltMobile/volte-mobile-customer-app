import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useEsimHero } from '@/lib/customer/use-esim-hero';
import { ShellScreen } from '@/components/shell/shell-screen';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

const services = [
  { title: 'My Devices', description: 'View devices linked to your account.', route: '/devices' },
  { title: 'My IPTV', description: 'Manage your package, renewal and channel lineup.', route: '/iptv' },
] as const;

export default function ServicesScreen() {
  const router = useRouter();
  const hero = useEsimHero();

  return (
    <ShellScreen title="Services">
      <Pressable
        accessibilityRole="button"
        onPress={() => router.navigate('/esim')}
        style={({ pressed }) => [styles.feature, pressed && styles.pressed]}
      >
        <Image
          {...hero}
          style={styles.photo}
          contentFit="cover"
          contentPosition="top"
          accessible={false}
        />
        <View style={styles.featureBody}>
          <View style={styles.copy}>
            <Text style={styles.featureTitle}>Global eSIM</Text>
            <Text style={styles.featureDescription}>Shop travel data or manage your plans.</Text>
          </View>
          <Text accessible={false} style={styles.featureArrow}>→</Text>
        </View>
      </Pressable>

      <View style={styles.list}>
        {services.map(({ title, description, route }) => (
          <Pressable
            key={route}
            accessibilityRole="button"
            onPress={() => router.navigate(route)}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>{title}</Text>
              <Text style={styles.description}>{description}</Text>
            </View>
            <Text accessible={false} style={styles.arrow}>›</Text>
          </Pressable>
        ))}
      </View>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  feature: { borderRadius: Radius.xl, overflow: 'hidden', backgroundColor: '#17121D' },
  pressed: { opacity: 0.85 },
  photo: { width: '100%', aspectRatio: 2.15 },
  featureBody: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg },
  featureTitle: { color: Colors.text.inverse, fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  featureDescription: { color: '#E3DAE8', fontSize: Typography.size.bodySmall, lineHeight: 20 },
  featureArrow: { color: '#F3AFD0', fontSize: 24 },
  list: { gap: Spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.background.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border.default,
  },
  rowPressed: { backgroundColor: Colors.background.subtle },
  copy: { flex: 1, gap: Spacing.xs },
  rowTitle: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  description: { color: Colors.text.secondary, fontSize: Typography.size.bodySmall, lineHeight: 20 },
  arrow: { color: Colors.brand.secondary, fontSize: 26 },
});
