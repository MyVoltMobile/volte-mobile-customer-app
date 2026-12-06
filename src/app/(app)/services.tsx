import { useContext, useState } from 'react';
import { Image } from 'expo-image';
import { usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingFooterInset } from '@/components/shell/floating-footer';
import { Button } from '@/components/ui/button';
import { useEsimHero } from '@/lib/customer/use-esim-hero';
import { Colors, Radius, Spacing } from '@/theme/tokens';

export default function ServicesScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const hero = useEsimHero(require('../../../assets/images/services-safari.jpg'));
  const footerInset = useContext(FloatingFooterInset);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [hoveredService, setHoveredService] = useState<string | null>(null);
  const headlineSize = Math.min(66, (width - insets.left - insets.right - 40) * 0.137);
  const shortcuts = [
    { label: 'My eSIMs', open: () => router.navigate({ pathname: '/esim', params: { section: 'owned' } }) },
    { label: 'My Devices', open: () => router.navigate('/devices') },
    { label: 'My IPTV', open: () => router.navigate('/iptv') },
  ];

  return (
    <View style={styles.screen}>
      {pathname === '/services' && <StatusBar style="light" />}
      <Image
        {...hero}
        style={styles.photo}
        contentFit="cover"
        contentPosition="top"
        accessible={false}
      />
      <View pointerEvents="none" style={styles.fade} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top + 16, Math.min(height * 0.31, width * 0.68)),
            paddingBottom: Math.max(footerInset, insets.bottom) + Spacing.md,
            paddingLeft: Spacing.lg + insets.left,
            paddingRight: Spacing.lg + insets.right,
          },
        ]}
      >
        <View style={styles.offer}>
          <Text style={styles.eyebrow}>Global eSIM</Text>
          <Text accessibilityRole="header" style={[styles.headline, { fontSize: headlineSize }]}>
            {'TRAVEL DATA\nFOR YOUR\nNEXT TRIP!'}
          </Text>
          <Button
            label="Explore plans"
            onPress={() => router.navigate({ pathname: '/esim', params: { section: 'purchase' } })}
          />
        </View>
        <View style={styles.services}>
          <Text accessibilityRole="header" style={styles.heading}>Manage services</Text>
          <View style={styles.panel}>
            {shortcuts.map(({ label, open }, index) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                onPress={open}
                onHoverIn={() => setHoveredService(label)}
                onHoverOut={() => setHoveredService(null)}
                style={index === 0 ? styles.row : [styles.row, styles.divider]}
              >
                {({ pressed }) => (
                  <>
                    <Text style={[styles.rowLabel, (pressed || hoveredService === label) && styles.highlighted]}>
                      {label}
                    </Text>
                    <Text aria-hidden style={styles.chevron}>›</Text>
                  </>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF' },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  fade: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage: 'linear-gradient(180deg, transparent 42%, rgba(15,18,12,0.38) 56%, rgba(255,255,255,0.12) 61%, rgba(255,255,255,0.56) 71%, rgba(255,255,255,0.92) 84%, #FFF 89%)',
  },
  content: { flexGrow: 1, justifyContent: 'flex-end', gap: Spacing.md },
  offer: { alignItems: 'flex-start', gap: Spacing.sm, paddingHorizontal: Spacing.sm },
  eyebrow: { color: '#FFF', fontSize: 20, fontWeight: '500' },
  headline: { color: '#FFF', fontWeight: '400', letterSpacing: -0.8, includeFontPadding: false },
  services: { gap: Spacing.sm },
  heading: { color: '#FFF', fontSize: 20, fontWeight: '600', paddingHorizontal: Spacing.sm },
  panel: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.55)',
    backgroundColor: 'rgba(27,30,24,0.68)',
    paddingHorizontal: Spacing.md,
  },
  row: {
    minHeight: 48,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.5)' },
  rowLabel: { flexShrink: 1, color: '#FFF', fontSize: 16, fontWeight: '600' },
  highlighted: { color: '#FF70B7' },
  chevron: { color: Colors.brand.secondary, fontSize: 26, lineHeight: 28 },
});
