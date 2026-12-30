import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge, Button, Card, Group, Modal, Pagination, Select, SimpleGrid,
  Stack, Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { IconBook2, IconPlus, IconSearch } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import { useAuth } from '../../lib/useAuth';

type GkCategory = {
  _id: string;
  name: string;
  nameNepali?: string;
  slug: string;
  parentId?: string | null;
  knowledgeScope?: 'NEPAL' | 'WORLD' | 'IQ';
};
type GkKnowledgeRecord = {
  _id: string;
  knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ';
  categoryId: GkCategory | string;
  subcategoryId?: GkCategory | string;
  topicId?: GkCategory | string;
  recordType: string;
  title: string;
  titleNepali?: string;
  description?: string;
  descriptionNepali?: string;
  attributes?: Array<{ key: string; valueType: string; semanticType?: string; textValue?: string; numberValue?: number; dateValue?: string; dateRangeStart?: string; dateRangeEnd?: string; booleanValue?: boolean; locationName?: string; locationCountry?: string; latitude?: number; longitude?: number; displayValue?: string; displayValueNepali?: string }>;
  sources?: Array<{ name: string; url?: string }>;
  verificationStatus: 'unverified' | 'verified' | 'needs_review';
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  validFrom?: string;
  validUntil?: string;
  seedSource?: string;
};
type PageResponse<T> = { data: T[]; pagination: { total: number; page: number; limit: number; totalPages: number } };
type LinkedNote = { _id: string; title: string; titleNepali?: string; slug: string; publicationStatus: string; verificationStatus: string };

const emptyForm = {
  knowledgeScope: 'NEPAL' as 'NEPAL' | 'WORLD' | 'IQ',
  categoryId: '',
  subcategoryId: '',
  topicId: '',
  recordType: 'GENERAL_FACT',
  title: '',
  titleNepali: '',
  description: '',
  descriptionNepali: '',
  attributeKey: '',
  attributeType: 'TEXT',
  attributeSemanticType: '',
  attributeValue: '',
  attributeValueNepali: '',
  attributeEndValue: '',
  attributeLatitude: '',
  attributeLongitude: '',
  attributeCountry: '',
  sourceName: '',
  sourceUrl: '',
  sourcePublishedAt: '',
  sourceLocator: '',
  seedSource: '',
};

export function GkKnowledgeRecordsPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'platform_admin';
  const [categories, setCategories] = useState<GkCategory[]>([]);
  const [records, setRecords] = useState<GkKnowledgeRecord[]>([]);
  const [scopeFilter, setScopeFilter] = useState<'NEPAL' | 'WORLD' | 'IQ' | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [asOfDate, setAsOfDate] = useState('');
  const [generationLanguage, setGenerationLanguage] = useState<'english' | 'nepali' | 'bilingual'>('english');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [opened, setOpened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importOpened, setImportOpened] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [importPreview, setImportPreview] = useState<{ total: number; ready: number; duplicates: number; inserted: number; rows: Array<{ index: number; title: string; outcome: 'ready' | 'duplicate'; reason?: string }> } | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [linkedNotes, setLinkedNotes] = useState<LinkedNote[]>([]);
  const [notesRecord, setNotesRecord] = useState<GkKnowledgeRecord | null>(null);
  const [notesLoading, setNotesLoading] = useState(false);

  const roots = useMemo(() => categories.filter((item) => !item.parentId && item.knowledgeScope === form.knowledgeScope), [categories, form.knowledgeScope]);
  const subcategories = useMemo(() => categories.filter((item) => item.parentId === form.categoryId), [categories, form.categoryId]);
  const topics = useMemo(() => categories.filter((item) => item.parentId === form.subcategoryId), [categories, form.subcategoryId]);

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await api.get<GkCategory[]>('/gk/categories');
      setCategories(data);
    } catch {
      notifications.show({ title: 'Could not load GK taxonomy', message: 'Refresh and try again.', color: 'red' });
    }
  }, []);

  const loadRecords = useCallback(async (nextPage = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get<PageResponse<GkKnowledgeRecord>>('/gk/knowledge-records', {
        params: {
          page: nextPage,
          limit: 20,
          knowledgeScope: scopeFilter || undefined,
          status: statusFilter || undefined,
          search: search.trim() || undefined,
          asOf: asOfDate || undefined,
        },
      });
      setRecords(data.data);
      setPage(data.pagination.page);
      setTotalPages(Math.max(data.pagination.totalPages, 1));
      setTotal(data.pagination.total);
    } catch {
      notifications.show({ title: 'Could not load knowledge records', message: 'Refresh and try again.', color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [scopeFilter, statusFilter, search, asOfDate]);

  useEffect(() => { void loadCategories(); }, [loadCategories]);
  useEffect(() => { void loadRecords(1); }, [loadRecords]);

  const categoryName = (value?: GkCategory | string) => {
    if (!value) return '—';
    if (typeof value !== 'string') return value.name;
    return categories.find((item) => item._id === value)?.name || '—';
  };

  const createRecord = async () => {
    if (!form.categoryId || !form.title.trim() || !form.recordType.trim() || !form.sourceName.trim()) {
      notifications.show({ title: 'Required information missing', message: 'Choose a category and enter a title, record type and source.', color: 'yellow' });
      return;
    }
    let attributes: Array<Record<string, unknown>> = [];
    if (form.attributeKey.trim()) {
      const key = form.attributeKey.trim();
      switch (form.attributeType) {
        case 'NUMBER':
        case 'YEAR':
          if (!form.attributeValue.trim() || !Number.isFinite(Number(form.attributeValue))) {
            notifications.show({ title: 'Invalid numeric fact', message: 'Enter a valid number or year for this attribute.', color: 'yellow' });
            return;
          }
          attributes = [{ key, valueType: form.attributeType, numberValue: Number(form.attributeValue) }];
          break;
        case 'DATE':
          if (!form.attributeValue) {
            notifications.show({ title: 'Date required', message: 'Choose a date for this attribute.', color: 'yellow' });
            return;
          }
          attributes = [{ key, valueType: 'DATE', dateValue: form.attributeValue }];
          break;
        case 'DATE_RANGE':
          if (!form.attributeValue || !form.attributeEndValue) {
            notifications.show({ title: 'Date range required', message: 'Choose both start and end dates.', color: 'yellow' });
            return;
          }
          attributes = [{ key, valueType: 'DATE_RANGE', dateRangeStart: form.attributeValue, dateRangeEnd: form.attributeEndValue }];
          break;
        case 'BOOLEAN':
          if (!form.attributeValue) {
            notifications.show({ title: 'Boolean value required', message: 'Choose Yes or No.', color: 'yellow' });
            return;
          }
          attributes = [{ key, valueType: 'BOOLEAN', booleanValue: form.attributeValue === 'true' }];
          break;
        case 'LOCATION':
          if (!form.attributeValue.trim()) {
            notifications.show({ title: 'Location required', message: 'Enter the location name.', color: 'yellow' });
            return;
          }
          attributes = [{
            key, valueType: 'LOCATION', locationName: form.attributeValue.trim(),
            locationCountry: form.attributeCountry.trim() || undefined,
            latitude: form.attributeLatitude.trim() ? Number(form.attributeLatitude) : undefined,
            longitude: form.attributeLongitude.trim() ? Number(form.attributeLongitude) : undefined,
          }];
          break;
        default:
          if (form.attributeValue.trim()) attributes = [{ key, valueType: 'TEXT', textValue: form.attributeValue.trim() }];
      }
    }
    if (form.attributeSemanticType) {
      attributes = attributes.map((attribute) => ({ ...attribute, semanticType: form.attributeSemanticType }));
    }
    if (form.attributeValueNepali.trim()) {
      attributes = attributes.map((attribute) => ({ ...attribute, displayValueNepali: form.attributeValueNepali.trim() }));
    }
    if (form.attributeType === 'LOCATION' && Boolean(form.attributeLatitude.trim()) !== Boolean(form.attributeLongitude.trim())) {
      notifications.show({ title: 'Incomplete coordinates', message: 'Enter both latitude and longitude, or leave both blank.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      await api.post('/gk/knowledge-records', {
        knowledgeScope: form.knowledgeScope,
        categoryId: form.categoryId,
        subcategoryId: form.subcategoryId || undefined,
        topicId: form.topicId || undefined,
        recordType: form.recordType.trim().toUpperCase(),
        title: form.title.trim(),
        titleNepali: form.titleNepali.trim() || undefined,
        description: form.description.trim() || undefined,
        descriptionNepali: form.descriptionNepali.trim() || undefined,
        attributes,
        sources: [{ name: form.sourceName.trim(), url: form.sourceUrl.trim() || undefined, publishedAt: form.sourcePublishedAt || undefined, locator: form.sourceLocator.trim() || undefined }],
        seedSource: form.seedSource.trim() || undefined,
        verificationStatus: 'unverified',
        status: 'pending',
      });
      notifications.show({ title: 'Knowledge record submitted', message: 'It is pending fact verification and publication review.', color: 'green' });
      setOpened(false);
      setForm({ ...emptyForm });
      await loadRecords(1);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Could not save record', message: Array.isArray(message) ? message.join(', ') : message || 'Check the selected taxonomy and source.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const previewImport = async () => {
    let items: unknown;
    try {
      items = JSON.parse(importJson);
      if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
        throw new Error('Paste a JSON array containing between 1 and 100 records.');
      }
    } catch (error) {
      notifications.show({ title: 'Invalid import JSON', message: error instanceof Error ? error.message : 'Check the JSON format.', color: 'red' });
      return;
    }
    setImportBusy(true);
    try {
      const { data } = await api.post('/gk/knowledge-records/import', { mode: 'preview', items });
      setImportPreview(data);
      notifications.show({ title: 'Import preview ready', message: `${data.ready} ready · ${data.duplicates} existing duplicates`, color: 'teal' });
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Import preview failed', message: Array.isArray(message) ? message.join(', ') : message || 'Check record fields, sources and taxonomy IDs.', color: 'red' });
      setImportPreview(null);
    } finally {
      setImportBusy(false);
    }
  };

  const applyImport = async () => {
    let items: unknown;
    try { items = JSON.parse(importJson); } catch {
      notifications.show({ title: 'Invalid import JSON', message: 'Correct the JSON and preview again.', color: 'red' });
      return;
    }
    setImportBusy(true);
    try {
      const { data } = await api.post('/gk/knowledge-records/import', { mode: 'apply', items });
      notifications.show({ title: 'Import completed', message: `${data.inserted} records imported as pending review; ${data.duplicates} duplicates skipped.`, color: 'green' });
      setImportOpened(false);
      setImportJson('');
      setImportPreview(null);
      await loadRecords(1);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Import failed', message: Array.isArray(message) ? message.join(', ') : message || 'The import could not be applied.', color: 'red' });
    } finally {
      setImportBusy(false);
    }
  };

  const showLinkedNotes = async (record: GkKnowledgeRecord) => {
    setNotesRecord(record);
    setLinkedNotes([]);
    setNotesLoading(true);
    try {
      const { data } = await api.get<{ items: LinkedNote[] }>('/gk/notes', {
        params: { knowledgeRecordId: record._id, page: 1, limit: 100 },
      });
      setLinkedNotes(data.items || []);
    } catch {
      notifications.show({ title: 'Linked notes unavailable', message: 'Could not retrieve notes referencing this knowledge record.', color: 'red' });
    } finally {
      setNotesLoading(false);
    }
  };

  const generateQuestion = async (record: GkKnowledgeRecord, attributeKey: string) => {
    try {
      await api.post('/gk/questions/generate-from-knowledge', {
        knowledgeRecordId: record._id,
        attributeKey,
        language: generationLanguage,
        difficulty: 'medium',
      });
      notifications.show({
        title: 'Draft question generated',
        message: `A question based on ${record.title} was created and is waiting for question review.`,
        color: 'green',
      });
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({
        title: 'Question generation unavailable',
        message: Array.isArray(message) ? message.join(', ') : message || 'Add more approved records with matching fact attributes.',
        color: 'yellow',
      });
    }
  };

  const verifyRecord = async (record: GkKnowledgeRecord) => {
    try {
      await api.patch(`/gk/knowledge-records/${record._id}`, { verificationStatus: 'verified' });
      notifications.show({ title: 'Fact marked as verified', message: 'It is now eligible for a separate publication approval decision.', color: 'teal' });
      await loadRecords(page);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Verification failed', message: Array.isArray(message) ? message.join(', ') : message || 'Check the source and record details.', color: 'red' });
    }
  };

  const reviewRecord = async (record: GkKnowledgeRecord, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/gk/knowledge-records/${record._id}/review`, { status });
      notifications.show({ title: status === 'approved' ? 'Knowledge record published' : 'Knowledge record rejected', message: 'Review status updated.', color: status === 'approved' ? 'green' : 'orange' });
      await loadRecords(page);
    } catch {
      notifications.show({ title: 'Review failed', message: 'Could not update this knowledge record.', color: 'red' });
    }
  };

  return (
    <div className="page quiz-page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">EduTrack Platform · Independent Public GK</Text>
          <Title order={2}>GK Knowledge Records</Title>
          <Text c="dimmed" mt={6}>Manage verified facts as reusable knowledge. Generate draft MCQs from compatible verified facts; generated questions still require review.</Text>
        </div>
        {canManage && <Group><Button variant="light" onClick={() => { setImportOpened(true); setImportPreview(null); }}>Bulk import</Button><Button leftSection={<IconPlus size={18} />} onClick={() => setOpened(true)}>Add knowledge record</Button></Group>}
      </div>

      <SimpleGrid cols={{ base: 1, sm: 3 }} mb="lg">
        <Card withBorder radius="lg"><Text size="xs" c="dimmed">Knowledge records</Text><Title order={2}>{total}</Title></Card>
        <Card withBorder radius="lg"><Text size="xs" c="dimmed">Taxonomy nodes</Text><Title order={2}>{categories.length}</Title></Card>
        <Card withBorder radius="lg"><Text size="xs" c="dimmed">Knowledge scopes</Text><Title order={2}>Nepal · World</Title></Card>
      </SimpleGrid>

      <Card withBorder radius="lg" p="lg">
        <Group justify="space-between" mb="md">
          <Group><IconBook2 size={20} /><Text fw={700}>Knowledge library</Text></Group>
          <Text size="sm" c="dimmed">{total} records</Text>
        </Group>
        <Group align="end" mb="md" grow>
          <TextInput label="Search" placeholder="Search English or Nepali records" leftSection={<IconSearch size={16} />} value={search} onChange={(event) => setSearch(event.currentTarget.value)} onKeyDown={(event) => { if (event.key === 'Enter') void loadRecords(1); }} />
          <TextInput label="Knowledge valid on" type="date" value={asOfDate} onChange={(event) => setAsOfDate(event.currentTarget.value)} description="Leave blank for facts valid today" />
          <Select label="Question language" value={generationLanguage} onChange={(value) => setGenerationLanguage((value || 'english') as typeof generationLanguage)} data={[{ value: 'english', label: 'English' }, { value: 'nepali', label: 'Nepali' }, { value: 'bilingual', label: 'Bilingual' }]} />
          <Select label="Scope" clearable value={scopeFilter} onChange={(value) => setScopeFilter((value as 'NEPAL' | 'WORLD' | 'IQ' | null) || null)} data={[{ value: 'NEPAL', label: 'Nepal GK' }, { value: 'WORLD', label: 'World GK' }, { value: 'IQ', label: 'IQ & Reasoning' }]} />
          {canManage && <Select label="Status" clearable value={statusFilter} onChange={setStatusFilter} data={['draft', 'pending', 'approved', 'rejected'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />}
          <Button variant="light" onClick={() => void loadRecords(1)}>Apply</Button>
        </Group>
        <Table.ScrollContainer minWidth={850}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Knowledge record</Table.Th><Table.Th>Scope</Table.Th><Table.Th>Taxonomy</Table.Th><Table.Th>Type</Table.Th><Table.Th>Verification</Table.Th><Table.Th>Status</Table.Th><Table.Th>Review</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {records.map((record) => (
                <Table.Tr key={record._id}>
                  <Table.Td>
                    <Text fw={600}>{record.title}</Text>
                    {record.titleNepali && <Text size="xs" c="dimmed">{record.titleNepali}</Text>}
                    {record.seedSource && <Text size="xs" c="dimmed">Batch: {record.seedSource}</Text>}
                    <Button size="compact-xs" variant="subtle" onClick={() => void showLinkedNotes(record)}>Linked notes</Button>
                    {(record.attributes ?? []).map((attribute, index) => {
                      const value = attribute.valueType === 'DATE_RANGE'
                        ? `${attribute.dateRangeStart ? new Date(attribute.dateRangeStart).toLocaleDateString() : '—'} – ${attribute.dateRangeEnd ? new Date(attribute.dateRangeEnd).toLocaleDateString() : '—'}`
                        : attribute.valueType === 'DATE'
                          ? (attribute.dateValue ? new Date(attribute.dateValue).toLocaleDateString() : '—')
                          : attribute.valueType === 'LOCATION'
                            ? [attribute.locationName, attribute.locationCountry].filter(Boolean).join(', ')
                            : attribute.valueType === 'BOOLEAN'
                              ? (attribute.booleanValue ? 'Yes' : 'No')
                              : attribute.valueType === 'YEAR' || attribute.valueType === 'NUMBER'
                                ? String(attribute.numberValue ?? '—')
                                : attribute.textValue ?? '—';
                      const canGenerate = canManage && record.status === 'approved' && record.verificationStatus === 'verified'
                        && ['TEXT', 'NUMBER', 'YEAR', 'DATE', 'BOOLEAN', 'LOCATION'].includes(attribute.valueType);
                      return (
                        <Group key={`${attribute.key}-${index}`} gap={6} wrap="nowrap">
                          <Text size="xs" c="dimmed">{attribute.key}: {value}</Text>
                          {canGenerate && <Button size="compact-xs" variant="subtle" onClick={() => void generateQuestion(record, attribute.key)}>Generate MCQ</Button>}
                        </Group>
                      );
                    })}
                  </Table.Td>
                  <Table.Td><Badge variant="light" color={record.knowledgeScope === 'NEPAL' ? 'teal' : 'blue'}>{record.knowledgeScope}</Badge></Table.Td>
                  <Table.Td><Text size="sm">{categoryName(record.categoryId)} / {categoryName(record.subcategoryId)} / {categoryName(record.topicId)}</Text></Table.Td>
                  <Table.Td><Text size="xs">{record.recordType}</Text></Table.Td>
                  <Table.Td><Badge color={record.verificationStatus === 'verified' ? 'teal' : 'gray'}>{record.verificationStatus}</Badge></Table.Td>
                  <Table.Td><Badge color={record.status === 'approved' ? 'green' : record.status === 'rejected' ? 'red' : 'yellow'}>{record.status}</Badge></Table.Td>
                  <Table.Td>
                    {canManage && record.status === 'pending'
                      ? record.verificationStatus === 'verified'
                        ? <Group gap={4} wrap="nowrap"><Button size="xs" color="green" onClick={() => void reviewRecord(record, 'approved')}>Publish</Button><Button size="xs" color="red" variant="subtle" onClick={() => void reviewRecord(record, 'rejected')}>Reject</Button></Group>
                        : <Button size="xs" variant="light" color="teal" onClick={() => void verifyRecord(record)}>Mark verified</Button>
                      : <Text size="xs" c="dimmed">—</Text>}
                  </Table.Td>
                </Table.Tr>
              ))}
              {!records.length && <Table.Tr><Table.Td colSpan={7}><Text ta="center" c="dimmed" py="lg">{loading ? 'Loading records…' : 'No knowledge records found.'}</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {totalPages > 1 && <Group justify="center" mt="md"><Pagination value={page} onChange={(value) => void loadRecords(value)} total={totalPages} /></Group>}
      </Card>

      <Modal opened={Boolean(notesRecord)} onClose={() => setNotesRecord(null)} title={notesRecord ? "GK Notes linked to: " + notesRecord.title : "Linked GK Notes"} size="lg">
        <Stack>
          {notesLoading ? <Text size="sm" c="dimmed">Loading linked notes…</Text> : linkedNotes.length ? linkedNotes.map((note) => (
            <Card key={note._id} withBorder radius="md" p="sm">
              <Group justify="space-between" align="flex-start">
                <div>
                  <Text fw={600}>{note.title}</Text>
                  {note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>}
                  <Text size="xs" c="dimmed">{note.slug}</Text>
                </div>
                <Stack gap={4} align="flex-end">
                  <Badge color={note.publicationStatus === "published" ? "teal" : "yellow"}>{note.publicationStatus}</Badge>
                  <Badge variant="light">{note.verificationStatus}</Badge>
                </Stack>
              </Group>
            </Card>
          )) : <Text size="sm" c="dimmed">No GK Notes currently reference this knowledge record.</Text>}
        </Stack>
      </Modal>

      <Modal opened={importOpened} onClose={() => { setImportOpened(false); setImportPreview(null); }} title="Bulk import knowledge records" size="xl">
        <Stack>
          <Text size="sm" c="dimmed">Paste a JSON array of knowledge records. Each record must include knowledgeScope, categoryId, recordType, title and at least one source. Imports are always created as pending and need separate fact verification and publication approval. Maximum 100 records per batch.</Text>
          <Textarea minRows={10} autosize value={importJson} onChange={(event) => { setImportJson(event.currentTarget.value); setImportPreview(null); }} placeholder={'[\n  {\n    "knowledgeScope": "NEPAL",\n    "categoryId": "YOUR_CATEGORY_ID",\n    "recordType": "PLACE",\n    "title": "Example place",\n    "attributes": [],\n    "sources": [{ "name": "Official source", "url": "https://example.gov.np" }]\n  }\n]'} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => { setImportOpened(false); setImportPreview(null); }}>Cancel</Button>
            <Button loading={importBusy} onClick={() => void previewImport()}>Preview import</Button>
          </Group>
          {importPreview && <>
            <SimpleGrid cols={3}>
              <Card withBorder><Text size="xs" c="dimmed">Total rows</Text><Title order={3}>{importPreview.total}</Title></Card>
              <Card withBorder><Text size="xs" c="dimmed">Ready to import</Text><Title order={3} c="teal">{importPreview.ready}</Title></Card>
              <Card withBorder><Text size="xs" c="dimmed">Duplicates skipped</Text><Title order={3}>{importPreview.duplicates}</Title></Card>
            </SimpleGrid>
            <Table.ScrollContainer minWidth={500} mah={260}>
              <Table striped>
                <Table.Thead><Table.Tr><Table.Th>Row</Table.Th><Table.Th>Record</Table.Th><Table.Th>Result</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>{importPreview.rows.map((row) => <Table.Tr key={row.index}><Table.Td>{row.index}</Table.Td><Table.Td>{row.title}</Table.Td><Table.Td><Badge color={row.outcome === 'ready' ? 'teal' : 'yellow'}>{row.outcome}</Badge>{row.reason && <Text size="xs" c="dimmed">{row.reason}</Text>}</Table.Td></Table.Tr>)}</Table.Tbody>
              </Table>
            </Table.ScrollContainer>
            <Group justify="flex-end">
              <Button color="teal" disabled={importBusy || importPreview.ready === 0} loading={importBusy} onClick={() => void applyImport()}>Import {importPreview.ready} records</Button>
            </Group>
          </>}
        </Stack>
      </Modal>

      <Modal opened={opened} onClose={() => setOpened(false)} title="Add GK knowledge record" size="lg">
        <Stack>
          <Text size="sm" c="dimmed">Add one fact or entity record. Attach a reliable source. Publication still requires platform review.</Text>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Select label="Knowledge scope" value={form.knowledgeScope} onChange={(value) => setForm((old) => ({ ...old, knowledgeScope: (value || 'NEPAL') as 'NEPAL' | 'WORLD' | 'IQ', categoryId: '', subcategoryId: '', topicId: '' }))} data={[{ value: 'NEPAL', label: 'Nepal GK' }, { value: 'WORLD', label: 'World GK' }, { value: 'IQ', label: 'IQ & Reasoning' }]} />
            <TextInput label="Record type" required value={form.recordType} onChange={(event) => setForm((old) => ({ ...old, recordType: event.currentTarget.value }))} placeholder="PERSON, EVENT, PLACE, RIVER…" />
            <Select label="Category" required value={form.categoryId || null} onChange={(value) => setForm((old) => ({ ...old, categoryId: value || '', subcategoryId: '', topicId: '' }))} data={roots.map((item) => ({ value: item._id, label: item.name }))} />
            <Select label="Subcategory" clearable value={form.subcategoryId || null} onChange={(value) => setForm((old) => ({ ...old, subcategoryId: value || '', topicId: '' }))} data={subcategories.map((item) => ({ value: item._id, label: item.name }))} />
            <Select label="Topic" clearable value={form.topicId || null} onChange={(value) => setForm((old) => ({ ...old, topicId: value || '' }))} data={topics.map((item) => ({ value: item._id, label: item.name }))} />
            <TextInput label="Title (English)" required value={form.title} onChange={(event) => setForm((old) => ({ ...old, title: event.currentTarget.value }))} />
            <TextInput label="Title (Nepali)" value={form.titleNepali} onChange={(event) => setForm((old) => ({ ...old, titleNepali: event.currentTarget.value }))} />
          </SimpleGrid>
          <Textarea label="Description (English)" value={form.description} onChange={(event) => setForm((old) => ({ ...old, description: event.currentTarget.value }))} />
          <Textarea label="Description (Nepali)" value={form.descriptionNepali} onChange={(event) => setForm((old) => ({ ...old, descriptionNepali: event.currentTarget.value }))} />
          <Text fw={600} size="sm">Optional typed fact</Text>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="Attribute key" placeholder="e.g. DATE_OF_BIRTH, CAPITAL_OF" value={form.attributeKey} onChange={(event) => setForm((old) => ({ ...old, attributeKey: event.currentTarget.value }))} />
            <Select label="Semantic answer type (recommended)" clearable value={form.attributeSemanticType || null} onChange={(value) => setForm((old) => ({ ...old, attributeSemanticType: value || '' }))} description="Controls which verified facts may be used as answer choices. Required when the attribute key cannot be safely inferred." data={[
              { value: 'PERSON', label: 'Person' }, { value: 'COUNTRY', label: 'Country' }, { value: 'PROVINCE', label: 'Province' },
              { value: 'DISTRICT', label: 'District' }, { value: 'CITY', label: 'City' }, { value: 'PLACE', label: 'Place' },
              { value: 'CONTINENT', label: 'Continent' }, { value: 'OCEAN', label: 'Ocean' }, { value: 'SEA', label: 'Sea' },
              { value: 'DESERT', label: 'Desert' }, { value: 'ISLAND', label: 'Island' }, { value: 'PENINSULA', label: 'Peninsula' },
              { value: 'RIVER', label: 'River' }, { value: 'LAKE', label: 'Lake' }, { value: 'MOUNTAIN', label: 'Mountain' },
              { value: 'NATIONAL_PARK', label: 'National park' }, { value: 'SPECIES', label: 'Species' },
              { value: 'ORGANISATION', label: 'Organisation' }, { value: 'INSTITUTION', label: 'Institution' }, { value: 'EVENT', label: 'Event' },
              { value: 'TREATY', label: 'Treaty / agreement' }, { value: 'AWARD', label: 'Award' }, { value: 'BOOK', label: 'Book' },
              { value: 'LANGUAGE', label: 'Language' }, { value: 'INVENTION', label: 'Invention' }, { value: 'DISCOVERY', label: 'Discovery' },
              { value: 'SPORT', label: 'Sport' }, { value: 'TOURNAMENT', label: 'Tournament' }, { value: 'NUMBER', label: 'Number' }, { value: 'CURRENCY', label: 'Currency' },
              { value: 'DURATION', label: 'Duration' }, { value: 'DATE', label: 'Date' }, { value: 'YEAR', label: 'Year' },
              { value: 'TEXT', label: 'Text' }, { value: 'BOOLEAN', label: 'Yes / No' },
            ]} />
            <Select label="Value type" value={form.attributeType} onChange={(value) => setForm((old) => ({ ...old, attributeType: value || 'TEXT', attributeValue: '', attributeEndValue: '' }))} data={[
              { value: 'TEXT', label: 'Text' }, { value: 'NUMBER', label: 'Number' }, { value: 'YEAR', label: 'Year' },
              { value: 'DATE', label: 'Date' }, { value: 'DATE_RANGE', label: 'Date range' },
              { value: 'BOOLEAN', label: 'Yes / No' }, { value: 'LOCATION', label: 'Location' },
            ]} />
            {form.attributeType === 'BOOLEAN'
              ? <Select label="Value" placeholder="Choose yes or no" value={form.attributeValue || null} onChange={(value) => setForm((old) => ({ ...old, attributeValue: value || '' }))} data={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} />
              : <TextInput label={form.attributeType === 'LOCATION' ? 'Location name' : form.attributeType === 'DATE' || form.attributeType === 'DATE_RANGE' ? 'Start / date value' : form.attributeType === 'NUMBER' || form.attributeType === 'YEAR' ? 'Numeric value' : 'Text value'} type={form.attributeType === 'DATE' || form.attributeType === 'DATE_RANGE' ? 'date' : form.attributeType === 'NUMBER' || form.attributeType === 'YEAR' ? 'number' : 'text'} value={form.attributeValue} onChange={(event) => setForm((old) => ({ ...old, attributeValue: event.currentTarget.value }))} />}
            {form.attributeType === 'DATE_RANGE' && <TextInput label="End date" type="date" value={form.attributeEndValue} onChange={(event) => setForm((old) => ({ ...old, attributeEndValue: event.currentTarget.value }))} />}
            {form.attributeType === 'LOCATION' && <>
              <TextInput label="Country (optional)" value={form.attributeCountry} onChange={(event) => setForm((old) => ({ ...old, attributeCountry: event.currentTarget.value }))} />
              <TextInput label="Latitude (optional)" type="number" value={form.attributeLatitude} onChange={(event) => setForm((old) => ({ ...old, attributeLatitude: event.currentTarget.value }))} />
              <TextInput label="Longitude (optional)" type="number" value={form.attributeLongitude} onChange={(event) => setForm((old) => ({ ...old, attributeLongitude: event.currentTarget.value }))} />
            </>}
          </SimpleGrid>
          <TextInput label="Nepali display value (optional)" value={form.attributeValueNepali} onChange={(event) => setForm((old) => ({ ...old, attributeValueNepali: event.currentTarget.value }))} description="Used for Nepali and bilingual answer choices. Enter a reviewed translation; the generator will not invent one." />
          <Text fw={600} size="sm">Source and verification</Text>
          <TextInput label="Source name" required value={form.sourceName} onChange={(event) => setForm((old) => ({ ...old, sourceName: event.currentTarget.value }))} placeholder="Official source, book, institution…" />
          <TextInput label="Source URL" value={form.sourceUrl} onChange={(event) => setForm((old) => ({ ...old, sourceUrl: event.currentTarget.value }))} placeholder="https://…" />
          <SimpleGrid cols={{ base: 1, sm: 2 }}><TextInput label="Source publication date (optional)" type="date" value={form.sourcePublishedAt} onChange={(event) => setForm((old) => ({ ...old, sourcePublishedAt: event.currentTarget.value }))} /><TextInput label="Source locator (optional)" value={form.sourceLocator} onChange={(event) => setForm((old) => ({ ...old, sourceLocator: event.currentTarget.value }))} placeholder="Article, page, section, paragraph…" /></SimpleGrid>
          <TextInput label="Seed batch / provenance ID (optional)" value={form.seedSource} onChange={(event) => setForm((old) => ({ ...old, seedSource: event.currentTarget.value }))} placeholder="e.g. nepal-facts-batch-01" description="Identifies the source batch or preparation process." />
          <Group justify="flex-end"><Button variant="default" onClick={() => setOpened(false)}>Cancel</Button><Button loading={saving} onClick={() => void createRecord()}>Submit for review</Button></Group>
        </Stack>
      </Modal>
    </div>
  );
}
