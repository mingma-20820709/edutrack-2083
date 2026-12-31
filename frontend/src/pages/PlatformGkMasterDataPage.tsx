import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Badge, Button, Card, Group, Loader, Modal, MultiSelect, Select,
  Stack, Table, Tabs, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { IconCheck, IconPlus, IconRefresh, IconX } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

type TabKey = 'entities' | 'profiles' | 'areas' | 'languages' | 'currencies' | 'memberships' | 'geography' | 'communities';
type Entity = RecordRow & { entityType: string; knowledgeScope: string; entityCode: string; slug: string; names: { primary: string; english?: string; nepali?: string; aliases?: string[] } };
type Source = { _id: string; sourceCode: string; title: string; publisher: string; status: string };
type RecordRow = Record<string, any> & { _id: string; verificationStatus: string; publicationStatus: string };

const tabLabels: Record<TabKey, string> = {
  entities: 'Canonical entities', profiles: 'Country profiles', areas: 'Administrative areas', languages: 'Languages',
  currencies: 'Currencies', memberships: 'Organization memberships', geography: 'Geographic profiles', communities: 'Communities',
};
const emptyForm: Record<string, string | string[]> = {
  countryEntityId: '', iso3166Alpha2: '', iso3166Alpha3: '', iso3166NumericCode: '',
  callingCodes: '', internetDomains: '', timeZones: '', drivingSide: 'UNKNOWN',
  weekStartsOn: 'MONDAY', dateFormat: '', postalCodeFormat: '', general: '', police: '', fire: '', ambulance: '',
  administrativeAreaEntityId: '', administrativeLevel: 'PROVINCE', parentAreaEntityId: '',
  administrativeCenterEntityId: '', officialCode: '', shortCode: '',
  languageEntityId: '', recognitionStatus: 'OFFICIAL', scopeLevel: 'NATIONAL',
  validFrom: '', validUntil: '', note: '', currencyEntityId: '', usageType: 'OFFICIAL',
  organizationEntityId: '', memberEntityId: '', membershipStatus: 'MEMBER', sourceIds: [],
  featureEntityId: '', featureType: 'RIVER', administrativeAreaEntityIds: [], countryEntityIds: [],
  metric: 'LENGTH', measurementValue: '', measurementUnit: 'km', normalizedValue: '', normalizedUnit: '',
  measurementContext: '', flowDirection: '', sourceWaterEntityId: '', mouthWaterEntityId: '', elevationReference: '',
  establishedDate: '', dissolvedDate: '', pointLabel: '', latitude: '', longitude: '',
  communityEntityId: '', languageEntityIds: [], classificationSystem: '', classificationLabel: '', classificationScopeEntityId: '',
  population: '', populationDate: '', populationBasis: '', populationScopeEntityId: '', description: '', descriptionNepali: '',
};
const splitList = (value: string | string[]) => typeof value === 'string'
  ? value.split(',').map((item) => item.trim()).filter(Boolean)
  : [];

async function fetchAllPages<T>(url: string, params: Record<string, string | number> = {}) {
  const first = await api.get<{ items: T[]; pages: number }>(url, { params: { ...params, page: 1, limit: 100 } });
  const later = await Promise.all(Array.from(
    { length: Math.max(0, first.data.pages - 1) },
    (_, index) => api.get<{ items: T[] }>(url, { params: { ...params, page: index + 2, limit: 100 } }),
  ));
  return [...(first.data.items || []), ...later.flatMap((response) => response.data.items || [])];
}

export function PlatformGkMasterDataPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('profiles');
  const [entities, setEntities] = useState<Record<string, Entity[]>>({});
  const [sources, setSources] = useState<Source[]>([]);
  const [rows, setRows] = useState<Record<TabKey, RecordRow[]>>({
    entities: [], profiles: [], areas: [], languages: [], currencies: [], memberships: [], geography: [], communities: [],
  });
  const [loading, setLoading] = useState(true);
  const [reviewFilter, setReviewFilter] = useState<string | null>('pending');
  const [saving, setSaving] = useState(false);
  const [opened, setOpened] = useState(false);
  const [entityOpened, setEntityOpened] = useState(false);
  const [sourceOpened, setSourceOpened] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [entityForm, setEntityForm] = useState({ entityCode: '', slug: '', entityType: 'COUNTRY', knowledgeScope: 'WORLD', primary: '', english: '', nepali: '', aliases: '', description: '', sourceIds: [] as string[] });
  const [sourceForm, setSourceForm] = useState({ sourceCode: '', title: '', publisher: '', sourceType: 'GOVERNMENT_PUBLICATION', url: '', publicationDate: '', language: 'en', reliabilityLevel: 'PRIMARY', page: '', table: '', section: '', detail: '' });
  const [error, setError] = useState('');
  const [notesOpened, setNotesOpened] = useState(false);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesTitle, setNotesTitle] = useState('');
  const [linkedNotes, setLinkedNotes] = useState<Array<{ _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string }>>([]);

  const entityOptions = useCallback((type: string) => (entities[type] || []).map((entity) => ({
    value: entity._id, label: entity.names.english || entity.names.primary,
  })), [entities]);
  const entityName = useCallback((id?: string | { _id: string; names?: { primary?: string; english?: string } }) => {
    if (!id) return '—';
    if (typeof id !== 'string') return id.names?.english || id.names?.primary || id._id;
    const found = Object.values(entities).flat().find((entity) => entity._id === id);
    return found?.names.english || found?.names.primary || id;
  }, [entities]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const entityTypes = ['COUNTRY', 'LANGUAGE', 'CURRENCY', 'ORGANIZATION', 'ADMINISTRATIVE_AREA', 'CITY', 'RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'OCEAN', 'SEA', 'WATERFALL', 'GLACIER', 'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE', 'COMMUNITY'];
      const [entityResponses, allEntities, sourceList, profileResponse, areaResponse, languageResponse, currencyResponse, membershipResponse, geographyResponse, communityResponse] = await Promise.all([
        Promise.all(entityTypes.map((entityType) => fetchAllPages<Entity>('/gk/entities', { entityType }))),
        fetchAllPages<Entity>('/gk/entities'),
        fetchAllPages<Source>('/gk/sources'),
        api.get<RecordRow[]>('/gk/country-profiles'),
        api.get<RecordRow[]>('/gk/administrative-area-profiles'),
        api.get<RecordRow[]>('/gk/country-language-relations'),
        api.get<RecordRow[]>('/gk/country-currency-relations'),
        api.get<RecordRow[]>('/gk/organization-memberships'),
        api.get<RecordRow[]>('/gk/geographic-profiles'),
        api.get<RecordRow[]>('/gk/community-profiles'),
      ]);
      const nextEntities: Record<string, Entity[]> = {};
      entityTypes.forEach((type, index) => { nextEntities[type] = entityResponses[index]; });
      setEntities(nextEntities);
      setSources(sourceList);
      setRows({
        entities: allEntities,
        profiles: profileResponse.data || [],
        areas: areaResponse.data || [],
        languages: languageResponse.data || [],
        currencies: currencyResponse.data || [],
        memberships: membershipResponse.data || [],
        geography: geographyResponse.data || [],
        communities: communityResponse.data || [],
      });
    } catch {
      setError('Could not load country and organization data. Check the GK API and your Platform Admin session.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openCreate = () => {
    if (activeTab === 'entities') {
      setEntityForm({ entityCode: '', slug: '', entityType: 'COUNTRY', knowledgeScope: 'WORLD', primary: '', english: '', nepali: '', aliases: '', description: '', sourceIds: [] });
      setEntityOpened(true);
      return;
    }
    setForm({ ...emptyForm, countryEntityId: entities.COUNTRY?.[0]?._id || '', memberEntityId: entities.COUNTRY?.[0]?._id || '' });
    setOpened(true);
  };
  const setField = (key: string, value: string | string[] | null) => {
    setForm((current) => ({ ...current, [key]: value ?? '' }));
  };
  const optional = (value: string | string[]) => typeof value === 'string' && value.trim() ? value.trim() : undefined;

  const save = async () => {
    setSaving(true);
    try {
      const sourceIds = Array.isArray(form.sourceIds) ? form.sourceIds : [];
      if (!sourceIds.length) {
        notifications.show({ title: 'Source required', message: 'Attach at least one source before creating a reviewable master-data record.', color: 'yellow' });
        setSaving(false);
        return;
      }
      if (activeTab === 'communities') {
        const classificationClaims = optional(form.classificationSystem) && optional(form.classificationLabel) ? [{
          classificationSystem: String(form.classificationSystem), classificationLabel: String(form.classificationLabel),
          geographicScopeEntityId: optional(form.classificationScopeEntityId), sourceIds,
        }] : [];
        const populationClaims = optional(form.population) && optional(form.populationDate) && optional(form.populationBasis) && optional(form.populationScopeEntityId) ? [{
          population: Number(form.population), referenceDate: String(form.populationDate),
          populationBasis: String(form.populationBasis), geographicScopeEntityId: String(form.populationScopeEntityId), sourceIds,
        }] : [];
        await api.post('/gk/community-profiles', {
          communityEntityId: form.communityEntityId,
          countryEntityIds: Array.isArray(form.countryEntityIds) ? form.countryEntityIds : [],
          administrativeAreaEntityIds: Array.isArray(form.administrativeAreaEntityIds) ? form.administrativeAreaEntityIds : [],
          languageEntityIds: Array.isArray(form.languageEntityIds) ? form.languageEntityIds : [],
          classificationClaims, populationClaims,
          description: optional(form.description), descriptionNepali: optional(form.descriptionNepali), sourceIds,
        });
      } else if (activeTab === 'geography') {
        const measurements = optional(form.measurementValue) ? [{
          metric: String(form.metric), value: Number(form.measurementValue), unit: String(form.measurementUnit),
          ...(optional(form.normalizedValue) ? { normalizedValue: Number(form.normalizedValue), normalizedUnit: String(form.normalizedUnit) } : {}),
          measurementContext: optional(form.measurementContext),
        }] : [];
        await api.post('/gk/geographic-profiles', {
          featureEntityId: form.featureEntityId, featureType: form.featureType,
          countryEntityIds: Array.isArray(form.countryEntityIds) ? form.countryEntityIds : [],
          administrativeAreaEntityIds: Array.isArray(form.administrativeAreaEntityIds) ? form.administrativeAreaEntityIds : [],
          measurements,
          locationPoints: optional(form.latitude) && optional(form.longitude) ? [{ label: String(form.pointLabel || 'Reference point'), latitude: Number(form.latitude), longitude: Number(form.longitude) }] : [],
          flowDirection: optional(form.flowDirection), sourceWaterEntityId: optional(form.sourceWaterEntityId),
          mouthWaterEntityId: optional(form.mouthWaterEntityId), elevationReference: optional(form.elevationReference),
          establishedDate: optional(form.establishedDate), dissolvedDate: optional(form.dissolvedDate), sourceIds,
        });
      } else if (activeTab === 'profiles') {
        await api.post('/gk/country-profiles', {
          countryEntityId: form.countryEntityId,
          iso3166Alpha2: optional(form.iso3166Alpha2), iso3166Alpha3: optional(form.iso3166Alpha3),
          iso3166NumericCode: optional(form.iso3166NumericCode),
          callingCodes: splitList(form.callingCodes), internetDomains: splitList(form.internetDomains),
          timeZones: splitList(form.timeZones), drivingSide: form.drivingSide, weekStartsOn: form.weekStartsOn,
          dateFormat: optional(form.dateFormat), postalCodeFormat: optional(form.postalCodeFormat),
          emergencyNumbers: {
            general: optional(form.general), police: optional(form.police),
            fire: optional(form.fire), ambulance: optional(form.ambulance),
          },
          sourceIds,
        });
      } else if (activeTab === 'areas') {
        await api.post('/gk/administrative-area-profiles', {
          administrativeAreaEntityId: form.administrativeAreaEntityId,
          countryEntityId: form.countryEntityId, administrativeLevel: form.administrativeLevel,
          parentAreaEntityId: optional(form.parentAreaEntityId),
          administrativeCenterEntityId: optional(form.administrativeCenterEntityId),
          officialCode: optional(form.officialCode), shortCode: optional(form.shortCode), sourceIds,
        });
      } else if (activeTab === 'languages') {
        await api.post('/gk/country-language-relations', {
          countryEntityId: form.countryEntityId, languageEntityId: form.languageEntityId,
          recognitionStatus: form.recognitionStatus, scopeLevel: form.scopeLevel,
          administrativeAreaEntityId: optional(form.administrativeAreaEntityId),
          validFrom: optional(form.validFrom), validUntil: optional(form.validUntil),
          note: optional(form.note), sourceIds,
        });
      } else if (activeTab === 'currencies') {
        await api.post('/gk/country-currency-relations', {
          countryEntityId: form.countryEntityId, currencyEntityId: form.currencyEntityId,
          usageType: form.usageType, validFrom: optional(form.validFrom), validUntil: optional(form.validUntil),
          note: optional(form.note), sourceIds,
        });
      } else {
        await api.post('/gk/organization-memberships', {
          organizationEntityId: form.organizationEntityId, memberEntityId: form.memberEntityId,
          membershipStatus: form.membershipStatus, validFrom: optional(form.validFrom),
          validUntil: optional(form.validUntil), note: optional(form.note), sourceIds,
        });
      }
      notifications.show({ title: 'Record submitted for review', message: 'The record is saved as unverified and pending. Approve it after checking the source.', color: 'green' });
      setOpened(false);
      await load();
    } catch (err: any) {
      const message = err?.response?.data?.message;
      notifications.show({ title: 'Could not save record', message: Array.isArray(message) ? message.join(', ') : message || 'Please check the form.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const saveEntity = async () => {
    if (!entityForm.entityCode.trim() || !entityForm.slug.trim() || !entityForm.primary.trim() || !entityForm.sourceIds.length) {
      notifications.show({ title: 'Required information missing', message: 'Entity code, slug, primary name and at least one source are required.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      await api.post('/gk/entities', {
        entityCode: entityForm.entityCode,
        slug: entityForm.slug,
        entityType: entityForm.entityType,
        knowledgeScope: entityForm.knowledgeScope,
        names: {
          primary: entityForm.primary,
          english: optional(entityForm.english),
          nepali: optional(entityForm.nepali),
          aliases: splitList(entityForm.aliases),
        },
        description: optional(entityForm.description),
        sourceIds: entityForm.sourceIds,
      });
      notifications.show({ title: 'Canonical entity created', message: 'The entity is pending Platform Admin verification.', color: 'green' });
      setEntityOpened(false);
      await load();
    } catch (err: any) {
      const message = err?.response?.data?.message;
      notifications.show({ title: 'Could not create entity', message: Array.isArray(message) ? message.join(', ') : message || 'Check the entity fields and source references.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const saveSource = async () => {
    if (!sourceForm.sourceCode.trim() || !sourceForm.title.trim() || !sourceForm.publisher.trim() || !sourceForm.url.trim()) {
      notifications.show({ title: 'Required information missing', message: 'Source code, title, publisher and URL are required.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      await api.post('/gk/sources', {
        sourceCode: sourceForm.sourceCode,
        title: sourceForm.title,
        publisher: sourceForm.publisher,
        sourceType: sourceForm.sourceType,
        url: sourceForm.url,
        publicationDate: optional(sourceForm.publicationDate),
        language: sourceForm.language,
        reliabilityLevel: sourceForm.reliabilityLevel,
        locator: {
          page: optional(sourceForm.page), table: optional(sourceForm.table),
          section: optional(sourceForm.section), detail: optional(sourceForm.detail),
        },
      });
      notifications.show({ title: 'Source registered', message: 'The source is available for attaching to GK records.', color: 'green' });
      setSourceOpened(false);
      await load();
    } catch (err: any) {
      const message = err?.response?.data?.message;
      notifications.show({ title: 'Could not register source', message: Array.isArray(message) ? message.join(', ') : message || 'Check the source details.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const review = async (tab: TabKey, row: RecordRow, status: 'approved' | 'rejected') => {
    const endpoints: Record<TabKey, string> = {
      entities: 'entities', profiles: 'country-profiles', areas: 'administrative-area-profiles',
      languages: 'country-language-relations', currencies: 'country-currency-relations',
      memberships: 'organization-memberships', geography: 'geographic-profiles', communities: 'community-profiles',
    };
    try {
      await api.patch(`/gk/${endpoints[tab]}/${row._id}/review`, { status });
      notifications.show({ title: status === 'approved' ? 'Record published' : 'Record rejected', message: 'Review status updated.', color: status === 'approved' ? 'green' : 'orange' });
      await load();
    } catch (err: any) {
      const message = err?.response?.data?.message;
      notifications.show({ title: 'Review failed', message: Array.isArray(message) ? message.join(', ') : message || 'Could not update review status.', color: 'red' });
    }
  };

  const showLinkedNotes = async (row: RecordRow, tab: TabKey) => {
    const entityId = tab === 'entities' ? row._id
      : tab === 'profiles' ? row.countryEntityId
      : tab === 'areas' ? row.administrativeAreaEntityId
      : tab === 'languages' ? row.languageEntityId
      : tab === 'currencies' ? row.currencyEntityId
      : tab === 'memberships' ? row.organizationEntityId
      : undefined;
    const params: Record<string, string> = tab === 'geography'
      ? { geographicProfileId: row._id }
      : tab === 'communities'
        ? { communityProfileId: row._id }
        : entityId ? { entityId: String(entityId?._id || entityId) } : {};
    if (!Object.keys(params).length) return;
    setNotesTitle(tab === 'geography' ? 'Geographic profile' : tab === 'communities' ? 'Community profile' : entityName(entityId));
    setNotesOpened(true);
    setNotesLoading(true);
    setLinkedNotes([]);
    try {
      const response = await api.get<{ items: Array<{ _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string }> }>('/gk/notes', {
        params: { ...params, page: 1, limit: 100 },
      });
      setLinkedNotes(response.data.items || []);
    } catch {
      notifications.show({ title: 'Linked notes unavailable', message: 'Could not retrieve notes for this reference.', color: 'red' });
    } finally {
      setNotesLoading(false);
    }
  };

  const statusCell = (row: RecordRow, tab: TabKey) => (
    <Group gap={5} wrap="nowrap">
      <Badge color={row.verificationStatus === 'verified' ? 'teal' : 'yellow'} variant="light">{row.verificationStatus || 'unverified'}</Badge>
      <Badge color={row.publicationStatus === 'published' ? 'teal' : row.publicationStatus === 'rejected' ? 'red' : 'orange'} variant="outline">{row.publicationStatus || 'pending'}</Badge>
      {row.publicationStatus !== 'published' && (
        <>
          <Button size="compact-xs" color="teal" variant="light" leftSection={<IconCheck size={12} />} onClick={() => void review(tab, row, 'approved')}>Approve</Button>
          <Button size="compact-xs" color="red" variant="subtle" leftSection={<IconX size={12} />} onClick={() => void review(tab, row, 'rejected')}>Reject</Button>
        </>
      )}
    </Group>
  );

  const sourceOptions = useMemo(() => sources.filter((source) => source.status === 'active')
    .map((source) => ({ value: source._id, label: `${source.sourceCode} · ${source.title} — ${source.publisher}` })), [sources]);

  const renderTable = () => {
    const data = rows[activeTab].filter((row) => {
      if (!reviewFilter) return true;
      if (reviewFilter === 'pending') return row.publicationStatus === 'pending';
      if (reviewFilter === 'needs_review') return row.verificationStatus === 'needs_review' || row.verificationStatus === 'unverified';
      if (reviewFilter === 'verified') return row.verificationStatus === 'verified';
      if (reviewFilter === 'published') return row.publicationStatus === 'published';
      if (reviewFilter === 'rejected') return row.publicationStatus === 'rejected';
      return true;
    });
    const head = activeTab === 'entities'
      ? ['Entity', 'Type', 'Scope', 'Entity code', 'Slug', 'Review']
      : activeTab === 'profiles'
      ? ['Country', 'ISO codes', 'Calling codes', 'Time zones', 'Review']
      : activeTab === 'areas'
        ? ['Area', 'Level', 'Country', 'Parent', 'Official code', 'Review']
        : activeTab === 'languages'
          ? ['Country', 'Language', 'Recognition', 'Scope', 'Validity', 'Review']
          : activeTab === 'currencies'
            ? ['Country', 'Currency', 'Usage', 'Validity', 'Review']
            : activeTab === 'memberships' ? ['Organization', 'Member country', 'Status', 'Validity', 'Review']
              : activeTab === 'geography' ? ['Feature', 'Type', 'Countries', 'Measurements', 'Review'] : ['Community', 'Countries', 'Languages', 'Classification claims', 'Population claims', 'Review'];
    return (
      <Table.ScrollContainer minWidth={900}>
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead><Table.Tr>{head.map((label) => <Table.Th key={label}>{label}</Table.Th>)}</Table.Tr></Table.Thead>
          <Table.Tbody>
            {data.map((row) => {
              const cells = activeTab === 'entities'
                ? [entityName({ _id: row._id, names: row.names }), row.entityType, row.knowledgeScope, row.entityCode, row.slug]
                : activeTab === 'profiles'
                ? [entityName(row.countryEntityId), [row.iso3166Alpha2, row.iso3166Alpha3, row.iso3166NumericCode].filter(Boolean).join(' / ') || '—', (row.callingCodes || []).join(', ') || '—', (row.timeZones || []).join(', ') || '—']
                : activeTab === 'areas'
                  ? [entityName(row.administrativeAreaEntityId), row.administrativeLevel, entityName(row.countryEntityId), entityName(row.parentAreaEntityId), row.officialCode || '—']
                  : activeTab === 'languages'
                    ? [entityName(row.countryEntityId), entityName(row.languageEntityId), row.recognitionStatus, row.scopeLevel, [row.validFrom?.slice(0, 10), row.validUntil?.slice(0, 10)].filter(Boolean).join(' → ') || 'Current']
                    : activeTab === 'currencies'
                      ? [entityName(row.countryEntityId), entityName(row.currencyEntityId), row.usageType, [row.validFrom?.slice(0, 10), row.validUntil?.slice(0, 10)].filter(Boolean).join(' → ') || 'Current']
                      : activeTab === 'memberships'
                        ? [entityName(row.organizationEntityId), entityName(row.memberEntityId), row.membershipStatus, [row.validFrom?.slice(0, 10), row.validUntil?.slice(0, 10)].filter(Boolean).join(' → ') || 'Current']
                        : activeTab === 'geography'
                          ? [entityName(row.featureEntityId), row.featureType, (row.countryEntityIds || []).map((id: string) => entityName(id)).join(', ') || '—', (row.measurements || []).map((m: any) => `${m.metric}: ${m.value} ${m.unit}`).join('; ') || '—']
                          : [entityName(row.communityEntityId), (row.countryEntityIds || []).map((id: string) => entityName(id)).join(', ') || '—', (row.languageEntityIds || []).map((id: string) => entityName(id)).join(', ') || '—', String((row.classificationClaims || []).length), String((row.populationClaims || []).length)];
              return <Table.Tr key={row._id}>{cells.map((cell, index) => <Table.Td key={index}><Text size="sm">{cell || '—'}</Text></Table.Td>)}<Table.Td><Stack gap={5}><Button size="compact-xs" variant="subtle" onClick={() => void showLinkedNotes(row, activeTab)}>Linked notes</Button>{statusCell(row, activeTab)}</Stack></Table.Td></Table.Tr>;
            })}
            {!data.length && <Table.Tr><Table.Td colSpan={head.length}><Text c="dimmed" ta="center" py="lg">No records match this review filter.</Text></Table.Td></Table.Tr>}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    );
  };

  const renderForm = () => {
    const countrySelect = <Select label="Country" searchable data={entityOptions('COUNTRY')} value={String(form.countryEntityId || '')} onChange={(v) => setField('countryEntityId', v)} required />;
    const sourcesSelect = <MultiSelect label="Source references" searchable data={sourceOptions} value={Array.isArray(form.sourceIds) ? form.sourceIds : []} onChange={(v) => setField('sourceIds', v)} required />;
    if (activeTab === 'entities') return <></>;
    if (activeTab === 'communities') return <>
      <Select label="Community entity" searchable data={entityOptions('COMMUNITY')} value={String(form.communityEntityId)} onChange={(v) => setField('communityEntityId', v)} required />
      <MultiSelect label="Countries / territories" searchable data={entityOptions('COUNTRY')} value={Array.isArray(form.countryEntityIds) ? form.countryEntityIds : []} onChange={(v) => setField('countryEntityIds', v)} />
      <MultiSelect label="Administrative areas" searchable data={entityOptions('ADMINISTRATIVE_AREA')} value={Array.isArray(form.administrativeAreaEntityIds) ? form.administrativeAreaEntityIds : []} onChange={(v) => setField('administrativeAreaEntityIds', v)} />
      <MultiSelect label="Associated languages" searchable data={entityOptions('LANGUAGE')} value={Array.isArray(form.languageEntityIds) ? form.languageEntityIds : []} onChange={(v) => setField('languageEntityIds', v)} />
      <Text fw={600} size="sm">Source-attributed classification (optional)</Text>
      <Group grow><TextInput label="Classification system" placeholder="e.g. Census year / issuing authority" value={String(form.classificationSystem)} onChange={(e) => setField('classificationSystem', e.currentTarget.value)} /><TextInput label="Reported label" value={String(form.classificationLabel)} onChange={(e) => setField('classificationLabel', e.currentTarget.value)} /></Group>
      <Select label="Classification geographic scope" searchable clearable data={[...entityOptions('COUNTRY'), ...entityOptions('ADMINISTRATIVE_AREA')]} value={String(form.classificationScopeEntityId) || null} onChange={(v) => setField('classificationScopeEntityId', v)} />
      <Text fw={600} size="sm">Population claim (optional; never compare without matching census basis)</Text>
      <Group grow><TextInput label="Population" type="number" min={1} value={String(form.population)} onChange={(e) => setField('population', e.currentTarget.value)} /><TextInput label="Reference date" type="date" value={String(form.populationDate)} onChange={(e) => setField('populationDate', e.currentTarget.value)} /></Group>
      <TextInput label="Population basis / methodology" placeholder="e.g. self-identified population in national census" value={String(form.populationBasis)} onChange={(e) => setField('populationBasis', e.currentTarget.value)} />
      <Select label="Population geographic scope" searchable data={[...entityOptions('COUNTRY'), ...entityOptions('ADMINISTRATIVE_AREA')]} value={String(form.populationScopeEntityId) || null} onChange={(v) => setField('populationScopeEntityId', v)} />
      <Textarea label="Description" value={String(form.description)} onChange={(e) => setField('description', e.currentTarget.value)} />
      <Textarea label="Description (Nepali)" value={String(form.descriptionNepali)} onChange={(e) => setField('descriptionNepali', e.currentTarget.value)} />
      {sourcesSelect}
    </>;
    if (activeTab === 'geography') return <>
      <Select label="Geographic feature entity" searchable data={entityOptions(String(form.featureType))} value={String(form.featureEntityId)} onChange={(v) => setField('featureEntityId', v)} required />
      <Select label="Feature type" data={['RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'OCEAN', 'SEA', 'WATERFALL', 'GLACIER', 'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))} value={String(form.featureType)} onChange={(v) => setForm((x) => ({ ...x, featureType: v || 'RIVER', featureEntityId: '' }))} required />
      <MultiSelect label="Countries / territories" searchable data={entityOptions('COUNTRY')} value={Array.isArray(form.countryEntityIds) ? form.countryEntityIds : []} onChange={(v) => setField('countryEntityIds', v)} />
      <MultiSelect label="Administrative areas" searchable data={entityOptions('ADMINISTRATIVE_AREA')} value={Array.isArray(form.administrativeAreaEntityIds) ? form.administrativeAreaEntityIds : []} onChange={(v) => setField('administrativeAreaEntityIds', v)} />
      <Text fw={600} size="sm">Primary measurement (optional)</Text>
      <Group grow><Select label="Metric" data={['LENGTH', 'AREA', 'ELEVATION', 'DEPTH', 'VOLUME', 'WIDTH', 'DISCHARGE', 'POPULATION', 'OTHER'].map((v) => ({ value: v, label: v }))} value={String(form.metric)} onChange={(v) => setField('metric', v)} /><TextInput label="Value" type="number" min={0} value={String(form.measurementValue)} onChange={(e) => setField('measurementValue', e.currentTarget.value)} /><TextInput label="Unit" value={String(form.measurementUnit)} onChange={(e) => setField('measurementUnit', e.currentTarget.value)} /></Group>
      <Group grow><TextInput label="Normalized value" type="number" min={0} value={String(form.normalizedValue)} onChange={(e) => setField('normalizedValue', e.currentTarget.value)} /><TextInput label="Normalized unit" value={String(form.normalizedUnit)} onChange={(e) => setField('normalizedUnit', e.currentTarget.value)} /></Group>
      <TextInput label="Measurement context" value={String(form.measurementContext)} onChange={(e) => setField('measurementContext', e.currentTarget.value)} />
      <Text fw={600} size="sm">Geographic details</Text>
      <TextInput label="Flow direction (rivers / currents)" value={String(form.flowDirection)} onChange={(e) => setField('flowDirection', e.currentTarget.value)} />
      <Group grow><Select label="Source water body" searchable clearable data={['RIVER', 'LAKE', 'SEA', 'OCEAN'].flatMap((type) => entityOptions(type))} value={String(form.sourceWaterEntityId) || null} onChange={(v) => setField('sourceWaterEntityId', v)} /><Select label="Mouth / receiving water body" searchable clearable data={['RIVER', 'LAKE', 'SEA', 'OCEAN'].flatMap((type) => entityOptions(type))} value={String(form.mouthWaterEntityId) || null} onChange={(v) => setField('mouthWaterEntityId', v)} /></Group>
      <TextInput label="Elevation reference (e.g. above mean sea level)" value={String(form.elevationReference)} onChange={(e) => setField('elevationReference', e.currentTarget.value)} />
      <Text fw={600} size="sm">Reference coordinates (optional)</Text>
      <TextInput label="Point label" value={String(form.pointLabel)} onChange={(e) => setField('pointLabel', e.currentTarget.value)} />
      <Group grow><TextInput label="Latitude" type="number" value={String(form.latitude)} onChange={(e) => setField('latitude', e.currentTarget.value)} /><TextInput label="Longitude" type="number" value={String(form.longitude)} onChange={(e) => setField('longitude', e.currentTarget.value)} /></Group>
      <Group grow><TextInput label="Established date" type="date" value={String(form.establishedDate)} onChange={(e) => setField('establishedDate', e.currentTarget.value)} /><TextInput label="Dissolved date" type="date" value={String(form.dissolvedDate)} onChange={(e) => setField('dissolvedDate', e.currentTarget.value)} /></Group>
      {sourcesSelect}
    </>;
    if (activeTab === 'profiles') return <>
      {countrySelect}
      <Group grow><TextInput label="ISO alpha-2" maxLength={2} value={String(form.iso3166Alpha2)} onChange={(e) => setField('iso3166Alpha2', e.currentTarget.value)} /><TextInput label="ISO alpha-3" maxLength={3} value={String(form.iso3166Alpha3)} onChange={(e) => setField('iso3166Alpha3', e.currentTarget.value)} /><TextInput label="ISO numeric" maxLength={3} value={String(form.iso3166NumericCode)} onChange={(e) => setField('iso3166NumericCode', e.currentTarget.value)} /></Group>
      <TextInput label="Calling codes" description="Comma-separated, e.g. +977" value={String(form.callingCodes)} onChange={(e) => setField('callingCodes', e.currentTarget.value)} />
      <TextInput label="Internet domains" description="Comma-separated, e.g. .np" value={String(form.internetDomains)} onChange={(e) => setField('internetDomains', e.currentTarget.value)} />
      <TextInput label="Time zones" description="Comma-separated IANA names" value={String(form.timeZones)} onChange={(e) => setField('timeZones', e.currentTarget.value)} />
      <Group grow><Select label="Driving side" data={['LEFT', 'RIGHT', 'UNKNOWN']} value={String(form.drivingSide)} onChange={(v) => setField('drivingSide', v)} /><Select label="Week starts on" data={['MONDAY', 'SUNDAY', 'SATURDAY']} value={String(form.weekStartsOn)} onChange={(v) => setField('weekStartsOn', v)} /></Group>
      <Group grow><TextInput label="Date format" value={String(form.dateFormat)} onChange={(e) => setField('dateFormat', e.currentTarget.value)} /><TextInput label="Postal code format" value={String(form.postalCodeFormat)} onChange={(e) => setField('postalCodeFormat', e.currentTarget.value)} /></Group>
      <Text fw={600} size="sm">Emergency numbers</Text>
      <Group grow><TextInput label="General" value={String(form.general)} onChange={(e) => setField('general', e.currentTarget.value)} /><TextInput label="Police" value={String(form.police)} onChange={(e) => setField('police', e.currentTarget.value)} /></Group>
      <Group grow><TextInput label="Fire" value={String(form.fire)} onChange={(e) => setField('fire', e.currentTarget.value)} /><TextInput label="Ambulance" value={String(form.ambulance)} onChange={(e) => setField('ambulance', e.currentTarget.value)} /></Group>
      {sourcesSelect}
    </>;
    if (activeTab === 'areas') return <>
      <Select label="Administrative area entity" searchable data={entityOptions('ADMINISTRATIVE_AREA')} value={String(form.administrativeAreaEntityId)} onChange={(v) => setField('administrativeAreaEntityId', v)} required />
      {countrySelect}
      <Select label="Administrative level" data={['PROVINCE', 'STATE', 'REGION', 'DISTRICT', 'COUNTY', 'METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY', 'MUNICIPALITY', 'RURAL_MUNICIPALITY', 'WARD', 'OTHER'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))} value={String(form.administrativeLevel)} onChange={(v) => setField('administrativeLevel', v)} required />
      <Select label="Parent area (optional)" searchable clearable data={entityOptions('ADMINISTRATIVE_AREA')} value={String(form.parentAreaEntityId) || null} onChange={(v) => setField('parentAreaEntityId', v)} />
      <Select label="Administrative center (optional)" searchable clearable data={entityOptions('CITY')} value={String(form.administrativeCenterEntityId) || null} onChange={(v) => setField('administrativeCenterEntityId', v)} />
      <Group grow><TextInput label="Official code" value={String(form.officialCode)} onChange={(e) => setField('officialCode', e.currentTarget.value)} /><TextInput label="Short code" value={String(form.shortCode)} onChange={(e) => setField('shortCode', e.currentTarget.value)} /></Group>
      {sourcesSelect}
    </>;
    if (activeTab === 'languages') return <>
      {countrySelect}
      <Select label="Language entity" searchable data={entityOptions('LANGUAGE')} value={String(form.languageEntityId)} onChange={(v) => setField('languageEntityId', v)} required />
      <Group grow><Select label="Recognition status" data={['OFFICIAL', 'NATIONAL', 'WORKING', 'RECOGNIZED', 'MINORITY', 'SIGN_LANGUAGE']} value={String(form.recognitionStatus)} onChange={(v) => setField('recognitionStatus', v)} /><Select label="Scope" data={['NATIONAL', 'PROVINCE', 'STATE', 'REGIONAL', 'LOCAL']} value={String(form.scopeLevel)} onChange={(v) => setField('scopeLevel', v)} /></Group>
      <Select label="Administrative area (required for non-national scope)" searchable clearable data={entityOptions('ADMINISTRATIVE_AREA')} value={String(form.administrativeAreaEntityId) || null} onChange={(v) => setField('administrativeAreaEntityId', v)} />
      <Group grow><TextInput type="date" label="Valid from" value={String(form.validFrom)} onChange={(e) => setField('validFrom', e.currentTarget.value)} /><TextInput type="date" label="Valid until" value={String(form.validUntil)} onChange={(e) => setField('validUntil', e.currentTarget.value)} /></Group>
      <Textarea label="Notes" value={String(form.note)} onChange={(e) => setField('note', e.currentTarget.value)} />
      {sourcesSelect}
    </>;
    if (activeTab === 'currencies') return <>
      {countrySelect}
      <Select label="Currency entity" searchable data={entityOptions('CURRENCY')} value={String(form.currencyEntityId)} onChange={(v) => setField('currencyEntityId', v)} required />
      <Select label="Usage type" data={['OFFICIAL', 'LEGAL_TENDER', 'ACCOUNTING', 'PARALLEL', 'FORMER']} value={String(form.usageType)} onChange={(v) => setField('usageType', v)} />
      <Group grow><TextInput type="date" label="Valid from" value={String(form.validFrom)} onChange={(e) => setField('validFrom', e.currentTarget.value)} /><TextInput type="date" label="Valid until (required for former)" value={String(form.validUntil)} onChange={(e) => setField('validUntil', e.currentTarget.value)} /></Group>
      <Textarea label="Notes" value={String(form.note)} onChange={(e) => setField('note', e.currentTarget.value)} />
      {sourcesSelect}
    </>;
    return <>
      <Select label="Organization entity" searchable data={entityOptions('ORGANIZATION')} value={String(form.organizationEntityId)} onChange={(v) => setField('organizationEntityId', v)} required />
      <Select label="Member country" searchable data={entityOptions('COUNTRY')} value={String(form.memberEntityId)} onChange={(v) => setField('memberEntityId', v)} required />
      <Select label="Membership status" data={['MEMBER', 'ASSOCIATE_MEMBER', 'OBSERVER', 'SUSPENDED', 'WITHDRAWN']} value={String(form.membershipStatus)} onChange={(v) => setField('membershipStatus', v)} />
      <Group grow><TextInput type="date" label="Valid from" value={String(form.validFrom)} onChange={(e) => setField('validFrom', e.currentTarget.value)} /><TextInput type="date" label="Valid until" value={String(form.validUntil)} onChange={(e) => setField('validUntil', e.currentTarget.value)} /></Group>
      <Textarea label="Notes" value={String(form.note)} onChange={(e) => setField('note', e.currentTarget.value)} />
      {sourcesSelect}
    </>;
  };

  return (
    <div className="page">
      <Group justify="space-between" align="flex-start" mb="lg">
        <div>
          <Text size="sm" c="dimmed">Independent GK · Canonical reference data</Text>
          <Title order={2}>Countries, Geography & Organizations</Title>
          <Text c="dimmed" mt={6}>Manage source-backed country identifiers, administrative hierarchy, language and currency history, and organization membership.</Text>
        </div>
        <Group>
          <Button variant="default" leftSection={<IconRefresh size={16} />} onClick={() => void load()}>Refresh</Button>
          <Button variant="light" leftSection={<IconPlus size={16} />} onClick={() => setSourceOpened(true)}>Register source</Button>
          <Button leftSection={<IconPlus size={16} />} onClick={openCreate}>Add {activeTab === 'entities' ? 'entity' : tabLabels[activeTab].replace(/s$/, '')}</Button>
        </Group>
      </Group>

      {error && <Alert color="red" title="Data could not be loaded" mb="md">{error}</Alert>}
      <Card withBorder radius="lg" p="md">
        <Group justify="space-between" mb="md" align="end">
          <div><Text fw={600}>Master-data review queue</Text><Text size="xs" c="dimmed">Filter records by verification and publication lifecycle.</Text></div>
          <Select label="Review status" value={reviewFilter} onChange={setReviewFilter} clearable data={[
            { value: 'pending', label: 'Pending publication review' },
            { value: 'needs_review', label: 'Unverified / needs review' },
            { value: 'verified', label: 'Verified' },
            { value: 'published', label: 'Published' },
            { value: 'rejected', label: 'Rejected' },
          ]} />
        </Group>
        <Tabs value={activeTab} onChange={(value) => setActiveTab((value as TabKey) || 'profiles')}>
          <Tabs.List mb="md">
            {(Object.keys(tabLabels) as TabKey[]).map((tab) => <Tabs.Tab key={tab} value={tab}>{tabLabels[tab]} <Badge size="xs" variant="light" ml={5}>{rows[tab].length}</Badge></Tabs.Tab>)}
          </Tabs.List>
          {loading ? <Group justify="center" py="xl"><Loader size="sm" /></Group> : renderTable()}
        </Tabs>
      </Card>

      <Modal opened={notesOpened} onClose={() => setNotesOpened(false)} title={"GK Notes · " + notesTitle} size="lg">
        <Stack>
          {notesLoading ? <Group justify="center" py="md"><Loader size="sm" /></Group> : linkedNotes.length ? linkedNotes.map((note) => (
            <Card key={note._id} withBorder radius="md" p="sm">
              <Text fw={600}>{note.title}</Text>
              {note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>}
              {note.summary && <Text size="sm" mt={6}>{note.summary}</Text>}
              {note.summaryNepali && <Text size="sm" c="dimmed">{note.summaryNepali}</Text>}
            </Card>
          )) : <Text size="sm" c="dimmed">No published GK Notes currently reference this item.</Text>}
        </Stack>
      </Modal>

      <Modal opened={opened} onClose={() => setOpened(false)} title={`Create ${tabLabels[activeTab].replace(/s$/, '')}`} size="lg" centered>
        <Stack gap="sm">
          {renderForm()}
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setOpened(false)}>Cancel</Button>
            <Button loading={saving} onClick={() => void save()}>Save as pending</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={entityOpened} onClose={() => setEntityOpened(false)} title="Create canonical GK entity" size="lg" centered>
        <Stack gap="sm">
          <Group grow>
            <TextInput label="Entity code" placeholder="COUNTRY-NPL" value={entityForm.entityCode} onChange={(e) => setEntityForm((v) => ({ ...v, entityCode: e.currentTarget.value }))} required />
            <TextInput label="Stable slug" placeholder="nepal" value={entityForm.slug} onChange={(e) => setEntityForm((v) => ({ ...v, slug: e.currentTarget.value }))} required />
          </Group>
          <Group grow>
            <Select label="Entity type" searchable data={['CONTINENT', 'COUNTRY', 'TERRITORY', 'ADMINISTRATIVE_AREA', 'CITY', 'LANGUAGE', 'CURRENCY', 'ORGANIZATION', 'RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'OCEAN', 'SEA', 'WATERFALL', 'GLACIER', 'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE', 'COMMUNITY', 'PERSON', 'HISTORICAL_EVENT', 'SCIENTIFIC_ENTITY', 'PLANET', 'STAR', 'GALAXY', 'MOON', 'SPACE_MISSION', 'SPECIES', 'FOOD', 'SONG', 'NATIONAL_SYMBOL', 'SPORT', 'TEAM', 'TOURNAMENT', 'AWARD', 'INVENTION', 'OTHER'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))} value={entityForm.entityType} onChange={(v) => setEntityForm((x) => ({ ...x, entityType: v || 'OTHER' }))} />
            <Select label="Knowledge scope" data={['NEPAL', 'WORLD', 'IQ']} value={entityForm.knowledgeScope} onChange={(v) => setEntityForm((x) => ({ ...x, knowledgeScope: v || 'WORLD' }))} />
          </Group>
          <TextInput label="Primary name" value={entityForm.primary} onChange={(e) => setEntityForm((v) => ({ ...v, primary: e.currentTarget.value }))} required />
          <Group grow>
            <TextInput label="English name" value={entityForm.english} onChange={(e) => setEntityForm((v) => ({ ...v, english: e.currentTarget.value }))} />
            <TextInput label="Nepali name" value={entityForm.nepali} onChange={(e) => setEntityForm((v) => ({ ...v, nepali: e.currentTarget.value }))} />
          </Group>
          <TextInput label="Aliases" description="Comma-separated alternative names" value={entityForm.aliases} onChange={(e) => setEntityForm((v) => ({ ...v, aliases: e.currentTarget.value }))} />
          <Textarea label="Description" value={entityForm.description} onChange={(e) => setEntityForm((v) => ({ ...v, description: e.currentTarget.value }))} />
          <MultiSelect label="Source references" searchable data={sourceOptions} value={entityForm.sourceIds} onChange={(v) => setEntityForm((x) => ({ ...x, sourceIds: v }))} required />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setEntityOpened(false)}>Cancel</Button>
            <Button loading={saving} onClick={() => void saveEntity()}>Create pending entity</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={sourceOpened} onClose={() => setSourceOpened(false)} title="Register a GK source" size="lg" centered>
        <Stack gap="sm">
          <Group grow>
            <TextInput label="Source code" placeholder="NSO-CENSUS-2021" value={sourceForm.sourceCode} onChange={(e) => setSourceForm((v) => ({ ...v, sourceCode: e.currentTarget.value }))} required />
            <Select label="Source type" data={['GOVERNMENT_PUBLICATION', 'OFFICIAL_ORGANIZATION', 'CENSUS', 'SCIENTIFIC_PAPER', 'RESEARCH_INSTITUTION', 'EDUCATIONAL_PUBLICATION', 'HISTORICAL_ARCHIVE', 'REFERENCE_PUBLICATION', 'OTHER'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))} value={sourceForm.sourceType} onChange={(v) => setSourceForm((x) => ({ ...x, sourceType: v || 'OTHER' }))} />
          </Group>
          <TextInput label="Source title" value={sourceForm.title} onChange={(e) => setSourceForm((v) => ({ ...v, title: e.currentTarget.value }))} required />
          <Group grow>
            <TextInput label="Publisher / institution" value={sourceForm.publisher} onChange={(e) => setSourceForm((v) => ({ ...v, publisher: e.currentTarget.value }))} required />
            <TextInput label="Publication date" type="date" value={sourceForm.publicationDate} onChange={(e) => setSourceForm((v) => ({ ...v, publicationDate: e.currentTarget.value }))} />
          </Group>
          <TextInput label="HTTPS or HTTP source URL" value={sourceForm.url} onChange={(e) => setSourceForm((v) => ({ ...v, url: e.currentTarget.value }))} required />
          <Group grow>
            <Select label="Language" data={[{ value: 'en', label: 'English' }, { value: 'ne', label: 'Nepali' }, { value: 'other', label: 'Other' }]} value={sourceForm.language} onChange={(v) => setSourceForm((x) => ({ ...x, language: v || 'en' }))} />
            <Select label="Reliability" data={['PRIMARY', 'SECONDARY', 'TERTIARY']} value={sourceForm.reliabilityLevel} onChange={(v) => setSourceForm((x) => ({ ...x, reliabilityLevel: v || 'SECONDARY' }))} />
          </Group>
          <Text fw={600} size="sm">Precise locator (optional)</Text>
          <Group grow>
            <TextInput label="Page" value={sourceForm.page} onChange={(e) => setSourceForm((v) => ({ ...v, page: e.currentTarget.value }))} />
            <TextInput label="Table" value={sourceForm.table} onChange={(e) => setSourceForm((v) => ({ ...v, table: e.currentTarget.value }))} />
          </Group>
          <TextInput label="Section" value={sourceForm.section} onChange={(e) => setSourceForm((v) => ({ ...v, section: e.currentTarget.value }))} />
          <Textarea label="Detail / locator note" value={sourceForm.detail} onChange={(e) => setSourceForm((v) => ({ ...v, detail: e.currentTarget.value }))} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setSourceOpened(false)}>Cancel</Button>
            <Button loading={saving} onClick={() => void saveSource()}>Register source</Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
