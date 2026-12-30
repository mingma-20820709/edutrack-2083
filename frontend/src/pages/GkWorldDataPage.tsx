import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Accordion, Alert, Badge, Button, Card, Group, Loader, Modal, Select, Stack, Table, Tabs,
  Text, TextInput, Title,
} from '@mantine/core';
import { IconGlobe, IconSearch } from '@tabler/icons-react';
import api from '../lib/api';

type Entity = { _id: string; entityType: string; names: { primary: string; english?: string; nepali?: string } };
type CountryProfile = {
  iso3166Alpha2?: string; iso3166Alpha3?: string; iso3166NumericCode?: string;
  callingCodes?: string[]; internetDomains?: string[]; timeZones?: string[];
  drivingSide?: string; weekStartsOn?: string; dateFormat?: string; postalCodeFormat?: string;
  emergencyNumbers?: { general?: string; police?: string; fire?: string; ambulance?: string };
};
type LanguageRelation = { languageEntityId: string; recognitionStatus: string; scopeLevel: string; administrativeAreaEntityId?: string; validFrom?: string; validUntil?: string };
type CurrencyRelation = { currencyEntityId: string; usageType: string; validFrom?: string; validUntil?: string };
type AreaProfile = { administrativeAreaEntityId: string; administrativeLevel: string; parentAreaEntityId?: string; administrativeCenterEntityId?: string; officialCode?: string; shortCode?: string };
type MembershipRelation = { organizationEntityId: string; membershipStatus: string; validFrom?: string; validUntil?: string };
type EntityRelationship = { _id: string; fromEntityId: string; toEntityId: string; relationshipType: string; validFrom?: string; validUntil?: string };
type GeographicProfile = { featureEntityId: string; featureType: string; measurements: Array<{ metric: string; value: number; unit: string; normalizedValue?: number; normalizedUnit?: string; measurementContext?: string }>; locationPoints?: Array<{ label: string; latitude: number; longitude: number }>; flowDirection?: string; elevationReference?: string };
type CommunityProfile = { communityEntityId: string; countryEntityIds: string[]; languageEntityIds: string[]; classificationClaims: Array<{ classificationSystem: string; classificationLabel: string; geographicScopeEntityId?: string; validFrom?: string; validUntil?: string }>; populationClaims: Array<{ population: number; referenceDate: string; populationBasis: string; geographicScopeEntityId: string }> };
type LinkedNote = { _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string };

async function fetchAllPages<T>(url: string, params: Record<string, string | number> = {}) {
  const first = await api.get<{ items: T[]; pages: number }>(url, { params: { ...params, page: 1, limit: 100 } });
  const later = await Promise.all(Array.from(
    { length: Math.max(0, first.data.pages - 1) },
    (_, index) => api.get<{ items: T[] }>(url, { params: { ...params, page: index + 2, limit: 100 } }),
  ));
  return [...(first.data.items || []), ...later.flatMap((response) => response.data.items || [])];
}

export function GkWorldDataPage() {
  const [countries, setCountries] = useState<Entity[]>([]);
  const [languages, setLanguages] = useState<Entity[]>([]);
  const [currencies, setCurrencies] = useState<Entity[]>([]);
  const [areas, setAreas] = useState<Entity[]>([]);
  const [organizations, setOrganizations] = useState<Entity[]>([]);
  const [symbolEntities, setSymbolEntities] = useState<Entity[]>([]);
  const [cities, setCities] = useState<Entity[]>([]);
  const [geographicEntities, setGeographicEntities] = useState<Entity[]>([]);
  const [selectedCountryId, setSelectedCountryId] = useState('');
  const [profile, setProfile] = useState<CountryProfile | null>(null);
  const [languageRelations, setLanguageRelations] = useState<LanguageRelation[]>([]);
  const [currencyRelations, setCurrencyRelations] = useState<CurrencyRelation[]>([]);
  const [areaProfiles, setAreaProfiles] = useState<AreaProfile[]>([]);
  const [membershipRelations, setMembershipRelations] = useState<MembershipRelation[]>([]);
  const [entityRelationships, setEntityRelationships] = useState<EntityRelationship[]>([]);
  const [geographicProfiles, setGeographicProfiles] = useState<GeographicProfile[]>([]);
  const [communityProfiles, setCommunityProfiles] = useState<CommunityProfile[]>([]);
  const [search, setSearch] = useState('');
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState('');
  const [linkedNotes, setLinkedNotes] = useState<LinkedNote[]>([]);
  const [notesOpened, setNotesOpened] = useState(false);
  const [notesLoading, setNotesLoading] = useState(false);

  const loadCountries = useCallback(async () => {
    setLoadingCountries(true);
    setError('');
    try {
      const geographicTypes = ['RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'OCEAN', 'SEA', 'WATERFALL', 'GLACIER', 'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE'];
      const [countryList, languageList, currencyList, areaList, organizationList, symbolList, cityList, geographicList] = await Promise.all([
        fetchAllPages<Entity>('/gk/entities', { entityType: 'COUNTRY' }),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'LANGUAGE' }),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'CURRENCY' }),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'ADMINISTRATIVE_AREA' }),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'ORGANIZATION' }),
        Promise.all(['NATIONAL_SYMBOL', 'SONG', 'SPECIES', 'SPORT', 'FOOD', 'HISTORICAL_EVENT', 'COMMUNITY'].map((entityType) => fetchAllPages<Entity>('/gk/entities', { entityType }))).then((lists) => lists.flat()),
        fetchAllPages<Entity>('/gk/entities', { entityType: 'CITY' }),
        Promise.all(geographicTypes.map((entityType) => fetchAllPages<Entity>('/gk/entities', { entityType }))).then((lists) => lists.flat()),
      ]);
      setCountries(countryList);
      setLanguages(languageList);
      setCurrencies(currencyList);
      setAreas(areaList);
      setOrganizations(organizationList);
      setSymbolEntities(symbolList);
      setCities(cityList);
      setGeographicEntities(geographicList);
      if (countryList.length) setSelectedCountryId((current) => current || countryList[0]._id);
    } catch {
      setError('Global GK reference data is currently unavailable.');
    } finally {
      setLoadingCountries(false);
    }
  }, []);

  useEffect(() => { void loadCountries(); }, [loadCountries]);

  const loadCountryDetails = useCallback(async () => {
    if (!selectedCountryId) {
      setProfile(null);
      setLanguageRelations([]);
      setCurrencyRelations([]);
      setAreaProfiles([]);
      setMembershipRelations([]);
      setEntityRelationships([]);
      setGeographicProfiles([]);
      setCommunityProfiles([]);
      return;
    }
    setLoadingDetails(true);
    try {
      const [profileResponse, languageResponse, currencyResponse, areaResponse, membershipResponse, relationshipResponse, geographicResponse, communityResponse] = await Promise.all([
        api.get<CountryProfile[]>('/gk/country-profiles', { params: { countryEntityId: selectedCountryId } }),
        api.get<LanguageRelation[]>('/gk/country-language-relations', { params: { countryEntityId: selectedCountryId } }),
        api.get<CurrencyRelation[]>('/gk/country-currency-relations', { params: { countryEntityId: selectedCountryId } }),
        api.get<AreaProfile[]>('/gk/administrative-area-profiles', { params: { countryEntityId: selectedCountryId } }),
        api.get<MembershipRelation[]>('/gk/organization-memberships', { params: { memberEntityId: selectedCountryId } }),
        fetchAllPages<EntityRelationship>('/gk/entity-relationships', { fromEntityId: selectedCountryId }),
        api.get<GeographicProfile[]>('/gk/geographic-profiles', { params: { countryEntityId: selectedCountryId } }),
        api.get<CommunityProfile[]>('/gk/community-profiles', { params: { countryEntityId: selectedCountryId } }),
      ]);
      setProfile(profileResponse.data[0] || null);
      setLanguageRelations(languageResponse.data || []);
      setCurrencyRelations(currencyResponse.data || []);
      setAreaProfiles(areaResponse.data || []);
      setMembershipRelations(membershipResponse.data || []);
      setEntityRelationships(relationshipResponse);
      setGeographicProfiles(geographicResponse.data || []);
      setCommunityProfiles(communityResponse.data || []);
    } catch {
      setError('Could not load published country details. Please refresh and try again.');
    } finally {
      setLoadingDetails(false);
    }
  }, [selectedCountryId]);

  useEffect(() => { void loadCountryDetails(); }, [loadCountryDetails]);

  const loadLinkedNotes = async () => {
    if (!selectedCountryId) return;
    setNotesOpened(true);
    setNotesLoading(true);
    setLinkedNotes([]);
    try {
      const response = await api.get<{ items: LinkedNote[] }>('/gk/notes', {
        params: { entityId: selectedCountryId, page: 1, limit: 100 },
      });
      setLinkedNotes(response.data.items || []);
    } catch {
      setError('Could not load notes linked to this country.');
    } finally {
      setNotesLoading(false);
    }
  };

  const entityName = (id?: string) => {
    if (!id) return '—';
    const entity = [...countries, ...languages, ...currencies, ...areas, ...organizations, ...symbolEntities, ...cities, ...geographicEntities].find((item) => item._id === id);
    return entity?.names.english || entity?.names.primary || id;
  };
  const selectedCountry = countries.find((item) => item._id === selectedCountryId);
  const countryOptions = useMemo(() => countries
    .filter((country) => {
      const name = country.names.english || country.names.primary;
      return !search.trim() || name.toLowerCase().includes(search.trim().toLowerCase());
    })
    .map((country) => ({ value: country._id, label: country.names.english || country.names.primary })), [countries, search]);

  return (
    <div className="page">
      <Group justify="space-between" align="flex-start" mb="lg">
        <div>
          <Text size="sm" c="dimmed">Quiz Management · Published global GK</Text>
          <Title order={2}>World & Country Reference</Title>
          <Text c="dimmed" mt={6}>Browse verified country identifiers, administrative areas, official languages and currency history.</Text>
        </div>
        <Badge leftSection={<IconGlobe size={13} />} color="teal" variant="light">Read only</Badge>
      </Group>

      {error && <Alert color="red" title="Reference data unavailable" mb="md">{error}</Alert>}
      <Card withBorder radius="lg" p="md" mb="md">
        <Stack gap="sm">
          <TextInput leftSection={<IconSearch size={16} />} label="Find a country" placeholder="Search by country name" value={search} onChange={(e) => setSearch(e.currentTarget.value)} />
          {loadingCountries ? <Group justify="center" py="md"><Loader size="sm" /></Group> : (
            <Select searchable data={countryOptions} value={selectedCountryId || null} onChange={(value) => setSelectedCountryId(value || '')} placeholder="Choose a country" />
          )}
        </Stack>
      </Card>

      <Modal opened={notesOpened} onClose={() => setNotesOpened(false)} title={selectedCountry ? "GK Notes related to " + (selectedCountry.names.english || selectedCountry.names.primary) : "Related GK Notes"} size="lg">
        <Stack>
          {notesLoading ? <Group justify="center" py="md"><Loader size="sm" /></Group> : linkedNotes.length ? linkedNotes.map((note) => (
            <Card key={note._id} withBorder radius="md" p="sm">
              <Text fw={600}>{note.title}</Text>
              {note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>}
              {note.summary && <Text size="sm" mt={6}>{note.summary}</Text>}
              {note.summaryNepali && <Text size="sm" c="dimmed">{note.summaryNepali}</Text>}
            </Card>
          )) : <Text size="sm" c="dimmed">No published GK Notes are currently linked to this country.</Text>}
        </Stack>
      </Modal>

      {selectedCountry && <Card withBorder radius="lg" p="md">
        <Group justify="space-between" mb="md">
          <div>
            <Title order={3}>{selectedCountry.names.english || selectedCountry.names.primary}</Title>
            {selectedCountry.names.nepali && <Text c="dimmed">{selectedCountry.names.nepali}</Text>}
          </div>
          <Badge variant="light">{selectedCountry.entityType}</Badge>
          <Button size="sm" variant="light" onClick={() => void loadLinkedNotes()}>Related GK Notes</Button>
        </Group>
        {loadingDetails ? <Group justify="center" py="xl"><Loader size="sm" /></Group> : (
          <Tabs defaultValue="overview">
            <Tabs.List mb="md">
              <Tabs.Tab value="overview">Country profile</Tabs.Tab>
              <Tabs.Tab value="areas">Administrative areas ({areaProfiles.length})</Tabs.Tab>
              <Tabs.Tab value="languages">Languages ({languageRelations.length})</Tabs.Tab>
              <Tabs.Tab value="currencies">Currencies ({currencyRelations.length})</Tabs.Tab>
              <Tabs.Tab value="organizations">Organizations ({membershipRelations.length})</Tabs.Tab>
              <Tabs.Tab value="symbols">National symbols ({entityRelationships.length})</Tabs.Tab>
              <Tabs.Tab value="geography">Geographic features ({geographicProfiles.length})</Tabs.Tab>
              <Tabs.Tab value="communities">Communities ({communityProfiles.length})</Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="overview">
              {profile ? <Accordion variant="separated" multiple defaultValue={['identity', 'communications']}>
                <Accordion.Item value="identity">
                  <Accordion.Control>Country identifiers</Accordion.Control>
                  <Accordion.Panel>
                    <Group grow>
                      <Stack gap={2}><Text size="xs" c="dimmed">ISO alpha-2</Text><Text fw={600}>{profile.iso3166Alpha2 || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">ISO alpha-3</Text><Text fw={600}>{profile.iso3166Alpha3 || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">ISO numeric</Text><Text fw={600}>{profile.iso3166NumericCode || '—'}</Text></Stack>
                    </Group>
                  </Accordion.Panel>
                </Accordion.Item>
                <Accordion.Item value="communications">
                  <Accordion.Control>Communications & time</Accordion.Control>
                  <Accordion.Panel>
                    <Group grow>
                      <Stack gap={2}><Text size="xs" c="dimmed">Calling codes</Text><Text fw={600}>{profile.callingCodes?.join(', ') || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">Internet domains</Text><Text fw={600}>{profile.internetDomains?.join(', ') || '—'}</Text></Stack>
                    </Group>
                    <Text size="xs" c="dimmed" mt="sm">Time zones</Text><Text fw={600}>{profile.timeZones?.join(', ') || '—'}</Text>
                  </Accordion.Panel>
                </Accordion.Item>
                <Accordion.Item value="daily-life">
                  <Accordion.Control>Daily conventions</Accordion.Control>
                  <Accordion.Panel>
                    <Group grow>
                      <Stack gap={2}><Text size="xs" c="dimmed">Driving side</Text><Text fw={600}>{profile.drivingSide || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">Week starts on</Text><Text fw={600}>{profile.weekStartsOn || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">Date format</Text><Text fw={600}>{profile.dateFormat || '—'}</Text></Stack>
                    </Group>
                    <Text size="xs" c="dimmed" mt="sm">Postal code format</Text><Text fw={600}>{profile.postalCodeFormat || '—'}</Text>
                  </Accordion.Panel>
                </Accordion.Item>
                <Accordion.Item value="emergency">
                  <Accordion.Control>Emergency numbers</Accordion.Control>
                  <Accordion.Panel>
                    <Group grow>
                      <Stack gap={2}><Text size="xs" c="dimmed">General</Text><Text fw={600}>{profile.emergencyNumbers?.general || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">Police</Text><Text fw={600}>{profile.emergencyNumbers?.police || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">Fire</Text><Text fw={600}>{profile.emergencyNumbers?.fire || '—'}</Text></Stack>
                      <Stack gap={2}><Text size="xs" c="dimmed">Ambulance</Text><Text fw={600}>{profile.emergencyNumbers?.ambulance || '—'}</Text></Stack>
                    </Group>
                  </Accordion.Panel>
                </Accordion.Item>
              </Accordion> : <Text c="dimmed" ta="center" py="xl">No published country profile is available yet.</Text>}
            </Tabs.Panel>

            <Tabs.Panel value="areas">
              <Table.ScrollContainer minWidth={700}><Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Administrative area</Table.Th><Table.Th>Level</Table.Th><Table.Th>Parent</Table.Th><Table.Th>Administrative center</Table.Th><Table.Th>Official code</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {areaProfiles.map((item) => <Table.Tr key={item.administrativeAreaEntityId}>
                    <Table.Td>{entityName(item.administrativeAreaEntityId)}</Table.Td><Table.Td>{item.administrativeLevel}</Table.Td>
                    <Table.Td>{entityName(item.parentAreaEntityId)}</Table.Td><Table.Td>{entityName(item.administrativeCenterEntityId)}</Table.Td><Table.Td>{item.officialCode || '—'}</Table.Td>
                  </Table.Tr>)}
                  {!areaProfiles.length && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed" ta="center" py="lg">No published administrative areas.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table></Table.ScrollContainer>
            </Tabs.Panel>

            <Tabs.Panel value="languages">
              <Table.ScrollContainer minWidth={700}><Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Language</Table.Th><Table.Th>Recognition</Table.Th><Table.Th>Scope</Table.Th><Table.Th>Administrative area</Table.Th><Table.Th>Validity</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {languageRelations.map((item, index) => <Table.Tr key={`${item.languageEntityId}-${index}`}>
                    <Table.Td>{entityName(item.languageEntityId)}</Table.Td><Table.Td>{item.recognitionStatus}</Table.Td><Table.Td>{item.scopeLevel}</Table.Td>
                    <Table.Td>{entityName(item.administrativeAreaEntityId)}</Table.Td><Table.Td>{[item.validFrom?.slice(0, 10), item.validUntil?.slice(0, 10)].filter(Boolean).join(' → ') || 'Current'}</Table.Td>
                  </Table.Tr>)}
                  {!languageRelations.length && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed" ta="center" py="lg">No published language relations.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table></Table.ScrollContainer>
            </Tabs.Panel>

            <Tabs.Panel value="currencies">
              <Table.ScrollContainer minWidth={600}><Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Currency</Table.Th><Table.Th>Usage</Table.Th><Table.Th>Validity</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {currencyRelations.map((item, index) => <Table.Tr key={`${item.currencyEntityId}-${index}`}>
                    <Table.Td>{entityName(item.currencyEntityId)}</Table.Td><Table.Td>{item.usageType}</Table.Td>
                    <Table.Td>{[item.validFrom?.slice(0, 10), item.validUntil?.slice(0, 10)].filter(Boolean).join(' → ') || 'Current'}</Table.Td>
                  </Table.Tr>)}
                  {!currencyRelations.length && <Table.Tr><Table.Td colSpan={3}><Text c="dimmed" ta="center" py="lg">No published currency relations.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table></Table.ScrollContainer>
            </Tabs.Panel>

            <Tabs.Panel value="organizations">
              <Table.ScrollContainer minWidth={600}><Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Organization</Table.Th><Table.Th>Membership</Table.Th><Table.Th>Validity</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {membershipRelations.map((item, index) => <Table.Tr key={`${item.organizationEntityId}-${index}`}>
                    <Table.Td>{entityName(item.organizationEntityId)}</Table.Td><Table.Td>{item.membershipStatus}</Table.Td>
                    <Table.Td>{[item.validFrom?.slice(0, 10), item.validUntil?.slice(0, 10)].filter(Boolean).join(' → ') || 'Current'}</Table.Td>
                  </Table.Tr>)}
                  {!membershipRelations.length && <Table.Tr><Table.Td colSpan={3}><Text c="dimmed" ta="center" py="lg">No published organization memberships.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table></Table.ScrollContainer>
            </Tabs.Panel>

            <Tabs.Panel value="symbols">
              <Table.ScrollContainer minWidth={650}><Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Relationship</Table.Th><Table.Th>Country attribute</Table.Th><Table.Th>Validity</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {entityRelationships.map((item) => <Table.Tr key={item._id}>
                    <Table.Td>{item.relationshipType.replaceAll('_', ' ')}</Table.Td><Table.Td>{entityName(item.toEntityId)}</Table.Td>
                    <Table.Td>{[item.validFrom?.slice(0, 10), item.validUntil?.slice(0, 10)].filter(Boolean).join(' → ') || 'Current'}</Table.Td>
                  </Table.Tr>)}
                  {!entityRelationships.length && <Table.Tr><Table.Td colSpan={3}><Text c="dimmed" ta="center" py="lg">No published national symbols or country relationships.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table></Table.ScrollContainer>
            </Tabs.Panel>

            <Tabs.Panel value="geography">
              <Table.ScrollContainer minWidth={850}><Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Feature</Table.Th><Table.Th>Type</Table.Th><Table.Th>Measurements</Table.Th><Table.Th>Location points</Table.Th><Table.Th>Additional details</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {geographicProfiles.map((item) => <Table.Tr key={item.featureEntityId}>
                    <Table.Td>{entityName(item.featureEntityId)}</Table.Td>
                    <Table.Td>{item.featureType.replaceAll('_', ' ')}</Table.Td>
                    <Table.Td>{item.measurements?.map((measurement) => `${measurement.metric}: ${measurement.value} ${measurement.unit}`).join('; ') || '—'}</Table.Td>
                    <Table.Td>{item.locationPoints?.map((point) => `${point.label} (${point.latitude}, ${point.longitude})`).join('; ') || '—'}</Table.Td>
                    <Table.Td>{[item.flowDirection, item.elevationReference].filter(Boolean).join(' · ') || '—'}</Table.Td>
                  </Table.Tr>)}
                  {!geographicProfiles.length && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed" ta="center" py="lg">No published geographic feature profiles.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table></Table.ScrollContainer>
            </Tabs.Panel>

            <Tabs.Panel value="communities">
              <Table.ScrollContainer minWidth={900}><Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Community</Table.Th><Table.Th>Languages</Table.Th><Table.Th>Source-attributed classifications</Table.Th><Table.Th>Population claims</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {communityProfiles.map((item) => <Table.Tr key={item.communityEntityId}>
                    <Table.Td>{entityName(item.communityEntityId)}</Table.Td>
                    <Table.Td>{item.languageEntityIds.map((id) => entityName(id)).join(', ') || '—'}</Table.Td>
                    <Table.Td>{item.classificationClaims.map((claim) => `${claim.classificationLabel} (${claim.classificationSystem})`).join('; ') || '—'}</Table.Td>
                    <Table.Td>{item.populationClaims.map((claim) => `${claim.population.toLocaleString()} · ${claim.populationBasis} · ${claim.referenceDate.slice(0, 10)}`).join('; ') || '—'}</Table.Td>
                  </Table.Tr>)}
                  {!communityProfiles.length && <Table.Tr><Table.Td colSpan={4}><Text c="dimmed" ta="center" py="lg">No published community profiles.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table></Table.ScrollContainer>
              <Text size="xs" c="dimmed" mt="sm">Classification labels are shown with their cited classification systems; they are not universal or exclusive classifications. Population figures must be interpreted using their stated basis, geographic scope and reference date.</Text>
            </Tabs.Panel>
          </Tabs>
        )}
      </Card>}
      {!selectedCountry && !loadingCountries && <Text c="dimmed" ta="center" py="xl">No published countries are available.</Text>}
    </div>
  );
}
