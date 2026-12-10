import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  sections: readonly { title: string; paragraphs: readonly string[] }[];
  version: string;
  onClose: () => void;
  onAccept: (version: string) => Promise<void>;
};

export function CreditReportConsent({ sections, version, onClose, onAccept }: Props) {
  const insets = useSafeAreaInsets();
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canAccept = reachedEnd || (viewport > 0 && content > 0 && content <= viewport + 2);

  async function accept() {
    setSaving(true);
    setError('');
    try {
      await onAccept(version);
      onClose();
    } catch {
      setError('We couldn’t save your consent. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={() => { if (!saving) onClose(); }}>
      <View style={[styles.scrim, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.header}>
            <Text style={[styles.text, styles.brand]}>VoLTE Mobile · Device financing</Text>
            <Text accessibilityRole="header" style={[styles.text, styles.bold]}>Credit Report Review Consent</Text>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.terms}
            onLayout={event => setViewport(event.nativeEvent.layout.height)}
            onContentSizeChange={(_, height) => setContent(height)}
            onScroll={({ nativeEvent }) => {
              if (nativeEvent.contentOffset.y + nativeEvent.layoutMeasurement.height >= nativeEvent.contentSize.height - 2) {
                setReachedEnd(true);
              }
            }}
            scrollEventThrottle={16}>
            {sections.map(section => (
              <View key={section.title} style={styles.section}>
                <Text accessibilityRole="header" style={[styles.text, styles.bold]}>{section.title}</Text>
                {section.paragraphs.map(paragraph => <Text key={paragraph} style={styles.text}>{paragraph}</Text>)}
              </View>
            ))}
          </ScrollView>
          <View style={styles.footer}>
            {error ? <Text accessibilityLiveRegion="polite" style={styles.text}>{error}</Text> : null}
            <Text accessibilityLiveRegion="polite" style={styles.text}>{canAccept ? 'Ready to give consent?' : 'Read to the end to continue.'}</Text>
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" style={styles.button} disabled={saving} onPress={onClose}>
                <Text style={[styles.text, styles.bold]}>Not now</Text>
              </Pressable>
              {canAccept ? (
                <Pressable accessibilityRole="button" accessibilityState={{ busy: saving, disabled: saving }}
                  style={[styles.button, styles.primary]} disabled={saving} onPress={() => void accept()}>
                  <Text style={[styles.text, styles.bold, styles.inverse]}>{saving ? 'Saving…' : 'Accept and continue'}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'center', paddingHorizontal: 16, backgroundColor: '#20102A99' },
  card: { width: '100%', maxWidth: 460, maxHeight: '100%', alignSelf: 'center', borderRadius: 16, overflow: 'hidden', backgroundColor: '#FFF', borderTopWidth: 3, borderTopColor: '#A81B68' },
  header: { padding: 14, gap: 3, backgroundColor: '#FBF7FB' },
  text: { color: '#21152A', fontSize: 12, lineHeight: 19 },
  brand: { color: '#862052', fontWeight: '700' },
  bold: { fontWeight: '800' },
  inverse: { color: '#FFF' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  terms: { padding: 14, gap: 12 },
  section: { gap: 4 },
  footer: { padding: 14, gap: 7, backgroundColor: '#FBF7FB', borderTopWidth: 1, borderTopColor: '#E7DCE9' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
  button: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#E7DCE9', backgroundColor: '#FFF' },
  primary: { backgroundColor: '#941456', borderColor: '#941456' },
});
