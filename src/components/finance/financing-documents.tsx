import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Card } from '@/components/ui/card';
import { authenticatedCustomerFetch } from '@/lib/customer/customer-api';
import { Colors, Radius, Spacing, Typography } from '@/theme/tokens';

const path = '/api/public/customer-finance-documents';
const labels: Record<string, string> = {
  GOVERNMENT_ID: 'Government ID',
  TRN: 'TRN',
  CREDIT_REPORT: 'Credit Report',
  JOB_LETTER: 'Job Letter',
  PROOF_OF_ADDRESS: 'Proof of Address',
  PAYSLIP: 'Payslip',
  GUARANTOR_ID: 'Guarantor ID',
  OTHER: 'Other supporting document',
};

type Checklist = {
  required: string[];
  additional: string[];
  applications: { id: string; application_number: string | null; status: string; canUpload: boolean; received: string[] }[];
};

export function FinancingDocuments() {
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState<{ applicationId: string; documentType: string } | null>(null);

  const load = useCallback(async () => {
    const response = await authenticatedCustomerFetch(path);
    if (!response.ok) throw new Error('Your document checklist could not be loaded.');
    setChecklist(await response.json());
  }, []);

  useFocusEffect(useCallback(() => {
    void load().catch(() => undefined);
    const interval = setInterval(() => { void load().catch(() => undefined); }, 15_000);
    return () => clearInterval(interval);
  }, [load]));

  async function refresh() {
    setBusy(true);
    setMessage('');
    try {
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Your checklist could not be loaded.');
    } finally {
      setBusy(false);
    }
  }

  async function upload(applicationId: string, documentType: string) {
    setBusy(true);
    setUploading({ applicationId, documentType });
    setMessage('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const file = asset.file ?? new File(asset.uri);
      if (file.size === 0) throw new Error('This file is empty or could not be read. Choose it again.');
      if (file.size > 3 * 1024 * 1024) {
        throw new Error('Choose a file no larger than 3 MB.');
      }
      const body = new FormData();
      body.append('applicationId', applicationId);
      body.append('documentType', documentType);
      body.append('file', file, asset.name);
      const response = await authenticatedCustomerFetch(path, { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The document could not be uploaded.');
      await load();
      setMessage('Document received.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The document could not be uploaded.');
    } finally {
      setUploading(null);
      setBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>Financing documents</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={checklist ? 'Refresh document checklist' : 'Load document checklist'}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={() => void refresh()}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{busy && !uploading ? 'Checking…' : checklist ? 'Refresh' : 'Load'}</Text>
        </Pressable>
      </View>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text> : null}
      {checklist?.applications.length === 0 ? (
        <Card><Text style={styles.muted}>No application is ready for document upload yet.</Text></Card>
      ) : null}
      {checklist?.applications.map(application => {
        const total = checklist.required.length;
        const receivedCount = checklist.required.filter(type => application.received.includes(type)).length;
        const progress: `${number}%` = total ? `${(receivedCount / total) * 100}%` : '0%';

        function renderDocument(type: string) {
          const label = labels[type] ?? type;
          const received = application.received.includes(type);
          const active = uploading?.applicationId === application.id && uploading.documentType === type;
          return (
            <View key={type} style={styles.documentRow}>
              <Text style={styles.documentName}>{label}</Text>
              {received ? <Text style={styles.received}>Received</Text> : application.canUpload ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Upload ${label}`}
                  accessibilityState={{ busy: active, disabled: busy }}
                  disabled={busy}
                  onPress={() => void upload(application.id, type)}
                  style={({ pressed }) => [styles.action, styles.upload, pressed && styles.pressed]}
                >
                  <Text style={styles.actionText}>{active ? 'Uploading…' : 'Upload'}</Text>
                </Pressable>
              ) : <Text style={styles.muted}>Pending</Text>}
            </View>
          );
        }

        return (
          <View key={application.id} style={styles.card}>
            <View style={styles.summary}>
              <Text style={styles.muted}>Application reference</Text>
              <Text accessibilityRole="header" style={styles.reference}>
                {application.application_number || 'Financing application'}
              </Text>
              <Text accessibilityLiveRegion="polite" style={styles.stage}>{application.status}</Text>
              {total > 0 ? (
                <View style={styles.progress}>
                  <Text style={styles.muted}>
                    <Text style={styles.count}>{receivedCount} of {total}</Text> required documents received
                  </Text>
                  <View accessibilityRole="progressbar" accessibilityLabel="Required documents received"
                    accessibilityValue={{ min: 0, max: total, now: receivedCount }} style={styles.track}>
                    <View style={[styles.fill, { width: progress }]} />
                  </View>
                </View>
              ) : null}
            </View>
            <View style={styles.content}>
              {total > 0 ? (
                <View>
                  <Text accessibilityRole="header" style={styles.groupTitle}>Required documents</Text>
                  {checklist.required.map(renderDocument)}
                </View>
              ) : null}
              {checklist.additional.length > 0 ? (
                <View>
                  <Text accessibilityRole="header" style={styles.groupTitle}>Additional documents</Text>
                  {checklist.additional.map(renderDocument)}
                </View>
              ) : null}
              {application.canUpload ? <Text style={styles.muted}>PDF, JPG or PNG · up to 3 MB per file</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  title: { flexShrink: 1, color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700' },
  card: {
    backgroundColor: Colors.background.surface, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border.default, overflow: 'hidden',
  },
  summary: {
    backgroundColor: '#F9F4FA', borderTopWidth: 3, borderTopColor: Colors.brand.secondary,
    borderBottomWidth: 1, borderBottomColor: Colors.border.default, padding: Spacing.lg, gap: Spacing.xs,
  },
  reference: { color: Colors.text.primary, fontSize: Typography.size.titleSmall, fontWeight: '700', letterSpacing: -0.3 },
  stage: {
    alignSelf: 'flex-start', backgroundColor: '#F2E2EC', color: '#86154D',
    paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, borderRadius: Radius.pill,
    fontSize: Typography.size.caption, fontWeight: '700', marginTop: Spacing.xs,
  },
  progress: { marginTop: Spacing.sm, gap: Spacing.sm },
  count: { color: Colors.text.primary, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: Radius.pill, overflow: 'hidden', backgroundColor: '#E6DCE9' },
  fill: { height: '100%', borderRadius: Radius.pill, backgroundColor: Colors.brand.secondary },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  groupTitle: { color: Colors.text.primary, fontSize: Typography.size.bodySmall, fontWeight: '700', marginBottom: Spacing.xs },
  documentRow: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    minHeight: 52, gap: Spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border.default,
  },
  documentName: { flexShrink: 1, color: Colors.text.primary, fontSize: Typography.size.bodySmall, fontWeight: '500' },
  muted: { color: '#535C70', fontSize: Typography.size.caption, lineHeight: Typography.lineHeight.caption },
  received: { color: '#146140', fontSize: Typography.size.caption, fontWeight: '700' },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.sm, borderRadius: Radius.sm },
  upload: { backgroundColor: '#F8EDF4' },
  actionText: { color: '#86154D', fontSize: Typography.size.bodySmall, fontWeight: '700' },
  pressed: { backgroundColor: '#F2DFEB' },
  feedback: {
    color: Colors.text.primary, backgroundColor: Colors.background.surface,
    padding: Spacing.md, borderRadius: Radius.md, fontSize: Typography.size.bodySmall,
  },
});
