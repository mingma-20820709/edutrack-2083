import { useEffect, useMemo, useState } from 'react';
import { Accordion, Badge, Card, Group, Select, Stack, Text, Title, Alert } from '@mantine/core';
import { IconBook2, IconInfoCircle } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

type Row = { _id: string; code: string; curriculumVersion: string; classLevel: string; subjectCode: string; schoolSubjectCode?: string; title: string; titleNe?: string; order: number; source?: string; verificationStatus?: string; sourceType?: string; unitCode?: string; lessonCode?: string };
type Data = { units: Row[]; lessons: Row[]; topics: Row[] };
const labels: Record<string,string> = { NEP:'Nepali', ENG:'English', MATH:'Mathematics', SCI:'Science and Technology', SOC:'Social Studies', COMP:'Computer Science', OMATH:'Optional Mathematics', HPE:'Health and Physical Education' };
export function CurriculumBrowserPage() {
 const [classLevel,setClassLevel]=useState('10'); const [subjectCode,setSubjectCode]=useState<string|null>(null);
 const [data,setData]=useState<Data>({units:[],lessons:[],topics:[]}); const [loading,setLoading]=useState(false);
 useEffect(()=>{ let active=true; setLoading(true); api.get<Data>('/curriculum/reference',{params:{classLevel,subjectCode:subjectCode||undefined}}).then(r=>{if(active)setData(r.data)}).catch(e=>notifications.show({title:'Could not load curriculum',message:e?.response?.data?.message||e.message,color:'red'})).finally(()=>{if(active)setLoading(false)}); return ()=>{active=false}; },[classLevel,subjectCode]);
 const subjects=useMemo(()=>Array.from(new Set(data.units.map(x=>x.subjectCode))),[data.units]);
 const lessonsFor=(code:string)=>data.lessons.filter(x=>x.unitCode===code);
 const topicsFor=(code:string)=>data.topics.filter(x=>x.lessonCode===code);
 return <Stack className="page" gap="lg">
  <Group justify="space-between" align="end"><div><Text c="dimmed" size="sm">Academic Management</Text><Title order={2}>Curriculum Library</Title><Text c="dimmed" size="sm">National curriculum reference: class → subject → unit → lesson → topic.</Text></div><Badge variant="light" color="blue">Reference data</Badge></Group>
  <Group grow><Select label="Class / Grade" value={classLevel} onChange={v=>setClassLevel(v||'10')} data={['4','5','6','7','8','9','10'].map(v=>({value:v,label:'Grade '+v}))}/><Select label="Subject" clearable searchable value={subjectCode} onChange={setSubjectCode} data={Object.entries(labels).map(([value,label])=>({value,label}))}/></Group>
  <Alert icon={<IconInfoCircle size={18}/>} color="blue" variant="light">CDC source and verification labels are retained with each curriculum record. Some topic headings are curated learning mappings, not verbatim textbook headings. School-specific additions should be maintained separately from this national reference.</Alert>
  {loading?<Text c="dimmed">Loading curriculum…</Text>:data.units.length===0?<Card withBorder><Text fw={600}>No curriculum records found</Text><Text size="sm" c="dimmed">Run the curriculum seed for this grade, then refresh.</Text></Card>:<Stack gap="sm">
   <Group><Badge>{data.units.length} units</Badge><Badge>{data.lessons.length} lessons</Badge><Badge>{data.topics.length} topics</Badge></Group>
   {data.units.map(unit=><Card key={unit.code} withBorder radius="md"><Group justify="space-between" mb="xs"><div><Text fw={700}>{unit.order}. {unit.title}</Text>{unit.titleNe&&unit.titleNe!==unit.title&&<Text size="sm" c="dimmed">{unit.titleNe}</Text>}</div><Badge variant="light">{labels[unit.subjectCode]||unit.subjectCode}</Badge></Group>
    <Accordion variant="separated">{lessonsFor(unit.code).map(lesson=><Accordion.Item key={lesson.code} value={lesson.code}><Accordion.Control><Stack gap={1}><Text fw={600}>{lesson.title}</Text>{lesson.titleNe&&lesson.titleNe!==lesson.title&&<Text size="xs" c="dimmed">{lesson.titleNe}</Text>}</Stack></Accordion.Control><Accordion.Panel><Stack gap={6}>{topicsFor(lesson.code).map(topic=><Group key={topic.code} justify="space-between" wrap="nowrap"><Text size="sm">{topic.title}</Text><Text size="xs" c="dimmed">{topic.titleNe&&topic.titleNe!==topic.title?topic.titleNe:''}</Text></Group>)}{topicsFor(lesson.code).length===0&&<Text size="sm" c="dimmed">No topics recorded.</Text>}</Stack></Accordion.Panel></Accordion.Item>)}</Accordion>
    <Text size="xs" c="dimmed">Source: {unit.source||'Not specified'} · {unit.verificationStatus||'Verification status not specified'}</Text>
   </Card>)}
  </Stack>}
 </Stack>;
}
