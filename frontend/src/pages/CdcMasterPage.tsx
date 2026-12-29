import { useEffect, useState } from 'react';
import { Badge, Button, Card, Grid, Group, Loader, Pagination, Select, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { CdcDraftCreateModal } from '../components/CdcDraftCreateModal';

type Overview = { collections: { collection: string; count: number }[]; totalRecords: number; versions: Record<string, unknown>[] };
type RecordResponse = { items: Record<string, unknown>[]; count: number; total: number; page: number; pages: number };
type CatalogueResponse = { records: Record<string, unknown>[]; count: number; total: number; page: number; pages: number };
type OptionRecord = { code: string; title?: string; titleNe?: string };
const collections = [
  'cdc_curriculum_frameworks','cdc_curriculum_versions','cdc_education_levels','cdc_grades',
  'cdc_programmes','cdc_subjects','cdc_curriculum_subjects','cdc_workload_rules',
  'cdc_subject_workloads','cdc_textbooks','cdc_textbook_editions','cdc_content_nodes',
  'cdc_learning_outcomes','cdc_sources',
];
const titleOf = (row: Record<string, unknown>) => String(row.title ?? row.name ?? row.code ?? '—');

export function CdcMasterPage() {
  const [overview,setOverview]=useState<Overview|null>(null);
  const [catalogue,setCatalogue]=useState<Record<string, unknown>[]>([]);
  const [collection,setCollection]=useState('cdc_curriculum_frameworks');
  const [search,setSearch]=useState('');
  const [gradeCode,setGradeCode]=useState<string|null>(null);
  const [subjectCode,setSubjectCode]=useState<string|null>(null);
  const [curriculumScope,setCurriculumScope]=useState<string|null>(null);
  const [curriculumTrack,setCurriculumTrack]=useState<string|null>(null);
  const [approvalStatus,setApprovalStatus]=useState<string|null>(null);
  const [jurisdictionCode,setJurisdictionCode]=useState('');
  const [languageCode,setLanguageCode]=useState('');
  const [grades,setGrades]=useState<OptionRecord[]>([]);
  const [subjects,setSubjects]=useState<OptionRecord[]>([]);
  const [page,setPage]=useState(1);
  const [result,setResult]=useState<RecordResponse>({items:[],count:0,total:0,page:1,pages:0});
  const [loading,setLoading]=useState(true);
  const [recordsLoading,setRecordsLoading]=useState(false);
  const [createOpen,setCreateOpen]=useState(false);

  useEffect(()=>{ api.get<Overview>('/cdc-curriculum/overview').then(r=>setOverview(r.data)).catch(e=>notifications.show({title:'CDC overview unavailable',message:e?.response?.data?.message||e.message,color:'red'})).finally(()=>setLoading(false));
    api.get<CatalogueResponse>('/cdc-curriculum/catalogue',{params:{limit:500}}).then(r=>setCatalogue(r.data.records)).catch(e=>notifications.show({title:'CDC catalogue unavailable',message:e?.response?.data?.message||e.message,color:'red'}));
    Promise.all([api.get<{items:OptionRecord[]}>('/cdc-curriculum/records/cdc_grades',{params:{limit:500}}),api.get<{items:OptionRecord[]}>('/cdc-curriculum/records/cdc_subjects',{params:{limit:500}})]).then(([g,s])=>{setGrades(g.data.items);setSubjects(s.data.items)}).catch(e=>notifications.show({title:'Could not load CDC filters',message:e?.response?.data?.message||e.message,color:'red'}));
  },[]);
  useEffect(()=>{ let active=true; setRecordsLoading(true); api.get<RecordResponse>(`/cdc-curriculum/records/${collection}`,{params:{search:search||undefined,gradeCode:gradeCode||undefined,subjectCode:subjectCode||undefined,curriculumScope:curriculumScope||undefined,curriculumTrack:curriculumTrack||undefined,approvalStatus:approvalStatus||undefined,jurisdictionCode:jurisdictionCode||undefined,languageCode:languageCode||undefined,page,limit:100}}).then(r=>{if(active)setResult(r.data)}).catch(e=>{if(active)notifications.show({title:'Could not load CDC records',message:e?.response?.data?.message||e.message,color:'red'})}).finally(()=>{if(active)setRecordsLoading(false)}); return ()=>{active=false}; },[collection,search,gradeCode,subjectCode,curriculumScope,curriculumTrack,approvalStatus,jurisdictionCode,languageCode,page]);

  return <Stack className="page" gap="lg">
    <Group justify="space-between" align="end"><div><Text c="dimmed" size="sm">Academic Management / National Master Data</Text><Title order={2}>CDC Curriculum Master</Title><Text c="dimmed" size="sm">Protected national reference data, curriculum versions, workload and textbook structures.</Text></div><Group><Badge color="blue" variant="light">Draft management</Badge>{(collection==='cdc_content_nodes'||collection==='cdc_learning_outcomes')&&<Button onClick={()=>setCreateOpen(true)}>Create draft</Button>}</Group></Group>
    {loading?<Loader size="sm"/>:<Grid>{(overview?.collections||[]).map(item=><Grid.Col key={item.collection} span={{base:6,sm:3,lg:2}}><Card withBorder padding="sm"><Text size="xs" c="dimmed">{item.collection.replace('cdc_','').replaceAll('_',' ')}</Text><Title order={3}>{item.count.toLocaleString()}</Title></Card></Grid.Col>)}</Grid>}
    <Card withBorder>
      <Group justify="space-between" mb="sm">
        <div><Text fw={700}>Shared national catalogue</Text><Text size="xs" c="dimmed">Reusable frameworks, curriculum versions, education levels, grades, programmes and subjects.</Text></div>
        <Badge variant="light">{catalogue.length} canonical entities</Badge>
      </Group>
      <Table.ScrollContainer minWidth={650}>
        <Table striped highlightOnHover>
          <Table.Thead><Table.Tr><Table.Th>Entity type</Table.Th><Table.Th>Code</Table.Th><Table.Th>Title</Table.Th><Table.Th>Parent</Table.Th><Table.Th>Source datasets</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>
            {catalogue.length===0
              ? <Table.Tr><Table.Td colSpan={5}><Text c="dimmed" ta="center" py="md">No normalized catalogue records yet. Apply a verified CDC dataset to populate this shared catalogue.</Text></Table.Td></Table.Tr>
              : catalogue.map((row,i)=><Table.Tr key={String(row.identityKey??i)}><Table.Td><Text size="sm">{String(row.entityType??'—').replace('cdc_','').replaceAll('_',' ')}</Text></Table.Td><Table.Td><Text size="sm" fw={600}>{String(row.code??'—')}</Text></Table.Td><Table.Td><Text size="sm">{titleOf(row)}</Text>{row.titleNe?<Text size="xs" c="dimmed">{String(row.titleNe)}</Text>:null}</Table.Td><Table.Td>{String(row.parentCode??'—')}</Table.Td><Table.Td>{Array.isArray(row.sourceDatasets)?row.sourceDatasets.length:0}</Table.Td></Table.Tr>)
            }
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Card>
    <Card withBorder><Group justify="space-between"><div><Text fw={700}>Master data inventory</Text><Text size="xs" c="dimmed">Total records: {(overview?.totalRecords||0).toLocaleString()}</Text></div><Badge variant="light">{result.total.toLocaleString()} matching records</Badge></Group></Card>
    <Grid><Grid.Col span={{base:12,sm:6,lg:3}}><Select label="CDC collection" searchable value={collection} onChange={v=>{setCollection(v||collections[0]);setPage(1)}} data={collections.map(v=>({value:v,label:v.replace('cdc_','').replaceAll('_',' ')}))}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><Select label="Grade" clearable searchable value={gradeCode} onChange={v=>{setGradeCode(v);setPage(1)}} data={grades.map(v=>({value:v.code,label:v.title||v.titleNe||v.code}))}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><Select label="Subject" clearable searchable value={subjectCode} onChange={v=>{setSubjectCode(v);setPage(1)}} data={subjects.map(v=>({value:v.code,label:v.title||v.titleNe||v.code}))}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><Select label="Curriculum scope" clearable value={curriculumScope} onChange={v=>{setCurriculumScope(v);setPage(1)}} data={['national','provincial','local','institutional','programme'].map(v=>({value:v,label:v.replaceAll('_',' ')}))}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><Select label="Curriculum track" clearable searchable value={curriculumTrack} onChange={v=>{setCurriculumTrack(v);setPage(1)}} data={['general','technical_vocational','local','mother_tongue','sanskrit','gurukul','madarsa','gonpa','mundhum','special_education','eced','other'].map(v=>({value:v,label:v.replaceAll('_',' ')}))}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><Select label="Approval status" clearable value={approvalStatus} onChange={v=>{setApprovalStatus(v);setPage(1)}} data={['approved','draft','test','pilot','superseded','historical','unknown'].map(v=>({value:v,label:v.replaceAll('_',' ')}))}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><TextInput label="Jurisdiction code" placeholder="e.g. municipality code" value={jurisdictionCode} onChange={e=>{setJurisdictionCode(e.currentTarget.value);setPage(1)}}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><TextInput label="Language code" placeholder="e.g. ne, en, mai" value={languageCode} onChange={e=>{setLanguageCode(e.currentTarget.value);setPage(1)}}/></Grid.Col><Grid.Col span={{base:12,sm:6,lg:3}}><TextInput label="Search records" placeholder="Search code or title" value={search} onChange={e=>{setSearch(e.currentTarget.value);setPage(1)}}/></Grid.Col></Grid>
    <Card withBorder padding={0}><Table.ScrollContainer minWidth={1050}><Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Code</Table.Th><Table.Th>Title</Table.Th><Table.Th>Grade</Table.Th><Table.Th>Subject</Table.Th><Table.Th>Track / scope</Table.Th><Table.Th>Jurisdiction / language</Table.Th><Table.Th>Approval</Table.Th><Table.Th>Data verification</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{recordsLoading?<Table.Tr><Table.Td colSpan={8}><Loader size="sm"/></Table.Td></Table.Tr>:result.items.length===0?<Table.Tr><Table.Td colSpan={8}><Text c="dimmed" ta="center" py="lg">No records in this collection yet.</Text></Table.Td></Table.Tr>:result.items.map((row,i)=><Table.Tr key={String(row._id??row.code??i)}><Table.Td><Text size="sm" fw={600}>{String(row.code??'—')}</Text></Table.Td><Table.Td><Text size="sm">{titleOf(row)}</Text>{row.titleNe?<Text size="xs" c="dimmed">{String(row.titleNe)}</Text>:null}</Table.Td><Table.Td>{String(row.gradeCode??'—')}</Table.Td><Table.Td>{String(row.subjectCode??'—')}</Table.Td><Table.Td><Stack gap={2}><Text size="xs">{String(row.curriculumTrack??'—').replaceAll('_',' ')}</Text><Text size="xs" c="dimmed">{String(row.curriculumScope??'—')}</Text></Stack></Table.Td><Table.Td><Stack gap={2}><Text size="xs">{String(row.jurisdictionName??row.jurisdictionCode??'—')}</Text><Text size="xs" c="dimmed">{String(row.languageCode??'—')}</Text></Stack></Table.Td><Table.Td><Badge color={row.approvalStatus==='approved'?'green':row.approvalStatus==='test'||row.approvalStatus==='draft'?'yellow':'gray'}>{String(row.approvalStatus??'not set')}</Badge></Table.Td><Table.Td><Badge color={row.verificationStatus==='verified'?'green':row.verificationStatus==='needs_review'?'yellow':'gray'}>{String(row.verificationStatus??'not set')}</Badge></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Card>
    {result.pages>1&&<Group justify="center"><Pagination value={page} onChange={setPage} total={result.pages}/></Group>}
    {(collection==='cdc_content_nodes'||collection==='cdc_learning_outcomes')&&<CdcDraftCreateModal opened={createOpen} collection={collection} onClose={()=>setCreateOpen(false)} onCreated={()=>{setPage(1);api.get<RecordResponse>(`/cdc-curriculum/records/${collection}`,{params:{page:1,limit:100}}).then(r=>setResult(r.data));}}/>}
  </Stack>;
}
