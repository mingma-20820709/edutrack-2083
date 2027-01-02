import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, Group, Modal, MultiSelect, Select, Stack, Text, TextInput, Textarea, Title } from '@mantine/core';
import { IconBook2, IconEdit, IconPlus, IconRefresh, IconHistory } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

type Note = {
  _id: string; title: string; titleNepali?: string; slug: string; summary: string; summaryNepali?: string;
  knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ'; publicationStatus: string; verificationStatus: string;
  categoryIds: string[]; entityIds: string[]; knowledgeRecordIds: string[];
  sourceIds?: string[]; geographicProfileIds?: string[]; communityProfileIds?: string[];
  comparisonSnapshotIds?: string[]; questionIds?: string[];
  sections?: Array<{ heading: string; headingNepali?: string; body: string; bodyNepali?: string; order?: number }>;
  contentVersion?: number;
};
type Category = { _id: string; name: string; knowledgeScope?: string; parentId?: string | null };
type Entity = { _id: string; entityType: string; names: { primary: string; english?: string } };
type Fact = { _id: string; title: string; knowledgeScope: string };
type Source = { _id: string; title: string; publisher?: string; sourceCode?: string };
type GeographicProfile = { _id: string; featureEntityId: string | { _id: string }; featureType: string };
type CommunityProfile = { _id: string; communityEntityId: string | { _id: string } };
type ComparisonSnapshot = { _id: string; comparisonCode: string; scope: string; entityType: string; referenceDate: string };
type ComparisonDefinition = { comparisonCode: string; knowledgeScopes: Array<'NEPAL' | 'WORLD' | 'IQ'> };
type Question = { _id: string; text: string; textNepali?: string; type: string; status: string; categoryId: string | { _id: string } };

async function fetchAllPages<T>(url: string, params: Record<string, string | number | undefined> = {}) {
  const first = await api.get<{ items: T[]; pages: number }>(url, { params: { ...params, page: 1, limit: 100 } });
  const later = await Promise.all(Array.from(
    { length: Math.max(0, first.data.pages - 1) },
    (_, index) => api.get<{ items: T[] }>(url, { params: { ...params, page: index + 2, limit: 100 } }),
  ));
  return [...(first.data.items || []), ...later.flatMap((response) => response.data.items || [])];
}

async function fetchAllDataPages<T>(url: string, params: Record<string, string | number | undefined> = {}) {
  const first = await api.get<{ data: T[]; pagination: { totalPages: number } }>(url, { params: { ...params, page: 1, limit: 100 } });
  const later = await Promise.all(Array.from(
    { length: Math.max(0, (first.data.pagination?.totalPages || 1) - 1) },
    (_, index) => api.get<{ data: T[] }>(url, { params: { ...params, page: index + 2, limit: 100 } }),
  ));
  return [...(first.data.data || []), ...later.flatMap((response) => response.data.data || [])];
}

export function GkNotesPage() {
  const { user } = useAuth();
  const isPlatformAdmin = user?.role === 'platform_admin';
  const [notes, setNotes] = useState<Note[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [geographicProfiles, setGeographicProfiles] = useState<GeographicProfile[]>([]);
  const [communityProfiles, setCommunityProfiles] = useState<CommunityProfile[]>([]);
  const [comparisonSnapshots, setComparisonSnapshots] = useState<ComparisonSnapshot[]>([]);
  const [comparisonDefinitions, setComparisonDefinitions] = useState<ComparisonDefinition[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [scope, setScope] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [referenceType, setReferenceType] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [opened, setOpened] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [historyOpened, setHistoryOpened] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyNoteTitle, setHistoryNoteTitle] = useState('');
  const [history, setHistory] = useState<Array<{ _id: string; contentVersion: number; action: string; editedBy: string | { _id: string }; createdAt: string; snapshot: any }>>([]);
  const [form, setForm] = useState({
    title: '', titleNepali: '', slug: '', summary: '', summaryNepali: '',
    knowledgeScope: 'NEPAL' as 'NEPAL' | 'WORLD' | 'IQ',
    categoryIds: [] as string[], entityIds: [] as string[], knowledgeRecordIds: [] as string[],
    sourceIds: [] as string[], geographicProfileIds: [] as string[], communityProfileIds: [] as string[],
    comparisonSnapshotIds: [] as string[], questionIds: [] as string[],
    sections: [] as Array<{ heading: string; headingNepali?: string; body: string; bodyNepali?: string; order?: number }>,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [noteResponse, categoryResponse, entityResponse, factResponse, sourceResponse, geographicResponse, communityResponse, comparisonResponse, definitionResponse, questionResponse] = await Promise.all([
        fetchAllPages<Note>('/gk/notes', { knowledgeScope: scope || undefined, search: search.trim() || undefined, ...(referenceType && referenceId ? { [referenceType]: referenceId } : {}) }),
        api.get<Category[]>('/gk/categories'),
        fetchAllPages<Entity>('/gk/entities'),
        fetchAllDataPages<Fact>('/gk/knowledge-records', { status: isPlatformAdmin ? undefined : 'approved' }),
        isPlatformAdmin ? fetchAllPages<Source>('/gk/sources') : Promise.resolve([] as Source[]),
        api.get<GeographicProfile[]>('/gk/geographic-profiles'),
        api.get<CommunityProfile[]>('/gk/community-profiles'),
        fetchAllPages<ComparisonSnapshot>('/gk/comparisons/snapshots'),
        api.get<ComparisonDefinition[]>('/gk/comparisons/definitions'),
        fetchAllDataPages<Question>('/gk/questions'),
      ]);
      setNotes(noteResponse);
      setCategories(categoryResponse.data || []);
      setEntities(entityResponse);
      setFacts(factResponse);
      setSources(sourceResponse);
      setGeographicProfiles(geographicResponse.data || []);
      setCommunityProfiles(communityResponse.data || []);
      setComparisonSnapshots(comparisonResponse);
      setComparisonDefinitions(definitionResponse.data || []);
      setQuestions(questionResponse);
    } catch {
      notifications.show({ title: 'GK Notes could not be loaded', message: 'Check your access and the GK API.', color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [scope, search, isPlatformAdmin, referenceType, referenceId]);

  useEffect(() => { void load(); }, [load]);

  const categoryOptions = useMemo(() => categories
    .filter((item) => item.knowledgeScope === form.knowledgeScope)
    .map((item) => ({ value: item._id, label: item.name })), [categories, form.knowledgeScope]);
  const entityOptions = useMemo(() => entities.map((item) => ({
    value: item._id, label: item.names.english || item.names.primary,
  })), [entities]);
  const factOptions = useMemo(() => facts
    .filter((item) => item.knowledgeScope === form.knowledgeScope)
    .map((item) => ({ value: item._id, label: item.title })), [facts, form.knowledgeScope]);
  const sourceOptions = useMemo(() => sources.map((item) => ({ value: item._id, label: `${item.title}${item.publisher ? ` — ${item.publisher}` : ''}` })), [sources]);
  const geographicOptions = useMemo(() => geographicProfiles.map((item) => {
    const entityId = typeof item.featureEntityId === 'string' ? item.featureEntityId : item.featureEntityId?._id;
    const entity = entities.find((candidate) => candidate._id === entityId);
    return { value: item._id, label: `${entity?.names.english || entity?.names.primary || item.featureType} · ${item.featureType}` };
  }), [geographicProfiles, entities]);
  const communityOptions = useMemo(() => communityProfiles.map((item) => {
    const entityId = typeof item.communityEntityId === 'string' ? item.communityEntityId : item.communityEntityId?._id;
    const entity = entities.find((candidate) => candidate._id === entityId);
    return { value: item._id, label: entity?.names.english || entity?.names.primary || 'Community profile' };
  }), [communityProfiles, entities]);
  const comparisonOptions = useMemo(() => comparisonSnapshots.filter((item) =>
    comparisonDefinitions.find((definition) => definition.comparisonCode === item.comparisonCode)?.knowledgeScopes.includes(form.knowledgeScope),
  ).map((item) => ({ value: item._id, label: `${item.comparisonCode} · ${item.scope} · ${new Date(item.referenceDate).toLocaleDateString()}` })), [comparisonSnapshots, comparisonDefinitions, form.knowledgeScope]);
  const questionOptions = useMemo(() => questions.filter((item) => {
    const categoryId = typeof item.categoryId === 'string' ? item.categoryId : item.categoryId?._id;
    return categories.find((category) => category._id === categoryId)?.knowledgeScope === form.knowledgeScope;
  }).map((item) => ({ value: item._id, label: `${item.text.slice(0, 110)}${item.text.length > 110 ? '…' : ''} · ${item.type}` })), [questions, categories, form.knowledgeScope]);

  const referenceOptions = useMemo(() => {
    const optionsByType: Record<string, Array<{ value: string; label: string }>> = {
      categoryId: categoryOptions, entityId: entityOptions, knowledgeRecordId: factOptions,
      sourceId: sourceOptions, geographicProfileId: geographicOptions,
      communityProfileId: communityOptions, comparisonSnapshotId: comparisonOptions, questionId: questionOptions,
    };
    return optionsByType[referenceType || ''] || [];
  }, [referenceType, categoryOptions, entityOptions, factOptions, sourceOptions, geographicOptions, communityOptions, comparisonOptions, questionOptions]);

  const linkedLabels = (ids: string[] | undefined, options: Array<{ value: string; label: string }>) =>
    (ids || []).map((id) => options.find((option) => option.value === id)?.label || `Unavailable reference (${id.slice(-6)})`);


  const create = async () => {
    if (!form.title.trim() || !form.slug.trim() || !form.summary.trim()) {
      notifications.show({ title: 'Required fields missing', message: 'Enter a title, slug and summary.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form, title: form.title.trim(), slug: form.slug.trim().toLowerCase().replace(/\s+/g, '-'),
        summary: form.summary.trim(),
        sections: (form.sections || []).map((section, index) => ({ ...section, order: index })),
      };
      if (editingId) {
        await api.patch(`/gk/notes/${editingId}`, payload);
        notifications.show({ title: 'GK Note updated', message: 'The note returned to draft and needs review again.', color: 'green' });
      } else {
        await api.post('/gk/notes', payload);
        notifications.show({ title: 'GK Note created', message: 'It is saved as a draft and needs Platform Admin review.', color: 'green' });
      }
      setOpened(false);
      setEditingId(null);
      setForm({ title: '', titleNepali: '', slug: '', summary: '', summaryNepali: '', knowledgeScope: 'NEPAL', categoryIds: [], entityIds: [], knowledgeRecordIds: [], sourceIds: [], geographicProfileIds: [], communityProfileIds: [], comparisonSnapshotIds: [], questionIds: [], sections: [] });
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: editingId ? 'Could not update GK Note' : 'Could not create GK Note', message: Array.isArray(message) ? message.join(', ') : message || 'Check the linked references.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async (note: Note) => {
    setHistoryNoteTitle(note.title);
    setHistoryOpened(true);
    setHistoryLoading(true);
    setHistory([]);
    try {
      const response = await api.get<{ revisions: typeof history }>(`/gk/notes/${note._id}/revisions`);
      setHistory(response.data.revisions || []);
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Revision history unavailable', message: Array.isArray(message) ? message.join(', ') : message || 'Could not load this note history.', color: 'red' });
    } finally {
      setHistoryLoading(false);
    }
  };

  const auditDependencies = async () => {
    setAuditing(true);
    try {
      const response = await api.post('/gk/notes/audit-dependencies');
      const result = response.data as { checked: number; invalidated: number; unchanged: number };
      notifications.show({
        title: 'GK dependency audit completed',
        message: `${result.checked} notes checked; ${result.invalidated} returned to review; ${result.unchanged} unchanged.`,
        color: result.invalidated > 0 ? 'yellow' : 'green',
      });
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({
        title: 'Dependency audit failed',
        message: Array.isArray(message) ? message.join(', ') : message || 'Could not audit linked GK records.',
        color: 'red',
      });
    } finally {
      setAuditing(false);
    }
  };

  const review = async (note: Note, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/gk/notes/${note._id}/review`, { status });
      notifications.show({ title: status === 'approved' ? 'Note published' : 'Note rejected', message: note.title, color: status === 'approved' ? 'green' : 'yellow' });
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Review failed', message: Array.isArray(message) ? message.join(', ') : message || 'Linked GK evidence may no longer be publishable.', color: 'red' });
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <div>
          <Title order={2}>GK Notes</Title>
          <Text c="dimmed" size="sm">Learning notes connected to canonical GK facts, entities, sources and questions.</Text>
        </div>
        <Group>
          <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void load()} loading={loading}>Refresh</Button>
          {isPlatformAdmin && <Button variant="light" color="orange" onClick={() => void auditDependencies()} loading={auditing}>Audit linked data</Button>}
          {isPlatformAdmin && <Button leftSection={<IconPlus size={16} />} onClick={() => { setEditingId(null); setForm({ title: '', titleNepali: '', slug: '', summary: '', summaryNepali: '', knowledgeScope: 'NEPAL', categoryIds: [], entityIds: [], knowledgeRecordIds: [], sourceIds: [], geographicProfileIds: [], communityProfileIds: [], comparisonSnapshotIds: [], questionIds: [], sections: [] }); setOpened(true); }}>Create note</Button>}
        </Group>
      </Group>
      <Group align="end">
        <Select label="Knowledge scope" clearable value={scope} onChange={setScope} data={['NEPAL', 'WORLD', 'IQ']} />
        <TextInput label="Search notes" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
        <Select label="Filter linked resource" clearable value={referenceType} onChange={(value) => { setReferenceType(value); setReferenceId(null); }} data={[{ value: 'categoryId', label: 'Category' }, { value: 'entityId', label: 'Entity' }, { value: 'knowledgeRecordId', label: 'Knowledge fact' }, { value: 'sourceId', label: 'Source' }, { value: 'geographicProfileId', label: 'Geographic profile' }, { value: 'communityProfileId', label: 'Community profile' }, { value: 'comparisonSnapshotId', label: 'Comparison snapshot' }, { value: 'questionId', label: 'Question' }]} />
        <Select label="Specific linked resource" searchable clearable disabled={!referenceType} value={referenceId} onChange={setReferenceId} data={referenceOptions} />
      </Group>
      {notes.length === 0 ? <Card withBorder><Group><IconBook2 /><Text c="dimmed">No notes match this filter yet.</Text></Group></Card> : (
        <Stack gap="sm">
          {notes.map((note) => (
            <Card key={note._id} withBorder radius="md">
              <Group justify="space-between" align="start">
                <Stack gap={4}>
                  <Text fw={600}>{note.title}</Text>
                  {note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>}
                  <Text size="sm">{note.summary}</Text>
                  {(note as any).sections?.length > 0 && <Stack gap="xs" mt="xs">{[...(note as any).sections].sort((a: any, b: any) => (a.order || 0) - (b.order || 0)).map((section: any, index: number) => <div key={index}><Text fw={600} size="sm">{section.heading}</Text>{section.headingNepali && <Text size="sm" c="dimmed">{section.headingNepali}</Text>}<Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>{section.body}</Text>{section.bodyNepali && <Text size="sm" c="dimmed" style={{ whiteSpace: 'pre-wrap' }}>{section.bodyNepali}</Text>}</div>)}</Stack>}
                  <Group gap="xs">
                    <Badge variant="light">{note.knowledgeScope}</Badge>
                    <Badge variant="outline">v{note.contentVersion || 1}</Badge>
                    <Badge color={note.publicationStatus === 'published' ? 'green' : note.publicationStatus === 'rejected' ? 'red' : 'yellow'}>{note.publicationStatus}</Badge>
                    <Text size="xs" c="dimmed">{note.categoryIds.length} categories · {note.entityIds.length} entities · {note.knowledgeRecordIds.length} facts</Text>
                  </Group>
                  {[
                    ['Categories', linkedLabels(note.categoryIds, categoryOptions)],
                    ['Entities', linkedLabels(note.entityIds, entityOptions)],
                    ['Facts', linkedLabels(note.knowledgeRecordIds, factOptions)],
                    ['Sources', linkedLabels(note.sourceIds, sourceOptions)],
                    ['Geographic profiles', linkedLabels(note.geographicProfileIds, geographicOptions)],
                    ['Community profiles', linkedLabels(note.communityProfileIds, communityOptions)],
                    ['Comparisons', linkedLabels(note.comparisonSnapshotIds, comparisonOptions)],
                    ['Questions', linkedLabels(note.questionIds, questionOptions)],
                  ].filter(([, values]) => (values as string[]).length > 0).map(([label, values]) => (
                    <div key={label as string}>
                      <Text size="xs" fw={600} c="dimmed">{label as string}</Text>
                      <Text size="sm">{(values as string[]).join(' · ')}</Text>
                    </div>
                  ))}
                </Stack>
                {isPlatformAdmin && (
                  <Group gap="xs">
                    <Button size="xs" variant="default" leftSection={<IconHistory size={14} />} onClick={() => void openHistory(note)}>History</Button>
                    <Button size="xs" variant="light" leftSection={<IconEdit size={14} />} onClick={() => {
                      setEditingId(note._id);
                      setForm({
                        title: note.title, titleNepali: note.titleNepali || '', slug: note.slug,
                        summary: note.summary, summaryNepali: note.summaryNepali || '', knowledgeScope: note.knowledgeScope,
                        categoryIds: note.categoryIds || [], entityIds: note.entityIds || [],
                        knowledgeRecordIds: note.knowledgeRecordIds || [],
                        sourceIds: (note as any).sourceIds || [], geographicProfileIds: (note as any).geographicProfileIds || [],
                        communityProfileIds: (note as any).communityProfileIds || [], comparisonSnapshotIds: (note as any).comparisonSnapshotIds || [],
                        questionIds: (note as any).questionIds || [],
                        sections: (note as any).sections || [],
                      });
                      setOpened(true);
                    }}>Edit</Button>
                    {note.publicationStatus !== 'published' && note.publicationStatus !== 'archived' && (
                      <>
                        <Button size="xs" color="green" onClick={() => void review(note, 'approved')}>Publish</Button>
                        <Button size="xs" color="red" variant="light" onClick={() => void review(note, 'rejected')}>Reject</Button>
                      </>
                    )}
                  </Group>
                )}
              </Group>
            </Card>
          ))}
        </Stack>
      )}
      <Modal opened={historyOpened} onClose={() => setHistoryOpened(false)} title={`Revision history · ${historyNoteTitle}`} size="xl">
        <Stack gap="sm">
          {historyLoading ? <Text size="sm" c="dimmed">Loading revisions…</Text> : history.length ? history.map((revision) => (
            <Card key={revision._id} withBorder radius="md" p="sm">
              <Group justify="space-between" align="center">
                <Text fw={600}>Version {revision.contentVersion}</Text>
                <Group gap="xs"><Badge variant="light">{revision.action}</Badge><Text size="xs" c="dimmed">{revision.createdAt ? new Date(revision.createdAt).toLocaleString() : '—'}</Text></Group>
              </Group>
              <Text fw={600} mt="xs">{revision.snapshot?.title || 'Untitled'}</Text>
              {revision.snapshot?.titleNepali && <Text size="sm" c="dimmed">{revision.snapshot.titleNepali}</Text>}
              <Text size="sm" mt={5}>{revision.snapshot?.summary}</Text>
              {revision.snapshot?.summaryNepali && <Text size="sm" c="dimmed">{revision.snapshot.summaryNepali}</Text>}
              {(revision.snapshot?.sections || []).map((section: any, index: number) => <div key={index}><Text size="sm" fw={600} mt="xs">{section.heading}</Text><Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>{section.body}</Text>{section.bodyNepali && <Text size="sm" c="dimmed" style={{ whiteSpace: 'pre-wrap' }}>{section.bodyNepali}</Text>}</div>)}
              <Text size="xs" c="dimmed" mt="xs">Editor ID: {typeof revision.editedBy === 'string' ? revision.editedBy : revision.editedBy._id}</Text>
            </Card>
          )) : <Text size="sm" c="dimmed">No saved revisions are available for this note yet.</Text>}
        </Stack>
      </Modal>
      <Modal opened={opened} onClose={() => { setOpened(false); setEditingId(null); }} title={editingId ? "Edit GK Note" : "Create linked GK Note"} size="lg">
        <Stack>
          <Select label="Knowledge scope" data={['NEPAL', 'WORLD', 'IQ']} value={form.knowledgeScope} onChange={(value) => setForm((current) => ({ ...current, knowledgeScope: (value || 'NEPAL') as 'NEPAL' | 'WORLD' | 'IQ', categoryIds: [], knowledgeRecordIds: [] }))} />
          <TextInput label="Title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.currentTarget.value }))} required />
          <TextInput label="Nepali title" value={form.titleNepali} onChange={(event) => setForm((current) => ({ ...current, titleNepali: event.currentTarget.value }))} />
          <TextInput label="Slug" value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.currentTarget.value }))} required />
          <Textarea label="Summary / note content" minRows={5} value={form.summary} onChange={(event) => setForm((current) => ({ ...current, summary: event.currentTarget.value }))} required />
          <Textarea label="Nepali summary" minRows={3} value={form.summaryNepali} onChange={(event) => setForm((current) => ({ ...current, summaryNepali: event.currentTarget.value }))} />
          <Group justify="space-between" align="center"><Text fw={600}>Learning content sections</Text><Button size="xs" variant="light" onClick={() => setForm((current) => ({ ...current, sections: [...(current.sections || []), { heading: '', headingNepali: '', body: '', bodyNepali: '', order: current.sections?.length || 0 }] }))}>Add section</Button></Group>
          {(form.sections || []).map((section, index) => <Card key={index} withBorder padding="sm"><Stack gap="xs"><Group justify="space-between"><Text fw={500} size="sm">Section {index + 1}</Text><Button size="xs" color="red" variant="subtle" onClick={() => setForm((current) => ({ ...current, sections: (current.sections || []).filter((_, itemIndex) => itemIndex !== index) }))}>Remove</Button></Group><TextInput label="Heading" value={section.heading} onChange={(event) => setForm((current) => ({ ...current, sections: (current.sections || []).map((item, itemIndex) => itemIndex === index ? { ...item, heading: event.currentTarget.value } : item) }))} /><TextInput label="शीर्षक (नेपाली)" value={section.headingNepali || ''} onChange={(event) => setForm((current) => ({ ...current, sections: (current.sections || []).map((item, itemIndex) => itemIndex === index ? { ...item, headingNepali: event.currentTarget.value } : item) }))} /><Textarea label="Section content" minRows={3} value={section.body} onChange={(event) => setForm((current) => ({ ...current, sections: (current.sections || []).map((item, itemIndex) => itemIndex === index ? { ...item, body: event.currentTarget.value } : item) }))} /><Textarea label="विवरण (नेपाली)" minRows={3} value={section.bodyNepali || ''} onChange={(event) => setForm((current) => ({ ...current, sections: (current.sections || []).map((item, itemIndex) => itemIndex === index ? { ...item, bodyNepali: event.currentTarget.value } : item) }))} /></Stack></Card>)}
          <MultiSelect label="Taxonomy categories" searchable data={categoryOptions} value={form.categoryIds} onChange={(value) => setForm((current) => ({ ...current, categoryIds: value }))} />
          <MultiSelect label="Canonical entities" searchable data={entityOptions} value={form.entityIds} onChange={(value) => setForm((current) => ({ ...current, entityIds: value }))} />
          <MultiSelect label="Knowledge records / facts" searchable data={factOptions} value={form.knowledgeRecordIds} onChange={(value) => setForm((current) => ({ ...current, knowledgeRecordIds: value }))} />
          <MultiSelect label="Source registry records" searchable data={sourceOptions} value={form.sourceIds} onChange={(value) => setForm((current) => ({ ...current, sourceIds: value }))} />
          <MultiSelect label="Geographic profiles" searchable data={geographicOptions} value={form.geographicProfileIds} onChange={(value) => setForm((current) => ({ ...current, geographicProfileIds: value }))} />
          <MultiSelect label="Community profiles" searchable data={communityOptions} value={form.communityProfileIds} onChange={(value) => setForm((current) => ({ ...current, communityProfileIds: value }))} />
          <MultiSelect label="Comparison snapshots" searchable data={comparisonOptions} value={form.comparisonSnapshotIds} onChange={(value) => setForm((current) => ({ ...current, comparisonSnapshotIds: value }))} />
          <MultiSelect label="GK questions" searchable data={questionOptions} value={form.questionIds} onChange={(value) => setForm((current) => ({ ...current, questionIds: value }))} />
          <Text size="xs" c="dimmed">Notes are saved as drafts. Publishing rechecks the linked facts and sources.</Text>
          <Group justify="end">
            <Button variant="default" onClick={() => { setOpened(false); setEditingId(null); }}>Cancel</Button>
            <Button onClick={() => void create()} loading={saving}>{editingId ? 'Save changes' : 'Save draft'}</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
