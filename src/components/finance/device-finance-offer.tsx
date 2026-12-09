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
  description?: string;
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

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>{devices.length ? 'DEVICE UPGRADE' : 'DEVICE FINANCING'}</Text>
      <Text accessibilityRole="header" style={styles.name}>{product.name}</Text>
      {details ? (
        <View style={styles.content}>
          {product.description ? <Text style={styles.body}>{product.description}</Text> : null}
          {Object.entries(product.specs ?? {}).map(([label, value]) => <Text key={label} style={styles.body}>{label} · {value}</Text>)}
          {product.catalogueOptions?.storage?.length ? <Text style={styles.body}>Storage · {product.catalogueOptions.storage.join(', ')}</Text> : null}
          {product.catalogueOptions?.colors?.length ? <Text style={styles.body}>Colours · {product.catalogueOptions.colors.join(', ')}</Text> : null}
          <Text style={styles.body}>Pay in full · {money(product.price)}</Text>
          {product.financingDeposit ? <Text style={styles.body}>Deposit from {money(product.financingDeposit)}</Text> : null}
          {shippingOnly ? <Text style={styles.body}>Shipping only on select variants</Text> : null}
        </View>
      ) : image?.startsWith('https://') ? <Image source={{ uri: image }} resizeMode="contain" style={styles.image} /> : null}
      <Text style={styles.body}>From {money(product.financingFrom)} / month{product.financingTerm ? ` · ${product.financingTerm} months` : ''}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: details }} style={styles.button} onPress={() => setDetails(value => !value)}>
        <Text style={styles.link}>{details ? 'Back to overview' : 'View device details'}</Text>
      </Pressable>
      <Pressable accessibilityRole="link" style={[styles.button, styles.primary]} onPress={() => {
        setLinkError(false);
        void Linking.openURL(`${store}/shop/${product.slug}`).catch(() => setLinkError(true));
      }}>
        <Text style={styles.cta}>Finance this device now</Text>
      </Pressable>
      {linkError ? <Text accessibilityLiveRegion="polite" style={styles.body}>The website couldn’t open. Please try again.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#151220', borderRadius: Radius.lg, borderTopWidth: 3, borderTopColor: Colors.brand.secondary, padding: Spacing.lg, gap: Spacing.sm },
  eyebrow: { color: '#FAB9DB', fontSize: 11, letterSpacing: 1, fontWeight: '700' },
  name: { color: '#fff', fontSize: 22, fontWeight: '700' },
  image: { width: '100%', height: 150 },
  body: { color: '#E3DAE8', fontSize: 14, lineHeight: 20 },
  content: { gap: Spacing.xs, paddingVertical: Spacing.sm },
  button: { minHeight: 44, borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.sm },
  primary: { backgroundColor: Colors.brand.secondaryPressed },
  link: { color: '#FAB9DB', fontWeight: '700' },
  cta: { color: '#fff', fontWeight: '700' },
});
