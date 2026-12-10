import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing } from '@/theme/tokens';

const store = 'https://voltemobile.com';
const featured = ['galaxy-s26-ultra', 'samsung-galaxy-z-flip8'];
type Product = {
  slug: string;
  name: string;
  price: number;
  financeEligible: boolean;
  financingFrom: number;
  financingTerm?: number;
  financingDeposit?: number;
  image?: string;
  specs?: Record<string, string>;
  catalogueOptions?: { storage?: string[]; colors?: string[] };
  stockStatus?: string;
  supplierVariants?: unknown[];
};

function isUpgrade(product: Product, current: string) {
  const name = current.toLowerCase();
  const series = name.match(/\bgalaxy\s+s(\d{2})\b/);
  const flip = name.match(/\bz\s*flip\s*(\d+)\b/);
  if (series) return product.slug === featured[0] && Number(series[1]) < 26;
  if (flip) return product.slug === featured[1] && Number(flip[1]) < 8;
  return /\bgalaxy\s+a\d{2}\b/.test(name);
}

export function DeviceFinanceOffer({ devices }: { devices: string[] }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [details, setDetails] = useState(false);
  const [linkError, setLinkError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(store + '/api/catalog', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!controller.signal.aborted && Array.isArray(data?.products)) {
          setProducts(data.products.filter((item: Product) =>
            featured.includes(item.slug) && item.financeEligible === true &&
            typeof item.name === 'string' && item.price > 0 && item.financingFrom > 0 &&
            (item.stockStatus !== 'out_of_stock' || Boolean(item.supplierVariants?.length))));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const product = featured.map(slug => products.find(item => item.slug === slug))
    .find(item => item && devices.every(device => isUpgrade(item, device)));
  if (!product) return null;
  const image = product.image?.startsWith('/') ? store + product.image : product.image;
  const money = (amount: number) => `JMD ${amount.toLocaleString('en-JM')}`;
  const shippingOnly = product.stockStatus === 'out_of_stock' && Boolean(product.supplierVariants?.length);

  const storage = product.catalogueOptions?.storage?.join(' · ');
  const colours = product.catalogueOptions?.colors?.join(', ');
  const highlights = [
    ['Display', product.specs?.['Main display'] ?? product.specs?.Display],
    ['Camera', product.specs?.Camera ?? product.specs?.['Main camera']],
    ['Battery', product.specs?.Battery],
  ].filter(([, value]) => Boolean(value));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>{devices.length ? 'DEVICE UPGRADE' : 'DEVICE FINANCING'}</Text>
        <Text accessibilityRole="header" style={styles.name}>{product.name}</Text>
      </View>

      {details ? (
        <View style={styles.details}>
          {highlights.length ? (
            <View style={styles.group}>
              <Text accessibilityRole="header" style={styles.groupTitle}>Highlights</Text>
              {highlights.map(([label, value]) => (
                <View key={label} style={styles.spec}>
                  <Text style={styles.label}>{label}</Text>
                  <Text style={styles.value}>{value}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {storage || colours ? (
            <View style={styles.group}>
              <Text accessibilityRole="header" style={styles.groupTitle}>Available options</Text>
              {storage ? <View style={styles.spec}><Text style={styles.label}>Storage</Text><Text style={styles.value}>{storage}</Text></View> : null}
              {colours ? <View style={styles.spec}><Text style={styles.label}>Colours</Text><Text style={styles.value}>{colours}</Text></View> : null}
            </View>
          ) : null}
          <View style={styles.group}>
            <Text accessibilityRole="header" style={styles.groupTitle}>Purchase details</Text>
            <View style={styles.spec}><Text style={styles.label}>Pay in full</Text><Text style={styles.value}>{money(product.price)}</Text></View>
            {product.financingDeposit ? <View style={styles.spec}><Text style={styles.label}>Deposit from</Text><Text style={styles.value}>{money(product.financingDeposit)}</Text></View> : null}
            {shippingOnly ? <Text style={styles.body}>Shipping only on select variants</Text> : null}
          </View>
        </View>
      ) : image?.startsWith('https://') ? (
        <View style={styles.stage}>
          <View style={styles.halo} />
          <Image accessibilityLabel={product.name} source={{ uri: image }} resizeMode="contain" style={styles.image} />
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.pricePanel}>
          <Text style={styles.body}>Finance from</Text>
          <View style={styles.priceLine}>
            <Text style={styles.amount}>{money(product.financingFrom)}</Text>
            <Text style={styles.body}>/ month</Text>
          </View>
          {product.financingTerm ? <Text style={styles.body}>Over {product.financingTerm} months</Text> : null}
        </View>
        <Pressable accessibilityRole="link" style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]} onPress={() => {
          setLinkError(false);
          void Linking.openURL(`${store}/shop/${product.slug}`).catch(() => setLinkError(true));
        }}>
          <Text style={styles.cta}>Finance this device now</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: details }} style={styles.button} onPress={() => setDetails(value => !value)}>
          <Text style={styles.link}>{details ? 'Back to overview' : 'View device details'}</Text>
        </Pressable>
        {linkError ? <Text accessibilityLiveRegion="polite" style={styles.body}>The website couldn’t open. Please try again.</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#151220', borderRadius: Radius.lg, borderTopWidth: 3, borderTopColor: Colors.brand.secondary, overflow: 'hidden' },
  header: { padding: Spacing.lg, gap: Spacing.xs },
  eyebrow: { color: '#FAB9DB', fontSize: 11, letterSpacing: 1.4, fontWeight: '700' },
  name: { color: '#fff', fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  stage: { height: 228, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#1D192B' },
  halo: { position: 'absolute', width: 206, height: 206, borderRadius: 103, backgroundColor: '#302741' },
  image: { width: '100%', height: '100%', transform: [{ scale: 1.25 }] },
  footer: { padding: Spacing.lg, gap: Spacing.sm },
  pricePanel: { gap: Spacing.xs, paddingBottom: Spacing.sm },
  priceLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: Spacing.sm },
  amount: { color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  body: { color: '#D4CADA', fontSize: 13, lineHeight: 19 },
  details: { paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  group: { borderRadius: Radius.md, backgroundColor: '#211B2D', padding: Spacing.md, gap: Spacing.sm },
  groupTitle: { color: '#FAB9DB', fontSize: 13, fontWeight: '700' },
  spec: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#51445B', paddingTop: Spacing.sm },
  label: { flex: 1, color: '#D4CADA', fontSize: 13, lineHeight: 19 },
  value: { flex: 2, color: '#fff', fontSize: 13, lineHeight: 19, fontWeight: '600' },
  button: { minHeight: 44, borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm },
  primary: { backgroundColor: Colors.brand.secondaryPressed },
  pressed: { opacity: 0.8 },
  link: { color: '#FAB9DB', fontWeight: '700' },
  cta: { color: '#fff', fontWeight: '700', textAlign: 'center' },
});
