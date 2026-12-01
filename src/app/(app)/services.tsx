import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useEsimHero } from '@/lib/customer/use-esim-hero';
import { ShellScreen } from '@/components/shell/shell-screen';
import { Button } from '@/components/ui/button';
import { Colors, Radius, Spacing } from '@/theme/tokens';

export default function ServicesScreen() {
  const router = useRouter();
  const hero = useEsimHero();
  const shortcuts = [
    { label: 'My eSIMs', open: () => router.navigate({ pathname: '/esim', params: { section: 'owned' } }) },
    { label: 'My Devices', open: () => router.navigate('/devices') },
    { label: 'My IPTV', open: () => router.navigate('/iptv') },
  ];

  return (
    <ShellScreen appearance="edge">
      <View style={styles.hero}>
        <Image {...hero} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        <Image source={require('../../../assets/images/services-photo-fade.png')}
          accessible={false} pointerEvents="none" contentFit="fill" style={styles.fade} />
        <View style={styles.caption}>
          <Text accessibilityRole="header" style={styles.title}>Global eSIM</Text>
          <Text style={styles.subtitle}>Travel data for your next trip.</Text>
          <Button label="Explore plans" onPress={() => router.navigate({ pathname: '/esim', params: { section: 'purchase' } })} />
        </View>
      </View>
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.heading}>Manage services</Text>
        <View style={styles.shortcuts}>
          {shortcuts.map(({ label, open }) => (
            <Pressable key={label} accessibilityRole="button" onPress={open}
              style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
              <Text style={styles.tileText}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" style={styles.lineup}
          onPress={() => router.navigate({ pathname: '/iptv', params: { section: 'lineup' } })}>
          <Text style={styles.heading}>Channel lineup</Text>
          <Text importantForAccessibility="no" style={styles.chevron}>›</Text>
        </Pressable>
      </View>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 390, backgroundColor: '#151217', justifyContent: 'flex-end' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '72%' },
  caption: { padding: Spacing.xl, gap: Spacing.sm, alignItems: 'flex-start' },
  title: { color: '#FFF', fontSize: 28, fontWeight: '600' },
  subtitle: { color: '#FFF', fontSize: 15 },
  panel: { padding: Spacing.lg, gap: Spacing.lg, backgroundColor: '#FFF', borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, marginTop: -10 },
  heading: { color: Colors.text.primary, fontSize: 20, fontWeight: '600' },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  tile: { flex: 1, minWidth: 84, minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md, padding: Spacing.sm, backgroundColor: '#F8EDF3' },
  tileText: { textAlign: 'center', color: Colors.text.primary, fontWeight: '600', fontSize: 14 },
  lineup: { minHeight: 52, borderTopWidth: StyleSheet.hairlineWidth, borderColor: Colors.border.default, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  chevron: { fontSize: 24, color: Colors.brand.secondary },
  pressed: { opacity: 0.7 },
});
