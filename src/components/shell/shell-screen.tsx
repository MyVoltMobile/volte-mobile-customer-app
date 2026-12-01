import { useContext } from 'react';
import { FloatingFooterInset } from './floating-footer';
import type { ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Colors,
  Radius,
  Spacing,
  Typography,
} from '@/theme/tokens';

type ShellScreenProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  header?: ReactNode;
  children?: ReactNode;
  scroll?: boolean;
  appearance?: 'light' | 'dark' | 'edge' | 'dark-edge';
  headerVariant?: 'plain' | 'feature';
  headerAlign?: 'left' | 'center';
};

export function ShellScreen({
  eyebrow,
  title,
  description,
  header,
  children,
  scroll = true,
  appearance = 'light',
  headerVariant = 'plain',
  headerAlign = 'left',
}: ShellScreenProps) {
  const footerInset = useContext(FloatingFooterInset);
  const footerSpacing = footerInset ? { paddingBottom: footerInset + Spacing.lg } : undefined;
  const edge = appearance === 'edge' || appearance === 'dark-edge';
  const dark = appearance === 'dark' || appearance === 'dark-edge';
  const content = (
    <View style={[styles.content, edge && styles.edgeContent, appearance === 'dark-edge' && styles.fullWidth]}>
      <View
        style={[
          styles.header,
          headerVariant === 'feature' && styles.featureHeader,
          headerAlign === 'center' &&
            styles.headerCentered,
        ]}
      >
        {header}

        {eyebrow ? (
          <Text
            style={[
              styles.eyebrow,
              headerVariant === 'feature' && styles.featureEyebrow,
              headerAlign === 'center' &&
                styles.textCentered,
            ]}
          >
            {eyebrow}
          </Text>
        ) : null}

        {title ? (
          <Text
            accessibilityRole="header"
            style={[
              styles.title,
              headerVariant === 'feature' && styles.featureTitle,
              headerAlign === 'center' && styles.textCentered,
            ]}
          >
            {title}
          </Text>
        ) : null}

        {description ? (
          <Text
            style={[
              styles.description,
              headerVariant === 'feature' && styles.featureDescription,
              headerAlign === 'center' &&
                styles.textCentered,
            ]}
          >
            {description}
          </Text>
        ) : null}
      </View>

      {children}
    </View>
  );

  return (
    <SafeAreaView edges={footerInset ? ['top', 'left', 'right'] : undefined} style={[styles.safeArea, dark && styles.dark]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, edge && styles.edgeSpacing, footerSpacing]}
          keyboardShouldPersistTaps="handled"
        >
          {content}
        </ScrollView>
      ) : (
        <View style={[styles.fixedContent, footerSpacing]}>
          {content}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dark: { backgroundColor: '#151217' },
  edgeSpacing: { paddingHorizontal: 0, paddingTop: 0 },
  edgeContent: { gap: 0 },
  fullWidth: { maxWidth: '100%' },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background.app,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
  },

  fixedContent: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
  },

  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    gap: Spacing.md,
  },

  header: {
    width: '100%',
    gap: Spacing.md,
  },

  featureHeader: {
    backgroundColor: '#17121D',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.xs,
  },

  featureEyebrow: { color: '#F3AFD0' },

  featureTitle: {
    color: Colors.text.inverse,
    fontSize: Typography.size.display,
    lineHeight: Typography.lineHeight.display,
    fontWeight: '600',
    letterSpacing: -0.8,
  },

  featureDescription: { color: '#E3DAE8' },

  headerCentered: {
    alignItems: 'center',
  },

  textCentered: {
    textAlign: 'center',
  },

  eyebrow: {
    color: Colors.brand.primary,
    fontSize: Typography.size.caption,
    lineHeight: Typography.lineHeight.caption,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  title: {
    color: Colors.text.primary,
    fontSize: Typography.size.title,
    lineHeight: Typography.lineHeight.title,
    fontWeight: '700',
  },

  description: {
    color: Colors.text.secondary,
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
  },
});
