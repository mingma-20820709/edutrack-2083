import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Group, Loader, Progress, Select, SimpleGrid, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

type Ref = string | { name?: string; title?: string } | null | undefined;
interface SkillTrend { skillKey: string; skillName: string; subject?: Ref; change: number; observations: Array<{ level: number; observedAt: string; evidence?: string; nextStep?: string }> }
interface Report {
  student: { id: string; name: string; admissionNumber: string; rollNumber?: number; class?: { _id: string; className: string; section: string; academicYear: string } };
  period: { from: string; to: string };
  summary: {
    overall: { assigned: number; evaluated: number; awaitingEvaluation: number; missing: number; averagePercentage: number | null };
    bySubject: Array<{ subject?: Ref; assigned: number; evaluated: number; averagePercentage: number | null }>;
    byTopic: Array<{ topic?: Ref; assigned: number; evaluated: number; averagePercentage: number | null }>;
    attendance: { present: number; absent: number; late: number; leave: number } | null;
    classworkObservations: { recorded: number; completed: number; partial: number; notCompleted: number; late: number; participated: number; missingBook: number; handwritingNeedsImprovement: number };
    handwriting: { assessments: number; averageLevel: number | null };
    basicSkills: { observations: number; trends: SkillTrend[] };
    weaknesses: { observed: number; active: number; improving: number; resolved: number };
    discipline: { total: number; positive: number; concerns: number; followUpRequired: number };
  };
  classworkObservations: Array<{ assignmentId: string; title: string; date: string; subject?: Ref; completion: string; timeliness: string; participation: string; handwriting: string; bookStatus: string; remarks?: string }>;
  handwriting: Array<{ _id: string; assessedAt: string; overallLevel: number; remarks?: string; goal?: string }>;
  weaknesses: Array<{ _id: string; tag: string; displayTag?: string; status: string; occurrenceCount: number; lastObservedAt: string; subjectId?: Ref & { _id?: string } }>;
  discipline: Array<{ _id: string; category: string; positive: boolean; observation: string; observedAt: string; followUpStatus?: string }>;
  work: Array<{ assignmentId: string; title: string; kind: string; status: string; subject?: Ref; evaluation?: { percentage: number } | null }>;
  interventionHistory: Array<{ assignmentId: string; supportWeaknessId: string; title: string; kind: string; subject?: Ref; assignedAt: string; sessionDate?: string; dueAt?: string; status: string; submittedAt?: string; isLate: boolean; evaluation: { percentage: number; marksAwarded: number; totalMarks: number; evaluatedAt: string; feedback?: string; nextSteps?: string } | null }>;
}
const dateText = (date: Date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
const refName = (ref: Ref) => typeof ref === 'object' && ref ? ref.name || ref.title || '—' : ref || '—';
const words = (value: string) => value.replaceAll('_', ' ');
function Metric({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return <Card withBorder radius="md" p="md"><Text size="xs" c="dimmed" fw={600}>{label}</Text><Title order={3} mt={4}>{value}</Title>{hint && <Text size="xs" c="dimmed">{hint}</Text>}</Card>;
}

export function StudentLearningProfilePage() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStudent = user?.role === 'student';
  const isStaff = user?.role !== 'student' && user?.role !== 'parent';
  const [to, setTo] = useState(dateText(new Date()));
  const [from, setFrom] = useState(() => { const date = new Date(); date.setDate(date.getDate()-89); return dateText(date); });
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const endpoint = isStudent ? '/reports/me/progress' : studentId ? '/reports/students/' + studentId + '/progress' : '/reports/me/progress';
  const selectedDays = from && to ? Math.floor((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000) + 1 : 0;
  const invalidRange = !from || !to || from > to || selectedDays > 400;

  const load = async () => {
    if (!isStudent && !studentId) { setError('Select a student from the appropriate student, parent or teacher page.'); setLoading(false); return; }
    if (invalidRange) { setError('Select a valid date range of no more than 400 days.'); return; }
    setLoading(true); setError('');
    try {
      const response = await api.get<Report>(endpoint, { params: { from, to } });
      setReport(response.data);
    } catch {
      setReport(null);
      setError('The profile could not be loaded. Check the date range and your permission to view results.');
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [endpoint]);

  return <div className="page">
    <Group justify="space-between" mb="lg"><div><Text size="sm" c="dimmed">Student and parent portal</Text><Title order={2}>Learning profile</Title><Text size="sm" c="dimmed">A longitudinal view of academic progress, learning skills and classroom observations.</Text></div><Button variant="default" onClick={() => window.history.back()}>Back</Button></Group>
    <Card withBorder mb="lg"><Group align="end"><TextInput type="date" label="From" value={from} max={to} onChange={e=>setFrom(e.currentTarget.value)} /><TextInput type="date" label="To" value={to} min={from} onChange={e=>setTo(e.currentTarget.value)} /><Button onClick={()=>void load()} disabled={invalidRange}>Update profile</Button></Group><Text size="xs" c="dimmed" mt="xs">Default period: last 90 days. Maximum: 400 days. Selected: {selectedDays} days.</Text></Card>
    {loading && <Group justify="center" py="xl"><Loader /><Text size="sm">Loading profile…</Text></Group>}
    {error && <Alert color="red" title="Unable to load profile">{error}</Alert>}
    {report && !loading && <>
      <Card withBorder mb="lg"><Group justify="space-between"><div><Title order={3}>{report.student.name}</Title><Text size="sm" c="dimmed">Admission {report.student.admissionNumber} · {report.student.class ? report.student.class.className+' '+report.student.class.section : 'Class not assigned'}</Text></div><Badge>{report.period.from} – {report.period.to}</Badge></Group></Card>
      <Title order={4} mb="sm">Academic progress</Title>
      <SimpleGrid cols={{base:2,sm:4}} mb="md"><Metric label="Assigned work" value={report.summary.overall.assigned}/><Metric label="Evaluated" value={report.summary.overall.evaluated}/><Metric label="Awaiting evaluation" value={report.summary.overall.awaitingEvaluation}/><Metric label="Missing work" value={report.summary.overall.missing}/></SimpleGrid>
      <Card withBorder mb="lg"><Group justify="space-between"><Text fw={700}>Evaluated work average</Text><Text fw={700}>{report.summary.overall.averagePercentage === null ? '—' : report.summary.overall.averagePercentage+'%'}</Text></Group><Progress value={report.summary.overall.averagePercentage ?? 0} mt="xs"/><Text size="xs" c="dimmed" mt="xs">Only evaluated submissions count toward marks and accuracy. Missing, pending and unevaluated work is not treated as incorrect.</Text></Card>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Subject progress</Title>{report.summary.bySubject.length ? <Table.ScrollContainer minWidth={420}><Table striped><Table.Thead><Table.Tr><Table.Th>Subject</Table.Th><Table.Th>Assigned</Table.Th><Table.Th>Evaluated</Table.Th><Table.Th>Average</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{report.summary.bySubject.map((item,index)=><Table.Tr key={index}><Table.Td>{refName(item.subject)}</Table.Td><Table.Td>{item.assigned}</Table.Td><Table.Td>{item.evaluated}</Table.Td><Table.Td>{item.averagePercentage === null ? '—' : item.averagePercentage+'%'}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No subject results recorded.</Text>}</Card>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Topic progress</Title>{report.summary.byTopic.length ? <Table.ScrollContainer minWidth={420}><Table striped><Table.Thead><Table.Tr><Table.Th>Topic</Table.Th><Table.Th>Assigned</Table.Th><Table.Th>Evaluated</Table.Th><Table.Th>Average</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{report.summary.byTopic.map((item,index)=><Table.Tr key={index}><Table.Td>{refName(item.topic)}</Table.Td><Table.Td>{item.assigned}</Table.Td><Table.Td>{item.evaluated}</Table.Td><Table.Td>{item.averagePercentage === null ? '—' : item.averagePercentage+'%'}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No topic results recorded.</Text>}</Card>
      <Title order={4} mb="sm">Classwork habits and participation</Title>
      <SimpleGrid cols={{base:2,sm:4}} mb="md"><Metric label="Recorded" value={report.summary.classworkObservations.recorded}/><Metric label="Completed" value={report.summary.classworkObservations.completed}/><Metric label="Partially completed" value={report.summary.classworkObservations.partial}/><Metric label="Not completed" value={report.summary.classworkObservations.notCompleted}/><Metric label="Late" value={report.summary.classworkObservations.late}/><Metric label="Participated" value={report.summary.classworkObservations.participated}/><Metric label="Missing book" value={report.summary.classworkObservations.missingBook}/><Metric label="Handwriting support" value={report.summary.classworkObservations.handwritingNeedsImprovement}/></SimpleGrid>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Classwork observation history</Title>{report.classworkObservations.length ? <Stack>{[...report.classworkObservations].reverse().slice(0,15).map(item=><Group key={item.assignmentId} justify="space-between"><div><Text size="sm" fw={600}>{item.title}</Text><Text size="xs" c="dimmed">{new Date(item.date).toLocaleDateString()} · {refName(item.subject)} · {words(item.participation)} · {words(item.handwriting)} · {words(item.bookStatus)}</Text>{item.remarks && <Text size="xs">{item.remarks}</Text>}</div><Badge>{words(item.completion)}</Badge></Group>)}</Stack> : <Text size="sm" c="dimmed">No classwork observations.</Text>}</Card>
      <Title order={4} mb="sm">Handwriting and basic learning skills</Title>
      <SimpleGrid cols={{base:2,sm:3}} mb="md"><Metric label="Handwriting assessments" value={report.summary.handwriting.assessments}/><Metric label="Average handwriting level" value={report.summary.handwriting.averageLevel ?? '—'} hint="Scale 1–5"/><Metric label="Basic-skill observations" value={report.summary.basicSkills.observations}/></SimpleGrid>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Basic-skill progress (1–5)</Title>{report.summary.basicSkills.trends.length ? <Stack>{report.summary.basicSkills.trends.map(skill=><div key={skill.skillKey+refName(skill.subject)}><Group justify="space-between"><Text fw={600} size="sm">{skill.skillName}</Text><Badge color={skill.change>0?'green':skill.change<0?'orange':'gray'}>{skill.change>0?'+':''}{skill.change} change</Badge></Group><Text size="xs" c="dimmed">{refName(skill.subject)} · {skill.observations.length} assessments · Latest level {skill.observations.at(-1)?.level ?? '—'}</Text><Progress value={(skill.observations.at(-1)?.level ?? 0)*20} mt={4}/><Text size="xs" c="dimmed">Level 1: not yet demonstrated · Level 5: independent</Text>{skill.observations.slice(-3).map((item,index)=><Text size="xs" key={index}>{new Date(item.observedAt).toLocaleDateString()} · Level {item.level}{item.evidence?' · '+item.evidence:''}{item.nextStep?' · Next: '+item.nextStep:''}</Text>)}</div>)}</Stack> : <Text size="sm" c="dimmed">No basic-skill assessments.</Text>}</Card>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Handwriting assessment history</Title>{report.handwriting.length ? <Stack>{[...report.handwriting].reverse().slice(0,10).map(item=><Group key={item._id} justify="space-between"><div><Text size="sm" fw={600}>{new Date(item.assessedAt).toLocaleDateString()} · Level {item.overallLevel}/5</Text>{item.remarks && <Text size="xs" c="dimmed">{item.remarks}</Text>}{item.goal && <Text size="xs">Goal: {item.goal}</Text>}</div><Badge>{item.overallLevel}/5</Badge></Group>)}</Stack> : <Text size="sm" c="dimmed">No handwriting assessments.</Text>}</Card>
      <Title order={4} mb="sm">Learning support and wellbeing</Title>
      <SimpleGrid cols={{base:2,sm:4}} mb="md"><Metric label="Difficulty observations" value={report.summary.weaknesses.observed}/><Metric label="Active support areas" value={report.summary.weaknesses.active}/><Metric label="Improving" value={report.summary.weaknesses.improving}/><Metric label="Resolved" value={report.summary.weaknesses.resolved}/></SimpleGrid>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Learning areas requiring support</Title>{report.weaknesses.length ? <Stack>{report.weaknesses.map(item=><Group key={item._id} justify="space-between" align="center"><div><Text size="sm" fw={600}>{item.displayTag || words(item.tag)}</Text><Text size="xs" c="dimmed">{refName(item.subjectId)} · {item.occurrenceCount} observations · {new Date(item.lastObservedAt).toLocaleDateString()}</Text></div><Group gap="xs"><Badge color={item.status==='active'?'orange':item.status==='resolved'?'green':'blue'}>{words(item.status)}</Badge>{isStaff && studentId && report.student.class?._id && typeof item.subjectId==='object' && item.subjectId?._id && <Button size="xs" variant="light" onClick={()=>navigate('/assignments?kind=classwork&classId='+report.student.class!._id+'&subjectId='+item.subjectId!._id+'&studentId='+report.student.id+'&supportWeaknessId='+item._id+'&supportTag='+encodeURIComponent(item.displayTag || item.tag))}>Create practice</Button>}{isStaff && <Select size="xs" w={130} value={item.status} data={[{value:'active',label:'Active'},{value:'improving',label:'Improving'},{value:'resolved',label:'Resolved'}]} onChange={async value=>{if(!value)return;try{await api.patch('/weaknesses/'+item._id+'/status',{status:value});setReport(current=>current?{...current,weaknesses:current.weaknesses.map(row=>row._id===item._id?{...row,status:value}:row),summary:{...current.summary,weaknesses:{...current.summary.weaknesses,active:current.summary.weaknesses.active+(item.status==='active'?-1:0)+(value==='active'?1:0),improving:current.summary.weaknesses.improving+(item.status==='improving'?-1:0)+(value==='improving'?1:0),resolved:current.summary.weaknesses.resolved+(item.status==='resolved'?-1:0)+(value==='resolved'?1:0)}}}:current);notifications.show({title:'Support status updated',message:'The learning area status was saved.',color:'green'});}catch{notifications.show({title:'Update failed',message:'Could not update this learning-support status.',color:'red'});}}}/>}</Group></Group>)}</Stack> : <Text size="sm" c="dimmed">No learning-support records.</Text>}<Text size="xs" c="dimmed" mt="sm">After targeted practice is assigned and evaluated, update the status as the student progresses. New evaluation evidence also updates recurring weakness records.</Text></Card>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Learning support activity history</Title>{report.interventionHistory.length ? <Stack>{report.interventionHistory.map(item=><Group key={item.assignmentId} justify="space-between" align="flex-start"><div><Text size="sm" fw={600}>{item.title}</Text><Text size="xs" c="dimmed">{new Date(item.sessionDate || item.assignedAt).toLocaleDateString()} · {refName(item.subject)} · {words(item.kind)}{item.isLate?' · Late submission':''}</Text>{item.evaluation && <Text size="xs">Evaluated {new Date(item.evaluation.evaluatedAt).toLocaleDateString()} · {item.evaluation.marksAwarded}/{item.evaluation.totalMarks} ({item.evaluation.percentage}%)</Text>}{item.evaluation?.feedback && <Text size="xs" c="dimmed">Feedback: {item.evaluation.feedback}</Text>}{item.evaluation?.nextSteps && <Text size="xs" c="dimmed">Next steps: {item.evaluation.nextSteps}</Text>}</div><Badge color={item.status==='evaluated'?'green':item.status==='missing'?'orange':'gray'}>{words(item.status)}</Badge></Group>)}</Stack> : <Text size="sm" c="dimmed">No linked learning-support activities have been assigned yet.</Text>}<Text size="xs" c="dimmed" mt="sm">History includes linked support assignments across dates, independently of the selected report period. Only evaluated submissions show marks; pending, missing and awaiting-evaluation work is not scored.</Text></Card>
      <SimpleGrid cols={{base:2,sm:4}} mb="md"><Metric label="Discipline observations" value={report.summary.discipline.total}/><Metric label="Positive observations" value={report.summary.discipline.positive}/><Metric label="Concerns recorded" value={report.summary.discipline.concerns}/><Metric label="Follow-up required" value={report.summary.discipline.followUpRequired}/></SimpleGrid>
      <Card withBorder mb="lg"><Title order={5} mb="sm">Discipline and positive conduct history</Title>{report.discipline.length ? <Stack>{[...report.discipline].reverse().slice(0,12).map(item=><Group key={item._id} justify="space-between"><div><Text size="sm" fw={600}>{words(item.category)}</Text><Text size="xs" c="dimmed">{new Date(item.observedAt).toLocaleDateString()} · {item.observation}</Text></div><Badge color={item.positive?'green':'orange'}>{item.positive?'Positive':'Needs follow-up'}</Badge></Group>)}</Stack> : <Text size="sm" c="dimmed">No discipline observations.</Text>}</Card>
      {report.summary.attendance && <Card withBorder mb="lg"><Title order={5} mb="sm">Attendance</Title><SimpleGrid cols={4}><Metric label="Present" value={report.summary.attendance.present}/><Metric label="Absent" value={report.summary.attendance.absent}/><Metric label="Late" value={report.summary.attendance.late}/><Metric label="Leave" value={report.summary.attendance.leave}/></SimpleGrid></Card>}
      <Card withBorder><Title order={5} mb="sm">Recent assigned work</Title>{report.work.length ? <Stack>{[...report.work].reverse().slice(0,12).map(item=><Group key={item.assignmentId} justify="space-between"><div><Text size="sm" fw={600}>{item.title}</Text><Text size="xs" c="dimmed">{words(item.kind)} · {refName(item.subject)}</Text></div><Group gap="xs"><Badge>{words(item.status)}</Badge>{item.evaluation && <Badge color="green">{item.evaluation.percentage}%</Badge>}</Group></Group>)}</Stack> : <Text size="sm" c="dimmed">No assigned work in this period.</Text>}</Card>
    </>}
  </div>;
}
