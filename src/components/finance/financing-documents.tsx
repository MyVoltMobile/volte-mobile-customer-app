import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { authenticatedCustomerFetch } from '@/lib/customer/customer-api';
import { Colors } from '@/theme/tokens';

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
    setMessage('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset.size != null && asset.size > 3 * 1024 * 1024) {
        throw new Error('Choose a file no larger than 3 MB.');
      }
      const body = new FormData();
      body.append('applicationId', applicationId);
      body.append('documentType', documentType);
      if (asset.file) body.append('file', asset.file, asset.name);
      else body.append('file', { uri: asset.uri, name: asset.name, type: asset.mimeType ?? 'application/octet-stream' } as unknown as Blob);
      const response = await authenticatedCustomerFetch(path, { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The document could not be uploaded.');
      await load();
      setMessage('Document received.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The document could not be uploaded.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={{ gap: 12 }}>
        <View style={{ backgroundColor: "#101426", borderRadius: 12, padding: 16, borderBottomWidth: 3, borderBottomColor: "#e52c86", gap: 5 }}>
          <Text accessibilityRole="header" style={{ color: "#ffffff", fontSize: 19, fontWeight: "700" }}>Financing documents</Text>
          <Text style={{ color: "#c1cada" }}>Upload your documents and track your application.</Text>
        </View>
        <Button label={checklist ? 'Refresh checklist' : 'View checklist'} variant="secondary"
          disabled={busy} onPress={() => void refresh()} />
        {message ? <Text accessibilityLiveRegion="polite" style={{ color: Colors.text.primary }}>{message}</Text> : null}
        {checklist?.applications.length === 0 ? (
          <Text style={{ color: Colors.text.primary }}>No application is ready for document upload yet.</Text>
        ) : null}
        {checklist?.applications.map(application => (
          <View key={application.id} style={{ gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: "#ccd3e1" }}>
            <Text accessibilityRole="header" style={{ color: Colors.text.primary, fontWeight: '700' }}>
              {application.application_number || 'Financing application'}
            </Text>
            <Text accessibilityLiveRegion="polite" style={{ color: "#9b1557", fontWeight: "700" }}>{application.status}</Text>
            <Text style={{ color: Colors.text.primary }}>
              {checklist.required.filter(type => application.received.includes(type)).length}/{checklist.required.length} required documents received
            </Text>
            {[...checklist.required, ...checklist.additional].map(type => {
              const received = application.received.includes(type);
              const status = received ? 'Received' : checklist.required.includes(type) ? 'Required' : 'Additional';
              return (
                <View key={type} style={{ gap: 4 }}>
                  <Text style={{ color: Colors.text.primary }}>{labels[type] ?? type} · {status}</Text>
                  {application.canUpload && !received ? (
                    <Button label={`Upload ${labels[type] ?? type}`} variant="secondary" disabled={busy}
                      onPress={() => void upload(application.id, type)} />
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </Card>
  );
}
