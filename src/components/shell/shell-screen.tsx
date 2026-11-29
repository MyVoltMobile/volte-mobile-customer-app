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
  headerVariant = 'plain',
  headerAlign = 'left',
}: ShellScreenProps) {
  const content = (
    <View style={styles.content}>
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
    <SafeAreaView style={styles.safeArea}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {content}
        </ScrollView>
      ) : (
        <View style={styles.fixedContent}>
          {content}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    fontWeight: '800',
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
