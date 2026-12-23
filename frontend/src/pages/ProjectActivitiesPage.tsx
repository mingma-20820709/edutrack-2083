import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Group, NumberInput, Select, SimpleGrid, Stack, Text, TextInput, Textarea, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconBook, IconPlus, IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';
import type { PaginatedResponse, SchoolClass } from '../types';

interface YearOption { _id: string; name: string; isCurrent?: boolean }
interface SubjectOption { _id: string; name: string; code: string }
interface PeriodOption { _id: string; periodNumber: number; startTime: string; endTime: string; sessionType: string }
interface ProjectSubmissionRow { _id:string; description:string; resourceUrl?:string; submittedAt:string; status:'submitted'|'reviewed'|'returned'; isLate:boolean; teacherFeedback?:string; score?:number; studentId:{firstName:string;middleName?:string;lastName:string;admissionNumber:string;rollNumber?:number}|string }
interface ProjectRow {
  _id: string; activityType?: 'practical'|'project'; title: string; instructions: string; status: 'draft'|'published'|'closed'|'archived';
  classId: { className: string; section: string } | string;
  subjectId: { name: string; code?: string } | string;
  periodId?: { periodNumber: number; startTime: string; endTime: string } | string;
  dueAt: string; assignedAt: string; resources: Array<{label:string;url:string}>;
  submission?: { description:string; resourceUrl?:string; submittedAt:string; status:'submitted'|'reviewed'|'returned'; isLate:boolean; teacherFeedback?:string; score?:number } | null;
}
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date());
const weekday = (date: string) => new Date(date + 'T00:00:00.000Z').toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}).toLowerCase();

export function ProjectActivitiesPage() {
  const { user } = useAuth();
  const isLearner = user?.role === 'student' || user?.role === 'parent';
  const [classes,setClasses]=useState<SchoolClass[]>([]);
  const [years,setYears]=useState<YearOption[]>([]);
  const [subjects,setSubjects]=useState<SubjectOption[]>([]);
  const [periods,setPeriods]=useState<PeriodOption[]>([]);
  const [rows,setRows]=useState<ProjectRow[]>([]);
  const [activityType,setActivityType]=useState<'practical'|'project'>('project');
  const [classId,setClassId]=useState<string|null>(null);
  const [yearId,setYearId]=useState<string|null>(null);
  const [subjectId,setSubjectId]=useState<string|null>(null);
  const [sessionType,setSessionType]=useState('regular');
  const [periodId,setPeriodId]=useState<string|null>(null);
  const [dueAt,setDueAt]=useState('');
  const [title,setTitle]=useState('');
  const [instructions,setInstructions]=useState('');
  const [resourceLabel,setResourceLabel]=useState('');
  const [resourceUrl,setResourceUrl]=useState('');
  const [saving,setSaving]=useState(false);
  const [loading,setLoading]=useState(true);
  const [publishing,setPublishing]=useState<string|null>(null);
  const [submitting,setSubmitting]=useState<string|null>(null);
  const [submissionText,setSubmissionText]=useState<Record<string,string>>({});
  const [submissionLinks,setSubmissionLinks]=useState<Record<string,string>>({});
  const [selectedProject,setSelectedProject]=useState<string|null>(null);
  const [projectSubmissions,setProjectSubmissions]=useState<ProjectSubmissionRow[]>([]);
  const [reviewFeedback,setReviewFeedback]=useState<Record<string,string>>({});
  const [reviewScores,setReviewScores]=useState<Record<string,number|null>>({});

  const load=useCallback(async()=>{
    setLoading(true);
    try {
      if(isLearner){const {data}=await api.get<ProjectRow[]>('/project-activities/mine');setRows(data);}
      else {const {data}=await api.get<PaginatedResponse<ProjectRow>>('/project-activities',{params:{page:1,limit:100,activityType}});setRows(data.data);}
    } catch {notifications.show({title:'Projects unavailable',message:'Could not load project activities.',color:'red'});}
    finally{setLoading(false);}
  },[isLearner,activityType]);
  useEffect(()=>{void load();},[load]);
  useEffect(()=>{
    if(isLearner)return;
    Promise.all([
      api.get<PaginatedResponse<SchoolClass>>('/classes',{params:{page:1,limit:100,isActive:true}}),
      api.get<PaginatedResponse<YearOption>>('/academic-years',{params:{page:1,limit:100}})
    ]).then(([c,y])=>{setClasses(c.data.data);setYears(y.data.data);})
      .catch(()=>notifications.show({title:'Setup data unavailable',message:'Could not load classes and academic years.',color:'red'}));
  },[isLearner]);
  useEffect(()=>{
    const selected=classes.find(item=>item._id===classId);
    const year=years.find(item=>item.name===selected?.academicYear);
    setYearId(year?._id??null);setSubjectId(null);setPeriods([]);setPeriodId(null);
    if(!classId){setSubjects([]);return;}
    api.get<SubjectOption[]>('/academic-management/subjects',{params:{classId}})
      .then(({data})=>setSubjects(data.filter(item=>item?._id)))
      .catch(()=>setSubjects([]));
  },[classId,classes,years]);
  useEffect(()=>{
    if(!yearId){setPeriods([]);return;}
    api.get<PeriodOption[]>('/academic-management/periods',{params:{academicYearId:yearId,sessionType}})
      .then(({data})=>setPeriods(data.filter(item=>item?._id)))
      .catch(()=>setPeriods([]));
  },[yearId,sessionType]);

  const save=async(publish:boolean)=>{
    if(!title.trim()||!instructions.trim()||!classId||!yearId||!subjectId||!periodId||!dueAt){
      notifications.show({title:'Complete project details',message:'Title, instructions, class, subject, period and due date are required.',color:'red'});return;
    }
    const payload={
      activityType,title:title.trim(),instructions:instructions.trim(),classId,academicYearId:yearId,subjectId,periodId,sessionType,
      dayOfWeek:weekday(today()),assignedAt:new Date().toISOString(),dueAt:new Date(dueAt+'T23:59:00+05:45').toISOString(),
      resources:resourceUrl.trim()?[{label:resourceLabel.trim()||'Project resource',url:resourceUrl.trim()}]:[]
    };
    setSaving(true);
    try{
      const {data}=await api.post<ProjectRow>('/project-activities',payload);
      if(publish)await api.patch('/project-activities/'+data._id+'/publish');
      notifications.show({title:publish?'Project published':'Project draft saved',message:publish?'Students and linked parents have been notified.':'You can publish this project when ready.',color:'green'});
      setTitle('');setInstructions('');setResourceLabel('');setResourceUrl('');setDueAt('');
      await load();
    }catch(error:unknown){
      const e=error as {response?:{data?:{message?:string|string[]}}};const m=e.response?.data?.message;
      notifications.show({title:'Could not save project',message:Array.isArray(m)?m.join(', '):m||'Check the selected class, subject and period.',color:'red'});
    }finally{setSaving(false);}
  };
  const loadSubmissions=async(row:ProjectRow)=>{
    if(selectedProject===row._id){setSelectedProject(null);setProjectSubmissions([]);return;}
    try{const {data}=await api.get<ProjectSubmissionRow[]>('/project-activities/'+row._id+'/submissions');setProjectSubmissions(data);setSelectedProject(row._id);}
    catch{notifications.show({title:'Submissions unavailable',message:'Could not load project submissions.',color:'red'});}
  };
  const reviewSubmission=async(projectId:string,submissionId:string,status:'reviewed'|'returned')=>{
    try{
      await api.patch('/project-activities/'+projectId+'/submissions/'+submissionId+'/review',{
        status,teacherFeedback:reviewFeedback[submissionId]||undefined,score:reviewScores[submissionId]??undefined
      });
      notifications.show({title:status==='reviewed'?'Project reviewed':'Revision requested',message:'The student project record has been updated.',color:'green'});
      const {data}=await api.get<ProjectSubmissionRow[]>('/project-activities/'+projectId+'/submissions');setProjectSubmissions(data);
    }catch(error:unknown){
      const e=error as {response?:{data?:{message?:string|string[]}}};const m=e.response?.data?.message;
      notifications.show({title:'Could not update review',message:Array.isArray(m)?m.join(', '):m||'Please try again.',color:'red'});
    }
  };
  const submitProject=async(row:ProjectRow)=>{
    const description=(submissionText[row._id]??row.submission?.description??'').trim();
    const resourceUrl=(submissionLinks[row._id]??row.submission?.resourceUrl??'').trim();
    if(!description){notifications.show({title:'Submission description required',message:'Describe the work you completed before submitting.',color:'red'});return;}
    setSubmitting(row._id);
    try{
      await api.post('/project-activities/'+row._id+'/submit',{description,resourceUrl:resourceUrl||undefined});
      notifications.show({title:'Project submitted',message:'Your project work has been submitted to your teacher.',color:'green'});
      await load();
    }catch(error:unknown){
      const e=error as {response?:{data?:{message?:string|string[]}}};const m=e.response?.data?.message;
      notifications.show({title:'Could not submit project',message:Array.isArray(m)?m.join(', '):m||'Please try again.',color:'red'});
    }finally{setSubmitting(null);}
  };
  const publish=async(row:ProjectRow)=>{
    setPublishing(row._id);
    try{await api.patch('/project-activities/'+row._id+'/publish');notifications.show({title:'Project published',message:'Students and linked parents have been notified.',color:'green'});await load();}
    catch{notifications.show({title:'Could not publish project',message:'Only a draft you are authorized to manage can be published.',color:'red'});}
    finally{setPublishing(null);}
  };
  const classOptions=classes.map(item=>({value:item._id,label:item.className+' · '+item.section+' · '+item.academicYear}));
  return <div className="page">
    <div className="page-heading">
      <div><Text c="dimmed" size="sm">Teaching & learning</Text><Title order={2}>{isLearner?'My practical & project activities':'Practical & Project activities'}</Title></div>
      <Button leftSection={<IconRefresh size={16}/>} variant="light" onClick={()=>void load()}>Refresh</Button>
    </div>
    {!isLearner&&<Card withBorder radius="lg" mb="lg">
      <Group justify="space-between" mb="md"><div><Title order={3}>Create {activityType} activity</Title><Text size="sm" c="dimmed">Practical work and projects are linked to the selected class timetable period and shared with enrolled students and their parents when published.</Text></div><IconBook size={24}/></Group>
      <Stack gap="md">
        <Select label="Activity type" value={activityType} onChange={(value)=>{if(value==='practical'||value==='project')setActivityType(value);}} data={[{value:'practical',label:'Practical'},{value:'project',label:'Project'}]}/>
        <TextInput label={activityType==='practical'?'Practical title':'Project title'} placeholder="e.g. Local environment observation project" value={title} onChange={e=>setTitle(e.currentTarget.value)}/>
        <Textarea label="Project instructions" description="Explain the learning goal, expected work and submission requirements." minRows={4} value={instructions} onChange={e=>setInstructions(e.currentTarget.value)}/>
        <SimpleGrid cols={{base:1,md:3}}>
          <Select label="Class & section" searchable data={classOptions} value={classId} onChange={setClassId} placeholder="Choose class"/>
          <Select label="Subject" searchable data={subjects.map(s=>({value:s._id,label:s.name+' ('+s.code+')'}))} value={subjectId} onChange={setSubjectId} disabled={!classId} placeholder="Choose subject"/>
          <Select label="Academic year" data={years.map(y=>({value:y._id,label:y.name}))} value={yearId} onChange={setYearId} disabled/>
        </SimpleGrid>
        <SimpleGrid cols={{base:1,md:3}}>
          <Select label="Teaching session" value={sessionType} onChange={v=>v&&setSessionType(v)} data={[{value:'morning_coaching',label:'Morning coaching'},{value:'regular',label:'Regular school'},{value:'evening_coaching',label:'Evening coaching'}]}/>
          <Select label="Period" value={periodId} onChange={setPeriodId} data={periods.map(p=>({value:p._id,label:'Period '+p.periodNumber+' · '+p.startTime+'–'+p.endTime}))} disabled={!periods.length} placeholder="Choose period"/>
          <TextInput type="date" label="Project due date" min={today()} value={dueAt} onChange={e=>setDueAt(e.currentTarget.value)}/>
        </SimpleGrid>
        <SimpleGrid cols={{base:1,md:2}}>
          <TextInput label="Resource label (optional)" value={resourceLabel} onChange={e=>setResourceLabel(e.currentTarget.value)} placeholder="Reference material"/>
          <TextInput label="Resource URL (optional)" value={resourceUrl} onChange={e=>setResourceUrl(e.currentTarget.value)} placeholder="https://..."/>
        </SimpleGrid>
        <Text size="xs" c="dimmed">The project is assigned to all active students enrolled in this class. Only the teacher scheduled for the selected period can create it.</Text>
        <Group justify="flex-end"><Button variant="default" loading={saving} onClick={()=>void save(false)}>Save draft</Button><Button leftSection={<IconPlus size={16}/>} loading={saving} onClick={()=>void save(true)}>Create & publish</Button></Group>
      </Stack>
    </Card>}
    <Card withBorder radius="lg">
      <Group justify="space-between" mb="md"><div><Title order={3}>{isLearner?'Assigned activities':'Recent '+activityType+' activities'}</Title>{!isLearner&&<Select mt="xs" w={220} label="Show activity type" value={activityType} onChange={(value)=>{if(value==='practical'||value==='project')setActivityType(value);}} data={[{value:'practical',label:'Practical'},{value:'project',label:'Project'}]}/>}</div><Badge variant="light">{rows.length} activities</Badge></Group>
      {rows.length?<Stack gap="sm">{rows.map(row=>{
        const cls=typeof row.classId==='string'?row.classId:row.classId.className+' · '+row.classId.section;
        const subject=typeof row.subjectId==='string'?row.subjectId:row.subjectId.name;
        const period=row.periodId&&typeof row.periodId!=='string'?row.periodId:null;
        return <Card key={row._id} withBorder radius="md" padding="md">
          <Group justify="space-between" align="flex-start"><div><Text fw={700}>{row.title}</Text><Text size="xs" c="dimmed">{cls} · {subject}{period?' · Period '+period.periodNumber+' ('+period.startTime+'–'+period.endTime+')':''}</Text></div><Badge color={row.status==='published'?'green':row.status==='draft'?'yellow':'gray'}>{row.status}</Badge><Badge variant="light">{row.activityType??'project'}</Badge></Group>
          <Text size="sm" mt="sm" style={{whiteSpace:'pre-wrap'}}>{row.instructions}</Text>
          <Text size="xs" c="dimmed" mt="sm">Due: {new Date(row.dueAt).toLocaleDateString()}</Text>
          {!!row.resources?.length&&<Stack gap={4} mt="xs">{row.resources.map((resource,i)=><Text key={i} component="a" href={resource.url} target="_blank" rel="noreferrer" size="sm">{resource.label}</Text>)}</Stack>}
          {isLearner&&row.submission&&<Card withBorder radius="sm" mt="sm" padding="sm">
            <Group justify="space-between"><Text size="sm" fw={600}>Your submission</Text><Badge color={row.submission.status==='reviewed'?'green':row.submission.status==='returned'?'orange':'blue'}>{row.submission.status}{row.submission.isLate?' · late':''}</Badge></Group>
            <Text size="sm" mt="xs">{row.submission.description}</Text>
            {row.submission.resourceUrl&&<Text component="a" href={row.submission.resourceUrl} target="_blank" rel="noreferrer" size="sm">Open submitted work</Text>}
            {row.submission.teacherFeedback&&<Text size="sm" mt="xs" c="dimmed">Teacher feedback: {row.submission.teacherFeedback}</Text>}
            {row.submission.score!==undefined&&<Text size="sm">Score: {row.submission.score}/100</Text>}
          </Card>}
          {user?.role==='student'&&row.status==='published'&&row.submission?.status!=='reviewed'&&<Card withBorder radius="sm" mt="sm" padding="sm">
            <Text fw={600} size="sm">{row.submission?.status==='returned'?'Update your project':'Submit your project'}</Text>
            <Textarea mt="xs" label="Work description" minRows={3} value={submissionText[row._id]??row.submission?.description??''} onChange={e=>setSubmissionText(old=>({...old,[row._id]:e.currentTarget.value}))}/>
            <TextInput mt="xs" label="Link to your work (optional)" placeholder="https://..." value={submissionLinks[row._id]??row.submission?.resourceUrl??''} onChange={e=>setSubmissionLinks(old=>({...old,[row._id]:e.currentTarget.value}))}/>
            <Group justify="flex-end" mt="sm"><Button size="sm" loading={submitting===row._id} onClick={()=>void submitProject(row)}>Submit project</Button></Group>
          </Card>}
                    {!isLearner&&row.status!=='draft'&&<Group justify="flex-end" mt="sm"><Button size="xs" variant="light" onClick={()=>void loadSubmissions(row)}>{selectedProject===row._id?'Hide submissions':'View submissions'}</Button></Group>}
          {!isLearner&&selectedProject===row._id&&<Card withBorder radius="sm" mt="sm" padding="sm">
            <Text fw={700} size="sm" mb="xs">Student submissions ({projectSubmissions.length})</Text>
            {projectSubmissions.length?projectSubmissions.map(sub=>{
              const student=typeof sub.studentId==='string'?null:sub.studentId;
              return <Card key={sub._id} withBorder radius="sm" mb="xs" padding="sm">
                <Group justify="space-between"><Text fw={600} size="sm">{student?[student.firstName,student.middleName,student.lastName].filter(Boolean).join(' ')+' · '+student.admissionNumber:'Student'}</Text><Badge color={sub.status==='reviewed'?'green':sub.status==='returned'?'orange':'blue'}>{sub.status}{sub.isLate?' · late':''}</Badge></Group>
                <Text size="sm" mt="xs" style={{whiteSpace:'pre-wrap'}}>{sub.description}</Text>
                {sub.resourceUrl&&<Text component="a" href={sub.resourceUrl} target="_blank" rel="noreferrer" size="sm">Open submitted work</Text>}
                {sub.status!=='reviewed'&&<Stack gap="xs" mt="sm">
                  <Textarea label="Feedback" value={reviewFeedback[sub._id]??sub.teacherFeedback??''} onChange={e=>setReviewFeedback(old=>({...old,[sub._id]:e.currentTarget.value}))} minRows={2}/>
                  <NumberInput label="Score (optional, out of 100)" min={0} max={100} value={reviewScores[sub._id]??sub.score??''} onChange={v=>setReviewScores(old=>({...old,[sub._id]:typeof v==='number'?v:null}))}/>
                  <Group justify="flex-end"><Button size="xs" color="orange" variant="light" onClick={()=>void reviewSubmission(row._id,sub._id,'returned')}>Request revision</Button><Button size="xs" onClick={()=>void reviewSubmission(row._id,sub._id,'reviewed')}>Mark reviewed</Button></Group>
                </Stack>}
                {sub.teacherFeedback&&sub.status==='reviewed'&&<Text size="sm" c="dimmed" mt="xs">Feedback: {sub.teacherFeedback}{sub.score!==undefined?' · Score: '+sub.score+'/100':''}</Text>}
              </Card>;
            }):<Text size="sm" c="dimmed">No students have submitted this project yet.</Text>}
          </Card>}
                    {!isLearner&&row.status==='draft'&&<Group justify="flex-end" mt="sm"><Button size="xs" loading={publishing===row._id} onClick={()=>void publish(row)}>Publish project</Button></Group>}
        </Card>;
      })}</Stack>:<Text c="dimmed" ta="center" py="lg">{loading?'Loading projects…':'No project activities yet.'}</Text>}
    </Card>
  </div>;
}
