import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge, Button, Card, Checkbox, Group, Loader, Modal, MultiSelect, NumberInput,
  Select, Stack, Table, Tabs, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { IconCheck, IconPlus, IconRefresh, IconSparkles, IconX, IconShieldCheck } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

type TabKey = 'definitions' | 'snapshots' | 'templates' | 'jobs';
type Entity = { _id: string; entityType: string; names: { primary: string; english?: string } };
type Category = { _id: string; name: string; parentId?: string | null; knowledgeScope?: string };
type Definition = { _id: string; comparisonCode: string; name: string; comparisonFamily: string; metric: string; direction: string; applicableEntityTypes: string[]; allowedScopes: string[]; knowledgeScopes: string[]; minimumComparableEntities: number };
type Snapshot = { _id: string; comparisonCode: string; scope: string; scopeEntityId?: string; entityType: string; metric: string; direction: string; referenceDate: string; rankedEntities: Array<{ entityId: string; rank: number; measuredValue: number; unit: string; normalizedValue?: number; normalizedUnit?: string; knowledgeRecordIds?: string[] }>; verificationStatus: string; publicationStatus: string };
type Template = { _id: string; templateCode: string; name: string; knowledgeScopes: string[]; questionPattern: { english: string; nepali?: string }; allowedDifficulties: string[]; applicableEntityTypes: string[] };
type Job = { _id: string; jobCode: string; status: string; requestedCount: number; generatedCount: number; rejectedCount: number; comparisonCodes: string[]; createdAt?: string; warnings?: string[] };

const scopes = ['WORLD', 'CONTINENT', 'COUNTRY', 'ADMINISTRATIVE_AREA', 'SOLAR_SYSTEM', 'UNIVERSE'];
const entityTypes = ['CONTINENT', 'COUNTRY', 'TERRITORY', 'ADMINISTRATIVE_AREA', 'CITY', 'LANGUAGE', 'CURRENCY', 'ORGANIZATION', 'RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'OCEAN', 'SEA', 'WATERFALL', 'GLACIER', 'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE', 'COMMUNITY', 'PERSON', 'HISTORICAL_EVENT', 'SCIENTIFIC_ENTITY', 'PLANET', 'STAR', 'GALAXY', 'MOON', 'SPACE_MISSION', 'SPECIES', 'FOOD', 'SONG', 'NATIONAL_SYMBOL', 'SPORT', 'TEAM', 'TOURNAMENT', 'AWARD', 'INVENTION', 'OTHER'];
const families = ['SIZE', 'LENGTH', 'HEIGHT', 'DEPTH', 'POPULATION', 'AGE', 'SPEED', 'TEMPERATURE', 'DISTANCE', 'QUANTITY', 'RANKING'];
const difficulties = ['easy', 'medium', 'hard'];

async function fetchAllPages<T>(url: string, params: Record<string, string | number> = {}) {
  const first = await api.get<{ items: T[]; pages: number }>(url, { params: { ...params, page: 1, limit: 100 } });
  const later = await Promise.all(Array.from(
    { length: Math.max(0, first.data.pages - 1) },
    (_, index) => api.get<{ items: T[] }>(url, { params: { ...params, page: index + 2, limit: 100 } }),
  ));
  return [...(first.data.items || []), ...later.flatMap((response) => response.data.items || [])];
}

export function PlatformGkComparisonsPage() {
  const [tab, setTab] = useState<TabKey>('definitions');
  const [definitions, setDefinitions] = useState<Definition[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [snapshotPublicationFilter, setSnapshotPublicationFilter] = useState<string | null>(null);
  const [snapshotVerificationFilter, setSnapshotVerificationFilter] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [entities, setEntities] = useState<Record<string, Entity[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [definitionOpened, setDefinitionOpened] = useState(false);
  const [snapshotOpened, setSnapshotOpened] = useState(false);
  const [templateOpened, setTemplateOpened] = useState(false);
  const [generationOpened, setGenerationOpened] = useState(false);
  const [selectedSnapshot, setSelectedSnapshot] = useState<Snapshot | null>(null);
  const [snapshotDetailOpened, setSnapshotDetailOpened] = useState(false);
  const [linkedNotesOpened, setLinkedNotesOpened] = useState(false);
  const [linkedNotesLoading, setLinkedNotesLoading] = useState(false);
  const [linkedSnapshotTitle, setLinkedSnapshotTitle] = useState('');
  const [linkedNotes, setLinkedNotes] = useState<Array<{ _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string }>>([]);

  const [definitionForm, setDefinitionForm] = useState({
    comparisonCode: '', name: '', nameNepali: '', comparisonFamily: 'SIZE', metric: 'AREA',
    direction: 'DESCENDING', applicableEntityType: 'COUNTRY', knowledgeScopes: ['WORLD'] as string[],
    allowedScopes: ['WORLD'] as string[], minimumComparableEntities: 2,
    requireSameUnit: true, requireSameMeasurementContext: true, defaultDifficulty: 'medium',
  });
  const [snapshotForm, setSnapshotForm] = useState({ comparisonDefinitionId: '', scope: 'WORLD', scopeEntityId: '', referenceDate: new Date().toISOString().slice(0, 10) });
  const [templateForm, setTemplateForm] = useState({
    templateCode: '', name: '', knowledgeScopes: ['WORLD'] as string[],
    applicableEntityTypes: ['COUNTRY'] as string[], comparisonDefinitionId: '',
    english: 'Which {entityType} ranks {rank} for {metric} in the {scope} comparison?',
    nepali: '', allowedDifficulties: ['easy', 'medium', 'hard'] as string[],
  });
  const [generationForm, setGenerationForm] = useState({
    templateId: '', categoryId: '', subcategoryId: '', topicId: '', difficulty: '', requestedCount: 10,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [definitionResponse, snapshotResponse, templateResponse, jobResponse, categoryResponse, countryResponse, continentResponse, areaResponse, starResponse] = await Promise.all([
        api.get<Definition[]>('/gk/comparisons/definitions'),
        api.get<{ items: Snapshot[]; total?: number }>('/gk/comparisons/snapshots', { params: { page: 1, limit: 100, publicationStatus: snapshotPublicationFilter || undefined, verificationStatus: snapshotVerificationFilter || undefined } }),
        api.get<Template[]>('/gk/question-templates'),
        api.get<{ items: Job[] }>('/gk/question-generation-jobs', { params: { page: 1, limit: 100 } }),
        api.get<Category[]>('/gk/categories'),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'COUNTRY' }),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'CONTINENT' }),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'ADMINISTRATIVE_AREA' }),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'STAR' }),
      ]);
      setDefinitions(definitionResponse.data || []);
      setSnapshots(snapshotResponse.data.items || []);
      setTemplates(templateResponse.data || []);
      setJobs(jobResponse.data.items || []);
      setCategories(categoryResponse.data || []);
      setEntities({
        COUNTRY: countryResponse,
        CONTINENT: continentResponse,
        ADMINISTRATIVE_AREA: areaResponse,
        STAR: starResponse,
      });
    } catch {
      notifications.show({ title: 'Could not load comparison workspace', message: 'Check GK API access and refresh the page.', color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [snapshotPublicationFilter, snapshotVerificationFilter]);

  useEffect(() => { void load(); }, [load]);

  const openLinkedNotes = async (snapshot: Snapshot) => {
    setLinkedSnapshotTitle(snapshot.comparisonCode + ' · ' + snapshot.metric + ' · ' + (snapshot.referenceDate?.slice(0, 10) || ''));
    setLinkedNotesOpened(true);
    setLinkedNotesLoading(true);
    setLinkedNotes([]);
    try {
      const response = await api.get<{ items: Array<{ _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string }> }>('/gk/notes', {
        params: { comparisonSnapshotId: snapshot._id, page: 1, limit: 100 },
      });
      setLinkedNotes(response.data.items || []);
    } catch {
      notifications.show({ title: 'Linked notes unavailable', message: 'Could not retrieve GK Notes for this comparison.', color: 'red' });
    } finally {
      setLinkedNotesLoading(false);
    }
  };

  const auditDependencies = async () => {
    setAuditing(true);
    try {
      const response = await api.post('/gk/comparisons/audit-dependencies');
      const comparisons = response.data?.comparisons || {};
      const notes = response.data?.notes || {};
      notifications.show({
        title: 'GK dependency audit completed',
        message: `Checked ${comparisons.checked || 0} comparisons; invalidated ${comparisons.invalidated || 0} comparisons and ${comparisons.invalidatedQuestions || 0} questions; rechecked ${notes.checked || 0} notes and invalidated ${notes.invalidated || 0}.`,
        color: 'teal',
        autoClose: 10000,
      });
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Dependency audit failed', message: Array.isArray(message) ? message.join(', ') : message || 'Could not revalidate linked GK data.', color: 'red' });
    } finally {
      setAuditing(false);
    }
  };

  const entityOptions = (type: string) => (entities[type] || []).map((item) => ({
    value: item._id, label: item.names.english || item.names.primary,
  }));
  const rootCategories = useMemo(() => categories.filter((item) => !item.parentId), [categories]);
  const subcategories = useMemo(() => categories.filter((item) => item.parentId === generationForm.categoryId), [categories, generationForm.categoryId]);
  const topics = useMemo(() => categories.filter((item) => item.parentId === generationForm.subcategoryId), [categories, generationForm.subcategoryId]);
  const selectedTemplate = templates.find((item) => item._id === generationForm.templateId);
  const eligibleGenerationCategories = rootCategories.filter((item) => selectedTemplate?.knowledgeScopes.includes(item.knowledgeScope || ''));
  const eligibleGenerationSubcategories = subcategories.filter((item) => selectedTemplate?.knowledgeScopes.includes(item.knowledgeScope || ''));
  const scopeEntityType: Record<string, string> = { CONTINENT: 'CONTINENT', COUNTRY: 'COUNTRY', ADMINISTRATIVE_AREA: 'ADMINISTRATIVE_AREA', SOLAR_SYSTEM: 'STAR' };
  const selectedDefinition = definitions.find((item) => item._id === snapshotForm.comparisonDefinitionId);
  const eligibleSnapshotScopes = selectedDefinition
    ? scopes.filter((scope) => selectedDefinition.allowedScopes.includes(scope))
    : scopes;
  const scopeEntityOptions = entityOptions(scopeEntityType[snapshotForm.scope] || '');

  const createDefinition = async () => {
    setSaving(true);
    try {
      await api.post('/gk/comparisons/definitions', {
        ...definitionForm,
        nameNepali: definitionForm.nameNepali || undefined,
        applicableEntityTypes: [definitionForm.applicableEntityType],
      });
      notifications.show({ title: 'Comparison definition created', message: 'The rule is ready to calculate source-backed rankings.', color: 'green' });
      setDefinitionOpened(false);
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Could not create definition', message: Array.isArray(message) ? message.join(', ') : message || 'Check the comparison rule.', color: 'red' });
    } finally { setSaving(false); }
  };

  const calculateSnapshot = async () => {
    setSaving(true);
    try {
      await api.post('/gk/comparisons/snapshots/calculate', {
        comparisonDefinitionId: snapshotForm.comparisonDefinitionId,
        scope: snapshotForm.scope,
        scopeEntityId: snapshotForm.scopeEntityId || undefined,
        referenceDate: snapshotForm.referenceDate || undefined,
      });
      notifications.show({ title: 'Snapshot calculated', message: 'The ranking is pending verification and publication review.', color: 'green' });
      setSnapshotOpened(false);
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Could not calculate snapshot', message: Array.isArray(message) ? message.join(', ') : message || 'The facts may be insufficient or incompatible.', color: 'red' });
    } finally { setSaving(false); }
  };

  const createTemplate = async () => {
    setSaving(true);
    try {
      await api.post('/gk/question-templates', {
        templateCode: templateForm.templateCode, name: templateForm.name,
        knowledgeScopes: templateForm.knowledgeScopes,
        applicableEntityTypes: templateForm.applicableEntityTypes,
        comparisonDefinitionId: templateForm.comparisonDefinitionId || undefined,
        questionType: 'mcq',
        questionPattern: { english: templateForm.english, nepali: templateForm.nepali || undefined },
        answerPredicate: 'ENTITY_NAME', allowedDifficulties: templateForm.allowedDifficulties,
      });
      notifications.show({ title: 'Question template created', message: 'The template can now generate pending MCQs from reviewed snapshots.', color: 'green' });
      setTemplateOpened(false);
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Could not create template', message: Array.isArray(message) ? message.join(', ') : message || 'Check the question pattern and settings.', color: 'red' });
    } finally { setSaving(false); }
  };

  const generateQuestions = async () => {
    if (!selectedSnapshot) return;
    setSaving(true);
    try {
      await api.post('/gk/questions/generate-from-comparison', {
        snapshotId: selectedSnapshot._id, templateId: generationForm.templateId,
        categoryId: generationForm.categoryId,
        subcategoryId: generationForm.subcategoryId || undefined,
        topicId: generationForm.topicId || undefined,
        difficulty: generationForm.difficulty || undefined,
        requestedCount: generationForm.requestedCount,
      });
      notifications.show({ title: 'Question generation finished', message: 'Generated questions are pending review and are not published automatically.', color: 'green' });
      setGenerationOpened(false);
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Generation failed', message: Array.isArray(message) ? message.join(', ') : message || 'Check the snapshot, template and available ranked entities.', color: 'red' });
    } finally { setSaving(false); }
  };

  const reviewSnapshot = async (snapshot: Snapshot, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/gk/comparisons/snapshots/${snapshot._id}/review`, { status });
      notifications.show({ title: status === 'approved' ? 'Snapshot published' : 'Snapshot rejected', message: 'Comparison review status updated.', color: status === 'approved' ? 'green' : 'orange' });
      await load();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      notifications.show({ title: 'Snapshot review failed', message: Array.isArray(message) ? message.join(', ') : message || 'The source facts may have changed.', color: 'red' });
    }
  };

  const entityName = (id: string) => {
    const entity = Object.values(entities).flat().find((item) => item._id === id);
    return entity?.names.english || entity?.names.primary || id;
  };

  const openSnapshotDetail = async (snapshot: Snapshot) => {
    setSelectedSnapshot(snapshot);
    if (!entities[snapshot.entityType]) {
      try {
        const entityList = await fetchAllPages<Entity>('/gk/entities', { entityType: snapshot.entityType });
        setEntities((current) => ({ ...current, [snapshot.entityType]: entityList }));
      } catch {
        notifications.show({ title: 'Could not load ranked entities', message: 'The ranking is available, but entity names could not be loaded.', color: 'yellow' });
      }
    }
    setSnapshotDetailOpened(true);
  };

  const openGenerate = (snapshot: Snapshot) => {
    setSelectedSnapshot(snapshot);
    const definition = definitions.find((item) => item.comparisonCode === snapshot.comparisonCode);
    const compatible = templates.find((item) => item.applicableEntityTypes.includes(snapshot.entityType)
      && item.knowledgeScopes.some((scope) => definition?.knowledgeScopes.includes(scope)));
    const compatibleCategory = rootCategories.find((item) => compatible?.knowledgeScopes.includes(item.knowledgeScope || ''));
    setGenerationForm({ templateId: compatible?._id || '', categoryId: compatibleCategory?._id || '', subcategoryId: '', topicId: '', difficulty: '', requestedCount: 10 });
    setGenerationOpened(true);
  };

  const statusBadge = (status: string) => <Badge color={status === 'published' || status === 'completed' ? 'teal' : status === 'failed' || status === 'rejected' ? 'red' : 'yellow'} variant="light">{status}</Badge>;

  return (
    <div className="page">
      <Group justify="space-between" align="flex-start" mb="lg">
        <div>
          <Text size="sm" c="dimmed">Independent GK · Comparative question engine</Text>
          <Title order={2}>Comparisons & Auto-generation</Title>
          <Text c="dimmed" mt={6}>Define measurable comparisons, review historical ranking snapshots, and generate source-backed questions without inventing distractors.</Text>
        </div>
        <Group gap="xs"><Button variant="light" color="teal" leftSection={<IconShieldCheck size={16} />} loading={auditing} onClick={() => void auditDependencies()}>Audit dependencies</Button><Button variant="default" leftSection={<IconRefresh size={16} />} onClick={() => void load()}>Refresh</Button></Group>
      </Group>

      <Tabs value={tab} onChange={(value) => setTab((value as TabKey) || 'definitions')}>
        <Tabs.List mb="md">
          <Tabs.Tab value="definitions">Comparison rules <Badge size="xs" ml={5}>{definitions.length}</Badge></Tabs.Tab>
          <Tabs.Tab value="snapshots">Ranking snapshots <Badge size="xs" ml={5}>{snapshots.length}</Badge></Tabs.Tab>
          <Tabs.Tab value="templates">Question templates <Badge size="xs" ml={5}>{templates.length}</Badge></Tabs.Tab>
          <Tabs.Tab value="jobs">Generation jobs <Badge size="xs" ml={5}>{jobs.length}</Badge></Tabs.Tab>
        </Tabs.List>
        {loading ? <Group justify="center" py="xl"><Loader size="sm" /></Group> : <>
          {tab === 'definitions' && <Card withBorder radius="lg"><Group justify="space-between" p="md"><div><Text fw={700}>Comparison definitions</Text><Text size="xs" c="dimmed">Each rule compares one entity type and one metric.</Text></div><Button leftSection={<IconPlus size={16} />} onClick={() => setDefinitionOpened(true)}>New rule</Button></Group>
            <Table.ScrollContainer minWidth={850}><Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Code / Name</Table.Th><Table.Th>Family</Table.Th><Table.Th>Metric</Table.Th><Table.Th>Direction</Table.Th><Table.Th>Entity type</Table.Th><Table.Th>Scopes</Table.Th><Table.Th>Minimum facts</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
              {definitions.map((item) => <Table.Tr key={item._id}><Table.Td><Text fw={600}>{item.comparisonCode}</Text><Text size="xs" c="dimmed">{item.name}</Text></Table.Td><Table.Td>{item.comparisonFamily}</Table.Td><Table.Td>{item.metric}</Table.Td><Table.Td>{item.direction}</Table.Td><Table.Td>{item.applicableEntityTypes.join(', ')}</Table.Td><Table.Td>{item.allowedScopes.join(', ')}</Table.Td><Table.Td>{item.minimumComparableEntities}</Table.Td></Table.Tr>)}
              {!definitions.length && <Table.Tr><Table.Td colSpan={7}><Text c="dimmed" ta="center" py="lg">No comparison rules yet.</Text></Table.Td></Table.Tr>}
            </Table.Tbody></Table></Table.ScrollContainer></Card>}
          {tab === 'snapshots' && <Card withBorder radius="lg"><Group justify="space-between" p="md"><div><Text fw={700}>Ranking snapshots</Text><Text size="xs" c="dimmed">Calculations use only published entities and verified source facts. Filter by publication and verification state before review.</Text></div><Button leftSection={<IconPlus size={16} />} onClick={() => setSnapshotOpened(true)}>Calculate snapshot</Button></Group>
            <Group px="md" pb="md" align="end">
              <Select label="Publication status" placeholder="All statuses" clearable value={snapshotPublicationFilter} onChange={setSnapshotPublicationFilter} data={[{ value: 'draft', label: 'Draft' }, { value: 'pending', label: 'Pending review' }, { value: 'published', label: 'Published' }, { value: 'rejected', label: 'Rejected' }]} />
              <Select label="Verification status" placeholder="All statuses" clearable value={snapshotVerificationFilter} onChange={setSnapshotVerificationFilter} data={[{ value: 'unverified', label: 'Unverified' }, { value: 'needs_review', label: 'Needs review' }, { value: 'verified', label: 'Verified' }]} />
              <Text size="xs" c="dimmed">{snapshots.length} snapshots loaded</Text>
            </Group>
            <Table.ScrollContainer minWidth={1050}><Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Comparison</Table.Th><Table.Th>Scope</Table.Th><Table.Th>Metric</Table.Th><Table.Th>Reference date</Table.Th><Table.Th>Ranked rows</Table.Th><Table.Th>Review</Table.Th><Table.Th>Actions</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
              {snapshots.map((item) => <Table.Tr key={item._id}><Table.Td><Text fw={600}>{item.comparisonCode}</Text><Text size="xs" c="dimmed">{item.entityType}</Text></Table.Td><Table.Td>{item.scope}</Table.Td><Table.Td>{item.metric} · {item.direction}</Table.Td><Table.Td>{item.referenceDate?.slice(0, 10)}</Table.Td><Table.Td>{item.rankedEntities?.length || 0}</Table.Td><Table.Td>{statusBadge(item.publicationStatus)}</Table.Td><Table.Td><Group gap={5} wrap="nowrap">
                {<Button size="compact-xs" variant="default" onClick={() => void openSnapshotDetail(item)}>View ranking</Button>}
                <Button size="compact-xs" variant="subtle" onClick={() => void openLinkedNotes(item)}>Linked notes</Button>
                {item.publicationStatus !== 'published' && <><Button size="compact-xs" color="teal" variant="light" leftSection={<IconCheck size={12} />} onClick={() => void reviewSnapshot(item, 'approved')}>Approve</Button><Button size="compact-xs" color="red" variant="subtle" leftSection={<IconX size={12} />} onClick={() => void reviewSnapshot(item, 'rejected')}>Reject</Button></>}
                {item.publicationStatus === 'published' && <Button size="compact-xs" leftSection={<IconSparkles size={12} />} onClick={() => openGenerate(item)}>Generate</Button>}
              </Group></Table.Td></Table.Tr>)}
              {!snapshots.length && <Table.Tr><Table.Td colSpan={7}><Text c="dimmed" ta="center" py="lg">No ranking snapshots yet.</Text></Table.Td></Table.Tr>}
            </Table.Tbody></Table></Table.ScrollContainer></Card>}
          {tab === 'templates' && <Card withBorder radius="lg"><Group justify="space-between" p="md"><div><Text fw={700}>Question templates</Text><Text size="xs" c="dimmed">Bilingual pattern templates for grounded single-answer MCQs.</Text></div><Button leftSection={<IconPlus size={16} />} onClick={() => setTemplateOpened(true)}>New template</Button></Group>
            <Table.ScrollContainer minWidth={900}><Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Code / Name</Table.Th><Table.Th>Scopes</Table.Th><Table.Th>Entity types</Table.Th><Table.Th>English pattern</Table.Th><Table.Th>Difficulties</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
              {templates.map((item) => <Table.Tr key={item._id}><Table.Td><Text fw={600}>{item.templateCode}</Text><Text size="xs" c="dimmed">{item.name}</Text></Table.Td><Table.Td>{(item as any).knowledgeScopes?.join(', ')}</Table.Td><Table.Td>{item.applicableEntityTypes.join(', ')}</Table.Td><Table.Td><Text size="xs" lineClamp={2}>{item.questionPattern.english}</Text></Table.Td><Table.Td>{item.allowedDifficulties.join(', ')}</Table.Td></Table.Tr>)}
              {!templates.length && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed" ta="center" py="lg">No templates yet.</Text></Table.Td></Table.Tr>}
            </Table.Tbody></Table></Table.ScrollContainer></Card>}
          {tab === 'jobs' && <Card withBorder radius="lg"><Group justify="space-between" p="md"><div><Text fw={700}>Question generation jobs</Text><Text size="xs" c="dimmed">Generated questions remain pending review.</Text></div></Group>
            <Table.ScrollContainer minWidth={850}><Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Job</Table.Th><Table.Th>Comparison</Table.Th><Table.Th>Requested</Table.Th><Table.Th>Generated</Table.Th><Table.Th>Rejected</Table.Th><Table.Th>Status</Table.Th><Table.Th>Created</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
              {jobs.map((item) => <Table.Tr key={item._id}><Table.Td>{item.jobCode}</Table.Td><Table.Td>{item.comparisonCodes?.join(', ')}</Table.Td><Table.Td>{item.requestedCount}</Table.Td><Table.Td>{item.generatedCount}</Table.Td><Table.Td>{item.rejectedCount}</Table.Td><Table.Td>{statusBadge(item.status)}</Table.Td><Table.Td>{item.createdAt?.slice(0, 10) || '—'}</Table.Td></Table.Tr>)}
              {!jobs.length && <Table.Tr><Table.Td colSpan={7}><Text c="dimmed" ta="center" py="lg">No generation jobs yet.</Text></Table.Td></Table.Tr>}
            </Table.Tbody></Table></Table.ScrollContainer></Card>}
        </>}
      </Tabs>

      <Modal opened={linkedNotesOpened} onClose={() => setLinkedNotesOpened(false)} title={'GK Notes · ' + linkedSnapshotTitle} size="lg" centered>
        <Stack gap="sm">
          {linkedNotesLoading ? <Text size="sm" c="dimmed">Loading linked notes…</Text> : linkedNotes.length ? linkedNotes.map((note) => (
            <Card key={note._id} withBorder radius="md" p="sm">
              <Text fw={600}>{note.title}</Text>
              {note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>}
              {note.summary && <Text size="sm" mt={5}>{note.summary}</Text>}
              {note.summaryNepali && <Text size="sm" c="dimmed">{note.summaryNepali}</Text>}
            </Card>
          )) : <Text size="sm" c="dimmed">No published GK Notes currently reference this comparison snapshot.</Text>}
        </Stack>
      </Modal>

      <Modal opened={snapshotDetailOpened} onClose={() => setSnapshotDetailOpened(false)} title={`Ranking details · ${selectedSnapshot?.comparisonCode || ''}`} size="xl" centered>
        {selectedSnapshot && <Stack gap="sm">
          <Text size="sm" c="dimmed">{selectedSnapshot.scope} · {selectedSnapshot.metric} · {selectedSnapshot.direction} · {selectedSnapshot.referenceDate?.slice(0, 10)}</Text>
          <Table.ScrollContainer minWidth={650}><Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Rank</Table.Th><Table.Th>Entity</Table.Th><Table.Th>Measured value</Table.Th><Table.Th>Normalized value</Table.Th><Table.Th>Fact records</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {selectedSnapshot.rankedEntities.map((item, index) => <Table.Tr key={`${item.entityId}-${index}`}>
                <Table.Td>{item.rank}</Table.Td><Table.Td>{entityName(item.entityId)}</Table.Td>
                <Table.Td>{item.measuredValue} {item.unit}</Table.Td>
                <Table.Td>{item.normalizedValue ?? '—'} {item.normalizedUnit || ''}</Table.Td>
                <Table.Td>{item.knowledgeRecordIds?.length || 0}</Table.Td>
              </Table.Tr>)}
            </Table.Tbody>
          </Table></Table.ScrollContainer>
        </Stack>}
      </Modal>

      <Modal opened={definitionOpened} onClose={() => setDefinitionOpened(false)} title="Create comparison definition" size="lg" centered>
        <Stack gap="sm">
          <Group grow><TextInput label="Comparison code" placeholder="COUNTRY_AREA_LARGEST" value={definitionForm.comparisonCode} onChange={(e) => setDefinitionForm((v) => ({ ...v, comparisonCode: e.currentTarget.value }))} required /><TextInput label="Name" value={definitionForm.name} onChange={(e) => setDefinitionForm((v) => ({ ...v, name: e.currentTarget.value }))} required /></Group>
          <TextInput label="Nepali name" value={definitionForm.nameNepali} onChange={(e) => setDefinitionForm((v) => ({ ...v, nameNepali: e.currentTarget.value }))} />
          <Group grow><Select label="Comparison family" data={families} value={definitionForm.comparisonFamily} onChange={(v) => setDefinitionForm((x) => ({ ...x, comparisonFamily: v || 'SIZE' }))} /><TextInput label="Metric code" placeholder="AREA" value={definitionForm.metric} onChange={(e) => setDefinitionForm((v) => ({ ...v, metric: e.currentTarget.value }))} required /></Group>
          <Group grow><Select label="Direction" data={[{ value: 'DESCENDING', label: 'Largest / highest first' }, { value: 'ASCENDING', label: 'Smallest / lowest first' }]} value={definitionForm.direction} onChange={(v) => setDefinitionForm((x) => ({ ...x, direction: v || 'DESCENDING' }))} /><Select label="Entity type" searchable data={entityTypes} value={definitionForm.applicableEntityType} onChange={(v) => setDefinitionForm((x) => ({ ...x, applicableEntityType: v || 'COUNTRY' }))} /></Group>
          <MultiSelect label="Knowledge scopes" data={['NEPAL', 'WORLD', 'IQ']} value={definitionForm.knowledgeScopes} onChange={(v) => setDefinitionForm((x) => ({ ...x, knowledgeScopes: v }))} />
          <MultiSelect label="Allowed comparison scopes" data={scopes} value={definitionForm.allowedScopes} onChange={(v) => setDefinitionForm((x) => ({ ...x, allowedScopes: v }))} />
          <NumberInput label="Minimum comparable entities" min={2} max={1000} value={definitionForm.minimumComparableEntities} onChange={(v) => setDefinitionForm((x) => ({ ...x, minimumComparableEntities: Number(v) || 2 }))} />
          <Checkbox label="Require same unit" checked={definitionForm.requireSameUnit} onChange={(e) => setDefinitionForm((x) => ({ ...x, requireSameUnit: e.currentTarget.checked }))} />
          <Checkbox label="Require same measurement context" checked={definitionForm.requireSameMeasurementContext} onChange={(e) => setDefinitionForm((x) => ({ ...x, requireSameMeasurementContext: e.currentTarget.checked }))} />
          <Select label="Default difficulty" data={difficulties} value={definitionForm.defaultDifficulty} onChange={(v) => setDefinitionForm((x) => ({ ...x, defaultDifficulty: v || 'medium' }))} />
          <Group justify="flex-end"><Button variant="default" onClick={() => setDefinitionOpened(false)}>Cancel</Button><Button loading={saving} onClick={() => void createDefinition()}>Create rule</Button></Group>
        </Stack>
      </Modal>

      <Modal opened={snapshotOpened} onClose={() => setSnapshotOpened(false)} title="Calculate ranking snapshot" centered>
        <Stack gap="sm">
          <Select label="Comparison definition" searchable data={definitions.map((item) => ({ value: item._id, label: `${item.comparisonCode} · ${item.name}` }))} value={snapshotForm.comparisonDefinitionId} onChange={(v) => {
            const nextDefinition = definitions.find((item) => item._id === v);
            setSnapshotForm((x) => ({ ...x, comparisonDefinitionId: v || '', scope: nextDefinition?.allowedScopes[0] || 'WORLD', scopeEntityId: '' }));
          }} required />
          <Select label="Scope" data={eligibleSnapshotScopes} value={snapshotForm.scope} onChange={(v) => setSnapshotForm((x) => ({ ...x, scope: v || 'WORLD', scopeEntityId: '' }))} />
          {scopeEntityType[snapshotForm.scope] && <Select label="Scope entity" searchable data={scopeEntityOptions} value={snapshotForm.scopeEntityId} onChange={(v) => setSnapshotForm((x) => ({ ...x, scopeEntityId: v || '' }))} required />}
          <TextInput type="date" label="Reference date" value={snapshotForm.referenceDate} onChange={(e) => setSnapshotForm((x) => ({ ...x, referenceDate: e.currentTarget.value }))} />
          <Text size="xs" c="dimmed">Calculation only uses approved, verified, source-backed and date-valid facts. The resulting snapshot remains pending until reviewed.</Text>
          <Group justify="flex-end"><Button variant="default" onClick={() => setSnapshotOpened(false)}>Cancel</Button><Button loading={saving} onClick={() => void calculateSnapshot()}>Calculate</Button></Group>
        </Stack>
      </Modal>

      <Modal opened={templateOpened} onClose={() => setTemplateOpened(false)} title="Create question template" size="lg" centered>
        <Stack gap="sm">
          <Group grow><TextInput label="Template code" value={templateForm.templateCode} onChange={(e) => setTemplateForm((v) => ({ ...v, templateCode: e.currentTarget.value }))} required /><TextInput label="Template name" value={templateForm.name} onChange={(e) => setTemplateForm((v) => ({ ...v, name: e.currentTarget.value }))} required /></Group>
          <MultiSelect label="Knowledge scopes" data={['NEPAL', 'WORLD', 'IQ']} value={templateForm.knowledgeScopes} onChange={(v) => setTemplateForm((x) => ({ ...x, knowledgeScopes: v }))} />
          <MultiSelect label="Applicable entity types" searchable data={entityTypes} value={templateForm.applicableEntityTypes} onChange={(v) => setTemplateForm((x) => ({ ...x, applicableEntityTypes: v }))} />
          <Select label="Comparison definition (optional)" clearable searchable data={definitions.map((item) => ({ value: item._id, label: item.comparisonCode }))} value={templateForm.comparisonDefinitionId || null} onChange={(v) => setTemplateForm((x) => ({ ...x, comparisonDefinitionId: v || '' }))} />
          <Textarea label="English question pattern" description="Use {rank} or {value}; optional tokens: {metric}, {scope}, {entityType}, {unit}." minRows={3} value={templateForm.english} onChange={(e) => setTemplateForm((x) => ({ ...x, english: e.currentTarget.value }))} required />
          <Textarea label="Nepali question pattern (optional)" minRows={2} value={templateForm.nepali} onChange={(e) => setTemplateForm((x) => ({ ...x, nepali: e.currentTarget.value }))} />
          <MultiSelect label="Allowed difficulty levels" data={difficulties} value={templateForm.allowedDifficulties} onChange={(v) => setTemplateForm((x) => ({ ...x, allowedDifficulties: v }))} />
          <Group justify="flex-end"><Button variant="default" onClick={() => setTemplateOpened(false)}>Cancel</Button><Button loading={saving} onClick={() => void createTemplate()}>Create template</Button></Group>
        </Stack>
      </Modal>

      <Modal opened={generationOpened} onClose={() => setGenerationOpened(false)} title={`Generate from ${selectedSnapshot?.comparisonCode || 'snapshot'}`} centered>
        <Stack gap="sm">
          <Select label="Question template" searchable data={templates.filter((item) => item.applicableEntityTypes.includes(selectedSnapshot?.entityType || '')).map((item) => ({ value: item._id, label: `${item.templateCode} · ${item.name}` }))} value={generationForm.templateId} onChange={(v) => {
            const nextTemplate = templates.find((item) => item._id === v);
            const nextCategory = rootCategories.find((item) => nextTemplate?.knowledgeScopes.includes(item.knowledgeScope || ''));
            setGenerationForm((x) => ({ ...x, templateId: v || '', categoryId: nextCategory?._id || '', subcategoryId: '', topicId: '' }));
          }} required />
          <Select label="GK category" searchable data={eligibleGenerationCategories.map((item) => ({ value: item._id, label: item.name }))} value={generationForm.categoryId} onChange={(v) => setGenerationForm((x) => ({ ...x, categoryId: v || '', subcategoryId: '', topicId: '' }))} required />
          <Select label="Subcategory (optional)" searchable clearable data={eligibleGenerationSubcategories.map((item) => ({ value: item._id, label: item.name }))} value={generationForm.subcategoryId || null} onChange={(v) => setGenerationForm((x) => ({ ...x, subcategoryId: v || '', topicId: '' }))} />
          <Select label="Topic (optional)" searchable clearable data={topics.map((item) => ({ value: item._id, label: item.name }))} value={generationForm.topicId || null} onChange={(v) => setGenerationForm((x) => ({ ...x, topicId: v || '' }))} />
          <Select label="Difficulty (optional)" clearable data={difficulties} value={generationForm.difficulty || null} onChange={(v) => setGenerationForm((x) => ({ ...x, difficulty: v || '' }))} />
          <NumberInput label="Requested question count" min={1} max={100} value={generationForm.requestedCount} onChange={(v) => setGenerationForm((x) => ({ ...x, requestedCount: Number(v) || 1 }))} />
          <Text size="xs" c="dimmed">Tied rank/value targets are skipped to avoid ambiguous single-answer MCQs. Existing generated questions are not duplicated. All new questions remain pending review.</Text>
          <Group justify="flex-end"><Button variant="default" onClick={() => setGenerationOpened(false)}>Cancel</Button><Button loading={saving} onClick={() => void generateQuestions()}>Generate questions</Button></Group>
        </Stack>
      </Modal>
    </div>
  );
}
