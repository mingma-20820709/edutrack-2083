import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Card, Group, Loader, Modal, Select, SimpleGrid, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { IconMap2, IconSearch } from '@tabler/icons-react';
import api from '../lib/api';

type Entity = {
  _id: string;
  entityCode: string;
  entityType: string;
  names: { primary: string; english?: string; nepali?: string; aliases?: string[] };
};
type AreaProfile = {
  _id: string;
  administrativeAreaEntityId: string | Entity;
  countryEntityId: string | Entity;
  administrativeLevel: string;
  parentAreaEntityId?: string | Entity;
  officialCode?: string;
  shortCode?: string;
  verificationStatus: string;
  publicationStatus: string;
};
type Note = { _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string };

const idOf = (value?: string | { _id: string }) => typeof value === 'string' ? value : value?._id || '';
const levelLabels: Record<string, string> = {
  PROVINCE: 'Province', DISTRICT: 'District', RURAL_MUNICIPALITY: 'Rural Municipality',
  MUNICIPALITY: 'Municipality', METROPOLITAN_CITY: 'Metropolitan City',
  SUB_METROPOLITAN_CITY: 'Sub-metropolitan City',
};

async function fetchAllPages<T>(url: string, params: Record<string, string | number> = {}) {
  const first = await api.get<{ items: T[]; pages: number }>(url, { params: { ...params, page: 1, limit: 100 } });
  const later = await Promise.all(Array.from({ length: Math.max(0, first.data.pages - 1) },
    (_, index) => api.get<{ items: T[] }>(url, { params: { ...params, page: index + 2, limit: 100 } })));
  return [...(first.data.items || []), ...later.flatMap((response) => response.data.items || [])];
}

export function PlatformGkGeographyPage() {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [profiles, setProfiles] = useState<AreaProfile[]>([]);
  const [provinceId, setProvinceId] = useState<string | null>(null);
  const [districtId, setDistrictId] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<AreaProfile | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [entityRows, profileRows] = await Promise.all([
        fetchAllPages<Entity>('/gk/entities', { entityType: 'ADMINISTRATIVE_AREA', knowledgeScope: 'NEPAL' }),
        api.get<AreaProfile[]>('/gk/administrative-area-profiles', { params: { countryEntityId: 'NPL' } }),
      ]);
      setEntities(entityRows);
      setProfiles(profileRows.data || []);
    } catch {
      setError('Could not load Nepal geographic records. Check the GK API and your Platform Admin session.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const entityById = useMemo(() => new Map(entities.map((entity) => [entity._id, entity])), [entities]);
  const profileByAreaId = useMemo(() => new Map(profiles.map((profile) => [idOf(profile.administrativeAreaEntityId), profile])), [profiles]);
  const entityLabel = (id: string) => {
    const entity = entityById.get(id);
    return entity?.names.english || entity?.names.primary || id;
  };
  const provinces = profiles.filter((profile) => profile.administrativeLevel === 'PROVINCE');
  const districts = profiles.filter((profile) => profile.administrativeLevel === 'DISTRICT');
  const localLevels = profiles.filter((profile) => ['RURAL_MUNICIPALITY', 'MUNICIPALITY', 'METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY'].includes(profile.administrativeLevel));

  const districtOptions = useMemo(() => profiles.filter((profile) =>
    profile.administrativeLevel === 'DISTRICT' && (!provinceId || idOf(profile.parentAreaEntityId) === provinceId))
    .map((profile) => ({ value: idOf(profile.administrativeAreaEntityId), label: entityLabel(idOf(profile.administrativeAreaEntityId)) }))
    .sort((a, b) => a.label.localeCompare(b.label)), [profiles, provinceId, entityById]);

  const visibleRows = useMemo(() => profiles.filter((profile) => {
    if (provinceId) {
      const province = profile.administrativeLevel === 'PROVINCE'
        ? idOf(profile.administrativeAreaEntityId) === provinceId
        : profile.administrativeLevel === 'DISTRICT'
          ? idOf(profile.parentAreaEntityId) === provinceId
          : idOf(profile.parentAreaEntityId) === districtId && districtId
            ? idOf(profile.parentAreaEntityId) === districtId
            : (() => {
                const district = profileByAreaId.get(idOf(profile.parentAreaEntityId));
                return idOf(district?.parentAreaEntityId) === provinceId;
              })();
      if (!province) return false;
    }
    if (districtId) {
      if (profile.administrativeLevel === 'DISTRICT' && idOf(profile.administrativeAreaEntityId) !== districtId) return false;
      if (['RURAL_MUNICIPALITY', 'MUNICIPALITY', 'METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY'].includes(profile.administrativeLevel) && idOf(profile.parentAreaEntityId) !== districtId) return false;
    }
    if (level && profile.administrativeLevel !== level) return false;
    const entity = entityById.get(idOf(profile.administrativeAreaEntityId));
    const term = search.trim().toLocaleLowerCase();
    if (term && ![entity?.names.primary, entity?.names.english, entity?.names.nepali, entity?.entityCode, profile.officialCode, profile.shortCode]
      .some((value) => String(value || '').toLocaleLowerCase().includes(term))) return false;
    return true;
  }).sort((a, b) => {
    const order = ['PROVINCE', 'DISTRICT', 'METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY', 'MUNICIPALITY', 'RURAL_MUNICIPALITY'];
    return order.indexOf(a.administrativeLevel) - order.indexOf(b.administrativeLevel) ||
      entityLabel(idOf(a.administrativeAreaEntityId)).localeCompare(entityLabel(idOf(b.administrativeAreaEntityId)));
  }), [profiles, provinceId, districtId, level, search, entityById, profileByAreaId]);

  const openLinkedNotes = async (profile: AreaProfile) => {
    setSelected(profile);
    setNotes([]);
    setNotesLoading(true);
    try {
      const response = await api.get<{ items: Note[] }>('/gk/notes', {
        params: { entityId: idOf(profile.administrativeAreaEntityId), page: 1, limit: 100 },
      });
      setNotes(response.data.items || []);
    } catch {
      setNotes([]);
    } finally {
      setNotesLoading(false);
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Group gap="xs"><IconMap2 size={23} /><Title order={2}>Nepal Geographic Explorer</Title></Group>
          <Text c="dimmed" size="sm">Explore the canonical province → district → local-government hierarchy and its linked GK Notes.</Text>
        </div>
        <Badge color="blue" variant="light">Platform Admin</Badge>
      </Group>
      {error && <Alert color="red" title="Geography unavailable">{error}</Alert>}
      <SimpleGrid cols={{ base: 2, sm: 4 }}>
        <Card withBorder><Text size="xs" c="dimmed">Provinces</Text><Title order={2}>{provinces.length}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Districts</Text><Title order={2}>{districts.length}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Local levels</Text><Title order={2}>{localLevels.length}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Total profiles</Text><Title order={2}>{profiles.length}</Title></Card>
      </SimpleGrid>
      <Card withBorder>
        <Stack gap="sm">
          <Group grow align="end">
            <Select label="Province" placeholder="All provinces" clearable searchable value={provinceId}
              data={provinces.map((profile) => ({ value: idOf(profile.administrativeAreaEntityId), label: entityLabel(idOf(profile.administrativeAreaEntityId)) })).sort((a,b) => a.label.localeCompare(b.label))}
              onChange={(value) => { setProvinceId(value); setDistrictId(null); }} />
            <Select label="District" placeholder="All districts" clearable searchable value={districtId}
              data={districtOptions} onChange={setDistrictId} disabled={!provinceId} />
            <Select label="Administrative level" placeholder="All levels" clearable value={level}
              data={Object.entries(levelLabels).map(([value,label]) => ({ value, label }))} onChange={setLevel} />
            <TextInput label="Search name / code" placeholder="Nepali, English or official code" leftSection={<IconSearch size={15} />}
              value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
          </Group>
          <Group justify="space-between">
            <Text size="sm" c="dimmed">{visibleRows.length} matching administrative areas</Text>
            <Text size="xs" c="dimmed">Records remain pending until independently verified and approved.</Text>
          </Group>
          {loading ? <Group justify="center" py="xl"><Loader size="sm" /></Group> : (
            <Table.ScrollContainer minWidth={900}>
              <Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Area</Table.Th><Table.Th>Level</Table.Th><Table.Th>Parent</Table.Th><Table.Th>Official code</Table.Th><Table.Th>Verification</Table.Th><Table.Th>Publication</Table.Th><Table.Th>Linked content</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {visibleRows.map((profile) => {
                    const id = idOf(profile.administrativeAreaEntityId);
                    const parentId = idOf(profile.parentAreaEntityId);
                    const entity = entityById.get(id);
                    return <Table.Tr key={profile._id}>
                      <Table.Td><Stack gap={1}><Text fw={600} size="sm">{entityLabel(id)}</Text>{entity?.names.nepali && <Text size="xs" c="dimmed">{entity.names.nepali}</Text>}<Text size="xs" c="dimmed">{entity?.entityCode || 'No entity code'}</Text></Stack></Table.Td>
                      <Table.Td>{levelLabels[profile.administrativeLevel] || profile.administrativeLevel}</Table.Td>
                      <Table.Td>{parentId ? entityLabel(parentId) : 'Nepal'}</Table.Td>
                      <Table.Td>{profile.officialCode || profile.shortCode || '—'}</Table.Td>
                      <Table.Td><Badge color={profile.verificationStatus === 'verified' ? 'teal' : 'yellow'}>{profile.verificationStatus || 'unverified'}</Badge></Table.Td>
                      <Table.Td><Badge color={profile.publicationStatus === 'published' ? 'teal' : 'orange'}>{profile.publicationStatus || 'pending'}</Badge></Table.Td>
                      <Table.Td><Text size="sm" c="blue" style={{ cursor: 'pointer' }} onClick={() => void openLinkedNotes(profile)}>View linked GK Notes</Text></Table.Td>
                    </Table.Tr>;
                  })}
                  {!visibleRows.length && <Table.Tr><Table.Td colSpan={7}><Text ta="center" c="dimmed" py="lg">No areas match these filters.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Stack>
      </Card>
      <Modal opened={!!selected} onClose={() => setSelected(null)} title={selected ? entityLabel(idOf(selected.administrativeAreaEntityId)) + ' · Linked GK Notes' : 'Linked GK Notes'} size="lg">
        {notesLoading ? <Group justify="center" py="lg"><Loader size="sm" /></Group> : notes.length ? <Stack>{notes.map((note) => <Card key={note._id} withBorder><Text fw={600}>{note.title}</Text>{note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>{note.summary && <Text size="sm" mt="xs">{note.summary}</Text>}</Card>)}</Stack> : <Text size="sm" c="dimmed">No GK Notes currently reference this administrative area.</Text>}
      </Modal>
    </Stack>
  );
}
