import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { CreditReportConsent } from './credit-report-consent';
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
  consent?: { version: string; sections: { title: string; paragraphs: string[] }[] } | null;
  applications: { id: string; application_number: string | null; status: string; canUpload: boolean; needsConsent?: boolean; received: string[]; replacements?: { type: string; reason: string | null }[]; customerRequest?: string | null }[];
};

export function FinancingDocuments({ onEmpty }: { onEmpty?: (empty: boolean) => void } = {}) {
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [consentId, setConsentId] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const selectedRequest = checklist?.applications.find(application => application.id === requestId);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState<{ applicationId: string; documentType: string } | null>(null);

  const load = useCallback(async () => {
    const response = await authenticatedCustomerFetch(path);
    if (!response.ok) throw new Error('Your document checklist could not be loaded.');
    const next: Checklist = await response.json();
    setChecklist(next);
    onEmpty?.(Array.isArray(next.applications) && next.applications.length === 0);
  }, [onEmpty]);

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
    if (checklist?.applications.find(item => item.id === applicationId)?.needsConsent) {
      setConsentId(applicationId);
      return;
    }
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
      if (data.code === 'CONSENT_REQUIRED') {
        await load();
        setConsentId(applicationId);
        return;
      }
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
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: !collapsed }}
          accessibilityLabel="Financing documents"
          onPress={() => setCollapsed(value => !value)}
          style={styles.sectionToggle}
        >
          <Text style={styles.title}>Financing documents</Text>
          <Text style={styles.actionText}>{collapsed ? 'Show' : 'Hide'}</Text>
        </Pressable>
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
      {consentId && checklist?.consent ? (
        <CreditReportConsent
          key={`${consentId}:${checklist.consent.version}`}
          version={checklist.consent.version}
          sections={checklist.consent.sections}
          onClose={() => setConsentId(null)}
          onAccept={async version => {
            const response = await authenticatedCustomerFetch(path, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ applicationId: consentId, version, channel: 'android', accepted: true }),
            });
            if (!response.ok) { await load(); throw new Error('Consent could not be saved.'); }
            await load();
          }}
        />
      ) : null}
      <Modal visible={Boolean(selectedRequest)} transparent animationType="fade" onRequestClose={() => setRequestId(null)}>
        <View style={styles.scrim}>
          <View style={styles.requestCard} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.reference}>More information needed</Text>
            <Text style={styles.muted}>{selectedRequest?.application_number}</Text>
            <ScrollView style={styles.requestBody}>
              {selectedRequest?.customerRequest ? <Text style={styles.requestText}>{selectedRequest.customerRequest}</Text> : null}
              {selectedRequest?.replacements?.map(({ type, reason }, index) => (
                <View key={`${type}-${index}`} style={styles.requestItem}>
                  <Text style={styles.groupTitle}>{labels[type] ?? type}</Text>
                  <Text style={styles.requestText}>{reason || 'Please upload a replacement.'}</Text>
                </View>
              ))}
              {!selectedRequest?.customerRequest && !selectedRequest?.replacements?.length ? (
                <Text style={styles.requestText}>No request details are available here yet. Contact VoLTE Mobile support for the next step.</Text>
              ) : null}
            </ScrollView>
            <Pressable accessibilityRole="button" onPress={() => setRequestId(null)} style={[styles.action, styles.upload]}>
              <Text style={styles.actionText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      {checklist?.applications.map(application => {
        const total = checklist.required.length;
        const receivedCount = checklist.required.filter(type => application.received.includes(type)).length;
        const progress: `${number}%` = total ? `${(receivedCount / total) * 100}%` : '0%';

        function renderDocument(type: string) {
          const label = labels[type] ?? type;
          const received = application.received.includes(type);
          const replacement = application.replacements?.some(item => item.type === type);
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
                  <Text style={styles.actionText}>{active ? 'Uploading…' : replacement ? 'Replace' : 'Upload'}</Text>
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
              {application.status === 'More information needed' || application.replacements?.length ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="More information needed. View request details"
                  onPress={() => setRequestId(application.id)}
                  style={styles.stageAction}
                >
                  <Text style={styles.stage}>More information needed · View details</Text>
                </Pressable>
              ) : <Text accessibilityLiveRegion="polite" style={styles.stage}>{application.status}</Text>}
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
            {!collapsed ? <View style={styles.content}>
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
            </View> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
  sectionToggle: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  stageAction: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  scrim: { flex: 1, justifyContent: 'center', padding: Spacing.xl, backgroundColor: '#17192299' },
  requestCard: {
    width: '100%', maxWidth: 440, maxHeight: '80%', alignSelf: 'center',
    padding: Spacing.lg, gap: Spacing.sm, borderRadius: Radius.lg, backgroundColor: Colors.background.surface,
  },
  requestBody: { flexGrow: 0 },
  requestItem: { paddingVertical: Spacing.sm },
  requestText: { color: Colors.text.primary, fontSize: Typography.size.bodySmall, lineHeight: Typography.lineHeight.bodySmall },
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
