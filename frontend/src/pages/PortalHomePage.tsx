import { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

interface WorkSummary {
  assigned: number;
  submitted: number;
  evaluated: number;
  awaitingEvaluation: number;
  missing: number;
  pending: number;
  late: number;
  averagePercentage: number | null;
}

interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  leave: number;
  recordedDays: number;
}

interface ProgressSummary {
  overall: WorkSummary;
  attendance: AttendanceSummary | null;
}

interface WorkItem {
  assignmentId?: string;
  _id?: string;
  title: string;
  kind: 'classwork' | 'homework' | 'project';
  status: string;
  dueAt?: string;
  assignedAt?: string;
  sessionDate?: string;
  periodId?: { periodNumber: number; startTime: string; endTime: string; sessionType?: string } | string;
  subjectId?: { name: string; code?: string } | string;
  classId?: { className: string; section: string } | string;
  createdBy?: { displayName?: string; username?: string } | string;
  teacherRecord?: {
    completion?: string; timeliness?: string; participation?: string; handwriting?: string; bookStatus?: string; remarks?: string;
    questionObservations?: Array<{ questionText: string; criterionResults?: Array<{ criterion: string; value: string; remark?: string }>; remark?: string }>;
  };
}

interface WeaknessItem {
  tag: string;
  displayTag?: string;
  status: string;
  occurrenceCount: number;
}


interface ClassworkPerformance {
  totals: {
    activities: number; recorded: number; completed: number; partial: number; notCompleted: number;
    onTime: number; late: number; didWork: number; didNotWork: number; assisted: number;
    goodHandwriting: number; satisfactoryHandwriting: number; handwritingNeedsImprovement: number;
    handwritingAssessed: number; hasBook: number; noBook: number; bookRequired: number;
  };
  completionRate: number | null;
  bookMissingRate: number | null;
  periods: Array<{ periodNumber: number; activities: number; completed: number; notCompleted: number; recorded: number }>;
  history: Array<{ assignmentId: string; title: string; date: string; subject: string | null; periodNumber: number | null; completion: string; timeliness: string; participation: string; handwriting: string; bookStatus: string; remarks: string | null }>;
  patterns: { repeatedIncompleteWork: boolean; repeatedMissingBook: boolean; repeatedHandwritingSupport: boolean };
}
function ClassworkPerformancePanel({ data }: { data: ClassworkPerformance | null | undefined }) {
  if (!data || !data.totals.activities) return <Card withBorder radius="lg" mt="lg"><Text fw={700}>Classwork performance trends</Text><Text size="sm" c="dimmed" mt="xs">No classwork observations have been recorded in this reporting period yet.</Text></Card>;
  return <Card withBorder radius="lg" mt="lg">
    <Group justify="space-between" mb="sm"><Text fw={700}>Classwork performance trends</Text><Badge variant="light">Last 30 days</Badge></Group>
    <SimpleGrid cols={{ base: 2, sm: 4 }}>
      <Metric label="Classwork recorded" value={data.totals.recorded + ' / ' + data.totals.activities} />
      <Metric label="Completed" value={data.totals.completed} />
      <Metric label="Incomplete" value={data.totals.notCompleted} />
      <Metric label="Late" value={data.totals.late} />
      <Metric label="Good handwriting" value={data.totals.goodHandwriting} />
      <Metric label="Needs handwriting support" value={data.totals.handwritingNeedsImprovement} />
      <Metric label="Missing book" value={data.totals.noBook} />
      <Metric label="Completion rate" value={data.completionRate === null ? '—' : data.completionRate + '%'} />
    </SimpleGrid>
    <Text fw={600} size="sm" mt="md" mb="xs">By timetable period</Text>
    {data.periods.length ? <Stack gap="xs">{data.periods.map((item) => <Group key={item.periodNumber} justify="space-between"><Text size="sm">Period {item.periodNumber}</Text><Text size="sm" c="dimmed">{item.completed} completed · {item.notCompleted} incomplete · {item.activities} records</Text></Group>)}</Stack> : <Text size="sm" c="dimmed">No period-wise observations yet.</Text>}
    {(data.patterns.repeatedIncompleteWork || data.patterns.repeatedMissingBook || data.patterns.repeatedHandwritingSupport) && <Alert color="yellow" mt="md" title="Patterns to review">
      {data.patterns.repeatedIncompleteWork && <Text size="sm">Repeated incomplete classwork observations.</Text>}
      {data.patterns.repeatedMissingBook && <Text size="sm">Repeated missing-book observations.</Text>}
      {data.patterns.repeatedHandwritingSupport && <Text size="sm">Handwriting support has been recorded repeatedly.</Text>}
    </Alert>}
    <Text fw={600} size="sm" mt="md" mb="xs">Recent observation history</Text>
    {data.history.slice(-5).reverse().map((item) => <Group key={item.assignmentId} justify="space-between" align="flex-start" py={4}>
      <div><Text size="sm" fw={600}>{item.title}</Text><Text size="xs" c="dimmed">{new Date(item.date).toLocaleDateString()} · {item.subject || 'Subject'} · {item.periodNumber ? 'Period ' + item.periodNumber : 'No period'} · Handwriting: {item.handwriting.replaceAll('_', ' ')} · Book: {item.bookStatus.replaceAll('_', ' ')}</Text></div>
      <Badge variant="light">{item.completion.replaceAll('_', ' ')}</Badge>
    </Group>)}
  </Card>;
}

interface StudentDashboard {
  student: {
    firstName: string;
    middleName?: string;
    lastName: string;
    admissionNumber: string;
    class?: { className: string; section: string };
  };
  period: { from: string; to: string };
  summary: ProgressSummary;
  upcomingWork: WorkItem[];
  dailyActivities?: WorkItem[];
  activeWeaknesses: WeaknessItem[];
  classworkPerformance?: ClassworkPerformance | null;
}

interface LearningSupportFollowUp {
  id: string;
  learningArea: string;
  subject?: { name?: string; code?: string } | string;
  status: string;
  followUpAt?: string;
  followUpNote?: string;
  followUpCompletedAt?: string;
}

interface ParentSupportPlan {
  status: string;
  identifiedAt: string;
  baseline?: { score: number; maxScore: number; percentage: number; assessedAt: string; note?: string };
  goals: Array<{ id: string; description: string; targetPercentage: number; dueAt?: string; status: string }>;
  progress: Array<{ score: number; maxScore: number; percentage: number; assessedAt: string; note?: string; evidenceType: string; assignmentId?: string; interventionId?: string }>;
  decisions: Array<{ action: string; note: string; decidedAt: string }>;
  interventions?: Array<{ id: string; focus: string; strategy: string; activities: string[]; startedAt: string; reviewAt: string; status: string; teacherNote?: string; outcomeNote?: string; completedAt?: string }>;
  closedAt?: string;
  closureOutcome?: string;
}

interface LearningSupportPlanItem {
  id: string;
  learningArea: string;
  subject?: { name?: string; code?: string } | string;
  plan: ParentSupportPlan;
  activities: LearningSupportActivity[];
}

interface LearningSupportActivity {
  assignmentId: string;
  supportInterventionId?: string;
  title: string;
  kind: string;
  subject?: { name?: string; code?: string } | string;
  assignedAt: string;
  submittedAt?: string;
  isLate: boolean;
  status: string;
  evaluation: { marksAwarded: number; totalMarks: number; percentage: number; evaluatedAt: string; feedback?: string; nextSteps?: string } | null;
}

function InterventionTimeline({ intervention, plan, activities }: {
  intervention: NonNullable<ParentSupportPlan['interventions']>[number];
  plan: ParentSupportPlan;
  activities: LearningSupportActivity[];
}) {
  const events = [
    ...activities.filter((activity) => activity.supportInterventionId === intervention.id).map((activity) => ({
      type: 'activity' as const,
      date: activity.assignedAt,
      activity,
    })),
    ...plan.progress.filter((entry) => entry.interventionId === intervention.id && entry.evidenceType === 'reassessment').map((entry) => ({
      type: 'reassessment' as const,
      date: entry.assessedAt,
      entry,
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (!events.length) return null;

  return (
    <Card withBorder padding="xs" mt="xs">
      <Text size="xs" fw={600} mb={4}>Intervention timeline</Text>
      <Stack gap="xs">
        {events.map((event) => event.type === 'activity' ? (
          <Group key={'activity-' + event.activity.assignmentId} justify="space-between" align="flex-start">
            <div>
              <Text size="xs" fw={600}>{event.activity.title}</Text>
              <Text size="xs" c="dimmed">Practice assigned {new Date(event.activity.assignedAt).toLocaleDateString()}{event.activity.submittedAt ? ' · Submitted ' + new Date(event.activity.submittedAt).toLocaleDateString() : ''}{event.activity.isLate ? ' · Late' : ''}</Text>
              {event.activity.evaluation && <Text size="xs">Evaluated {new Date(event.activity.evaluation.evaluatedAt).toLocaleDateString()} · {event.activity.evaluation.marksAwarded}/{event.activity.evaluation.totalMarks} ({event.activity.evaluation.percentage}%)</Text>}
              {event.activity.evaluation?.feedback && <Text size="xs" c="dimmed">Teacher feedback: {event.activity.evaluation.feedback}</Text>}
              {event.activity.evaluation?.nextSteps && <Text size="xs" c="dimmed">Next steps: {event.activity.evaluation.nextSteps}</Text>}
            </div>
            <Badge size="sm" color={event.activity.status==='evaluated'?'green':event.activity.status==='awaiting_evaluation'?'blue':event.activity.status==='missing'?'orange':'gray'}>{event.activity.status.replaceAll('_',' ')}</Badge>
          </Group>
        ) : (
          <Group key={'reassessment-' + event.entry.assessedAt} justify="space-between" align="flex-start">
            <div>
              <Text size="xs" fw={600}>Formal reassessment</Text>
              <Text size="xs" c="dimmed">{new Date(event.entry.assessedAt).toLocaleDateString()} · {event.entry.score}/{event.entry.maxScore}{event.entry.note ? ' · ' + event.entry.note : ''}</Text>
            </div>
            <Badge size="sm" variant="light">{event.entry.percentage}%</Badge>
          </Group>
        ))}
      </Stack>
    </Card>
  );
}

interface ParentChildDashboard {
  student: {
    id: string;
    admissionNumber: string;
    name: string;
    class?: { className: string; section: string };
  };
  permissions: {
    canViewResults: boolean;
    canViewAttendance: boolean;
    canReceiveNotifications: boolean;
  };
  summary: ProgressSummary | null;
  upcomingWork: WorkItem[];
  dailyActivities?: WorkItem[];
  activeWeaknesses: WeaknessItem[];
  learningSupportFollowUps?: LearningSupportFollowUp[];
  learningSupportPlans?: LearningSupportPlanItem[];
  learningSupportActivity?: LearningSupportActivity[];
  classworkPerformance?: ClassworkPerformance | null;
}

interface ParentDashboard {
  period: { from: string; to: string };
  children: ParentChildDashboard[];
}

type PortalDashboard = StudentDashboard | ParentDashboard;

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <Card withBorder radius="md" p="md">
      <Text size="xs" c="dimmed" fw={600}>{label}</Text>
      <Title order={3} mt={4}>{value}</Title>
    </Card>
  );
}

function WorkList({ items }: { items: WorkItem[] }) {
  if (!items.length) return <Text size="sm" c="dimmed">No pending work right now.</Text>;
  return (
    <Stack gap="xs">
      {items.slice(0, 5).map((item) => (
        <Group key={item.assignmentId} justify="space-between" align="flex-start">
          <div>
            <Text size="sm" fw={600}>{item.title}</Text>
            <Text size="xs" c="dimmed">{item.kind === 'homework' ? 'Homework' : 'Classwork'}{item.dueAt ? ` · Due ${new Date(item.dueAt).toLocaleDateString()}` : ''}</Text>
          </div>
          <Badge variant="light" color="orange">{item.status.replaceAll('_', ' ')}</Badge>
        </Group>
      ))}
    </Stack>
  );
}

export function PortalHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isParent = user?.role === 'parent';
  const [data, setData] = useState<PortalDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    api.get<PortalDashboard>(isParent ? '/dashboard/parent' : '/dashboard/student')
      .then(({ data: result }) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setError('Your learning dashboard could not be loaded. Please refresh and try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [isParent, user?._id]);

  const signOut = async () => {
    try {
      await logout();
    } catch {
      notifications.show({
        title: 'Signed out on this device',
        message: 'The server could not confirm sign-out. Your local session has been cleared.',
        color: 'yellow',
      });
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const studentData = data && 'student' in data ? data : null;
  const parentData = data && 'children' in data ? data : null;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">{isParent ? 'Parent & guardian portal' : 'Student learning portal'}</Text>
          <Title order={2}>Welcome, {user?.displayName || user?.username || 'EduTrack user'}</Title>
        </div>
        <Group>
          <Button variant="light" onClick={() => navigate('/my-timetable')}>View timetable</Button>
          {!isParent && <Button variant="light" onClick={() => navigate('/my-work')}>My assigned work</Button>}
          {!isParent && <Button variant="light" onClick={() => navigate('/learning-profile')}>Learning profile</Button>}
          <Button variant="default" onClick={() => void signOut()}>Sign out</Button>
        </Group>
      </div>

      {error && <Alert color="red" title="Unable to load portal">{error}</Alert>}
      {loading && !data && <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={100} />)}</SimpleGrid>}

      {studentData && (
        <>
          <Card withBorder radius="lg" mb="lg">
            <Group justify="space-between">
              <div>
                <Title order={3}>{[studentData.student.firstName, studentData.student.middleName, studentData.student.lastName].filter(Boolean).join(' ')}</Title>
                <Text size="sm" c="dimmed">Admission {studentData.student.admissionNumber} · {studentData.student.class ? `${studentData.student.class.className} ${studentData.student.class.section}` : 'Class not assigned'}</Text>
              </div>
              <Badge variant="light">Last 30 days</Badge>
            </Group>
          </Card>
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="md">
            <Metric label="Assigned work" value={studentData.summary.overall.assigned} />
            <Metric label="Evaluated" value={studentData.summary.overall.evaluated} />
            <Metric label="Awaiting evaluation" value={studentData.summary.overall.awaitingEvaluation} />
            <Metric label="Missing work" value={studentData.summary.overall.missing} />
          </SimpleGrid>
          <Card withBorder radius="lg" mt="lg">
            <Group justify="space-between" mb="xs">
              <Text fw={700}>Evaluated work performance</Text>
              <Text fw={700}>{studentData.summary.overall.averagePercentage === null ? '—' : `${studentData.summary.overall.averagePercentage.toFixed(1)}%`}</Text>
            </Group>
            <Progress value={studentData.summary.overall.averagePercentage ?? 0} size="lg" radius="xl" />
            <Text size="xs" c="dimmed" mt="xs">Only evaluated submissions contribute to this percentage.</Text>
          </Card>
          <SimpleGrid cols={{ base: 1, md: 2 }} mt="lg">
            <Card withBorder radius="lg">
              <Text fw={700} mb="md">Upcoming work</Text>
              <WorkList items={studentData.upcomingWork} />
            </Card>
            <Card withBorder radius="lg">
              <Text fw={700} mb="md">Learning areas to practise</Text>
              {studentData.activeWeaknesses.length ? (
                <Stack gap="xs">
                  {studentData.activeWeaknesses.slice(0, 6).map((item) => (
                    <Group key={item.tag} justify="space-between">
                      <Text size="sm">{item.displayTag || item.tag}</Text>
                      <Badge color="orange" variant="light">{item.occurrenceCount} observations</Badge>
                    </Group>
                  ))}
                </Stack>
              ) : <Text size="sm" c="dimmed">No active learning-support items recorded.</Text>}
            </Card>
          </SimpleGrid>
          {studentData.summary.attendance && (
            <Card withBorder radius="lg" mt="lg">
              <Text fw={700} mb="md">Attendance summary</Text>
              <SimpleGrid cols={4}>
                <Metric label="Present" value={studentData.summary.attendance.present} />
                <Metric label="Absent" value={studentData.summary.attendance.absent} />
                <Metric label="Late" value={studentData.summary.attendance.late} />
                <Metric label="Leave" value={studentData.summary.attendance.leave} />
              </SimpleGrid>
            </Card>
          )}
        </>
      )}

      {parentData && (
        <Stack gap="lg">
          {parentData.children.length === 0 && (
            <Alert color="blue" title="No linked students">No active student profiles are linked to this parent account yet. Please contact the school administrator.</Alert>
          )}
          {parentData.children.map((child) => (
            <Card key={child.student.id} withBorder radius="lg">
              <Group justify="space-between" align="flex-start" mb="md">
                <div>
                  <Title order={3}>{child.student.name}</Title>
                  <Text size="sm" c="dimmed">Admission {child.student.admissionNumber} · {child.student.class ? `${child.student.class.className} ${child.student.class.section}` : 'Class not assigned'}</Text>
                </div>
                <Group gap="xs">
                  {child.permissions.canViewResults && <Button size="xs" variant="light" onClick={() => navigate('/learning-profile/' + child.student.id)}>Learning profile</Button>}
                  {child.permissions.canViewResults && <Badge color="green" variant="light">Results enabled</Badge>}
                  {child.permissions.canViewAttendance && <Badge color="blue" variant="light">Attendance enabled</Badge>}
                </Group>
              </Group>
                  <Card withBorder radius="md" mt="md">
                    <Group justify="space-between" mb="sm">
                      <Text fw={700} size="sm">Today's learning activities by period</Text>
                      <Badge variant="light">{child.dailyActivities?.length ?? 0} activities</Badge>
                    </Group>
                    {child.dailyActivities?.length ? (
                      <Stack gap="sm">
                        {[...(child.dailyActivities ?? [])].sort((a, b) => {
                          const left = a.periodId && typeof a.periodId === 'object' ? a.periodId.periodNumber : 999;
                          const right = b.periodId && typeof b.periodId === 'object' ? b.periodId.periodNumber : 999;
                          return left - right || new Date(a.assignedAt || '').getTime() - new Date(b.assignedAt || '').getTime();
                        }).map((activity) => {
                          const period = activity.periodId && typeof activity.periodId === 'object' ? activity.periodId : null;
                          const subject = activity.subjectId && typeof activity.subjectId === 'object' ? activity.subjectId.name : 'Subject';
                          const teacher = activity.createdBy && typeof activity.createdBy === 'object' ? activity.createdBy.displayName || activity.createdBy.username : '';
                          return (
                            <Group key={activity.assignmentId || activity._id || activity.title} justify="space-between" align="flex-start">
                              <div>
                                <Text size="sm" fw={600}>{period ? `Period ${period.periodNumber} · ${period.startTime}–${period.endTime} · ` : ''}{activity.title}</Text>
                                <Text size="xs" c="dimmed">{subject}{teacher ? ` · ${teacher}` : ''}{activity.dueAt ? ` · Due ${new Date(activity.dueAt).toLocaleDateString()}` : ''}</Text>
                                {activity.teacherRecord && <Text size="xs" c="dimmed">Teacher observation: {(activity.teacherRecord.completion || '').replaceAll('_', ' ')}{activity.teacherRecord.handwriting ? ' · Handwriting: ' + activity.teacherRecord.handwriting.replaceAll('_', ' ') : ''}{activity.teacherRecord.remarks ? ' · ' + activity.teacherRecord.remarks : ''}</Text>}
                                {activity.teacherRecord?.questionObservations?.map((observation, observationIndex) => <Text key={observationIndex} size="xs" c="dimmed">{observation.questionText}: {(observation.criterionResults ?? []).map((item) => item.criterion.replaceAll('_', ' ') + ' — ' + item.value.replaceAll('_', ' ')).join('; ')}{observation.remark ? ' · ' + observation.remark : ''}</Text>)}
                              </div>
                              <Badge color={activity.kind === 'homework' ? 'violet' : activity.kind === 'project' ? 'teal' : 'blue'} variant="light">{activity.kind}</Badge>
                            </Group>
                          );
                        })}
                      </Stack>
                    ) : <Text size="sm" c="dimmed">No learning activities have been published for today.</Text>}
                  </Card>
              {child.summary ? (
                <>
                  <ClassworkPerformancePanel data={child.classworkPerformance} />
                  <SimpleGrid cols={{ base: 2, sm: 4 }}>
                    <Metric label="Assigned work" value={child.summary.overall.assigned} />
                    <Metric label="Evaluated" value={child.summary.overall.evaluated} />
                    <Metric label="Awaiting evaluation" value={child.summary.overall.awaitingEvaluation} />
                    <Metric label="Missing work" value={child.summary.overall.missing} />
                  </SimpleGrid>
                  <Group justify="space-between" mt="md" mb={6}>
                    <Text size="sm" fw={600}>Evaluated work performance</Text>
                    <Text size="sm" fw={700}>{child.summary.overall.averagePercentage === null ? '—' : `${child.summary.overall.averagePercentage.toFixed(1)}%`}</Text>
                  </Group>
                  <Progress value={child.summary.overall.averagePercentage ?? 0} size="md" radius="xl" />
                  <SimpleGrid cols={{ base: 1, md: 2 }} mt="md">
                    <div><Text fw={600} size="sm" mb="xs">Upcoming work</Text><WorkList items={child.upcomingWork} /></div>
                    <div>
                      <Text fw={600} size="sm" mb="xs">Learning areas to practise</Text>
                      {child.activeWeaknesses.length ? child.activeWeaknesses.slice(0, 5).map((item) => (
                        <Text key={item.tag} size="sm">{item.displayTag || item.tag}</Text>
                      )) : <Text size="sm" c="dimmed">No active learning-support items.</Text>}
                    </div>
                  </SimpleGrid>
                  {child.learningSupportFollowUps && child.learningSupportFollowUps.length > 0 && (
                    <Card withBorder mt="md">
                      <Group justify="space-between" mb="xs">
                        <Text fw={600} size="sm">Learning-support review updates</Text>
                        <Badge variant="light">{child.learningSupportFollowUps.length} scheduled</Badge>
                      </Group>
                      <Stack gap="sm">
                        {child.learningSupportFollowUps
                          .slice()
                          .sort((a, b) => new Date(a.followUpAt || 0).getTime() - new Date(b.followUpAt || 0).getTime())
                          .map((item) => {
                            const completed = Boolean(item.followUpCompletedAt);
                            const due = item.followUpAt ? new Date(item.followUpAt) : null;
                            const today = new Date();
                            const overdue = Boolean(due && !completed && new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime());
                            return (
                              <Group key={item.id} justify="space-between" align="flex-start">
                                <div>
                                  <Text size="sm" fw={600}>{item.learningArea}</Text>
                                  <Text size="xs" c="dimmed">{typeof item.subject === 'object' && item.subject ? item.subject.name || item.subject.code : item.subject || 'Subject not specified'}</Text>
                                  {due && <Text size="xs" c="dimmed">Review date: {due.toLocaleDateString()}</Text>}
                                  {item.followUpNote && <Text size="sm" mt={3}>{item.followUpNote}</Text>}
                                  {completed && item.followUpCompletedAt && <Text size="xs" c="dimmed">Completed: {new Date(item.followUpCompletedAt).toLocaleDateString()}</Text>}
                                </div>
                                <Badge color={completed ? 'green' : overdue ? 'red' : 'blue'}>{completed ? 'Completed' : overdue ? 'Overdue' : 'Scheduled'}</Badge>
                              </Group>
                            );
                          })}
                      </Stack>
                    </Card>
                  )}
                  {child.learningSupportPlans && child.learningSupportPlans.length > 0 && (
                    <Card withBorder mt="md">
                      <Text fw={600} size="sm" mb="xs">Individual learning-support plans and progress</Text>
                      <Stack gap="md">
                        {child.learningSupportPlans.map(({id,learningArea,subject,plan,activities}) => {
                          const latest = plan.progress.length ? [...plan.progress].sort((a,b)=>new Date(b.assessedAt).getTime()-new Date(a.assessedAt).getTime())[0] : null;
                          const change = plan.baseline && latest ? Number((latest.percentage-plan.baseline.percentage).toFixed(1)) : null;
                          return <div key={id}>
                            <Group justify="space-between">
                              <Text size="sm" fw={600}>{learningArea}</Text>
                              <Badge color={plan.status==='closed'?'green':plan.status==='under_review'?'orange':'blue'}>{plan.status.replaceAll('_',' ')}</Badge>
                            </Group>
                            <Text size="xs" c="dimmed">{typeof subject==='object' && subject ? subject.name || subject.code : subject || 'Subject'}</Text>
                            {plan.baseline && <Text size="sm" mt={4}>Starting assessment: {plan.baseline.percentage}% ({plan.baseline.score}/{plan.baseline.maxScore}) · {new Date(plan.baseline.assessedAt).toLocaleDateString()}</Text>}
                            {latest && <Text size="sm">Latest result: {latest.percentage}% · {latest.evidenceType} · {change===null?'':(change>0?'+':'')+change+' percentage points from baseline'}</Text>}
                            {plan.goals.length>0 && <Stack gap={3} mt={5}>{plan.goals.map(goal=><Group key={goal.id} justify="space-between"><Text size="xs">{goal.description} · target {goal.targetPercentage}%</Text><Badge size="sm" color={goal.status==='achieved'?'green':'gray'}>{goal.status}</Badge></Group>)}</Stack>}
                            {plan.progress.length>0 && <>
                              <Text size="xs" fw={600} mt={5}>Progress history</Text>
                              <Stack gap={3} mt={3}>
                                {[...plan.progress].reverse().slice(0,8).map((entry,index)=><Group key={entry.assignmentId || entry.assessedAt+index} justify="space-between">
                                  <Text size="xs" c="dimmed">{new Date(entry.assessedAt).toLocaleDateString()} · {entry.evidenceType}{entry.interventionId ? ' · ' + (plan.interventions?.find((intervention) => intervention.id === entry.interventionId)?.focus || 'Linked intervention') : ''} · {entry.score}/{entry.maxScore}{entry.note?' · '+entry.note:''}</Text>
                                  <Badge size="sm" variant="light" color={plan.baseline && entry.percentage>=plan.baseline.percentage?'green':'gray'}>{entry.percentage}%</Badge>
                                </Group>)}
                              </Stack>
                            </>}
                            {plan.decisions.slice(-3).reverse().map((decision,index)=><Text key={index} size="xs" c="dimmed">{new Date(decision.decidedAt).toLocaleDateString()} · Teacher decision: {decision.action} · {decision.note}</Text>)}
                            {plan.interventions && plan.interventions.length > 0 && <Card withBorder mt="sm" padding="sm">
                              <Text fw={600} size="sm" mb="xs">Teacher-planned support activities</Text>
                              <Stack gap="sm">
                                {[...plan.interventions].reverse().map((intervention) => <div key={intervention.id}>
                                  <Group justify="space-between" align="flex-start">
                                    <div>
                                      <Text size="sm" fw={600}>{intervention.focus}</Text>
                                      <Text size="xs" c="dimmed">{intervention.strategy.replaceAll('_',' ')} · Started {new Date(intervention.startedAt).toLocaleDateString()} · Review {new Date(intervention.reviewAt).toLocaleDateString()}</Text>
                                    </div>
                                    <Badge color={intervention.status==='completed'?'green':intervention.status==='changed'?'orange':'blue'}>{intervention.status.replaceAll('_',' ')}</Badge>
                                  </Group>
                                  {intervention.activities.map((activity,index)=><Text size="xs" key={index}>• {activity}</Text>)}
                                  {intervention.teacherNote && <Text size="xs" c="dimmed">Teacher note: {intervention.teacherNote}</Text>}
                                  {intervention.outcomeNote && <Text size="xs" c="dimmed">Review outcome: {intervention.outcomeNote}</Text>}
                                  <InterventionTimeline intervention={intervention} plan={plan} activities={activities} />
                                </div>)}
                              </Stack>
                            </Card>}
                            {plan.closureOutcome && <Alert color="green" mt="xs" title="Plan outcome">{plan.closureOutcome}</Alert>}
                          </div>;
                        })}
                      </Stack>
                    </Card>
                  )}
                  {child.learningSupportActivity && child.learningSupportActivity.some((item) => !item.supportInterventionId) && (
                    <Card withBorder mt="md">
                      <Text fw={600} size="sm" mb="xs">Other targeted learning-support activity and teacher feedback</Text>
                      <Stack gap="sm">
                        {child.learningSupportActivity.filter((item) => !item.supportInterventionId).slice().sort((a,b)=>new Date(b.assignedAt).getTime()-new Date(a.assignedAt).getTime()).slice(0, 8).map((item) => (
                          <Group key={item.assignmentId} justify="space-between" align="flex-start">
                            <div>
                              <Text size="sm" fw={600}>{item.title}</Text>
                              <Text size="xs" c="dimmed">{typeof item.subject === 'object' && item.subject ? item.subject.name || item.subject.code : item.subject || 'Subject'} · Assigned {new Date(item.assignedAt).toLocaleDateString()}</Text>
                              {item.evaluation && <Text size="xs" c="dimmed">Evaluated {new Date(item.evaluation.evaluatedAt).toLocaleDateString()} · {item.evaluation.percentage}%</Text>}
                              {item.evaluation?.feedback && <Text size="sm" mt={3}>Teacher feedback: {item.evaluation.feedback}</Text>}
                              {item.evaluation?.nextSteps && <Text size="sm">Next steps: {item.evaluation.nextSteps}</Text>}
                            </div>
                            <Badge color={item.status === 'evaluated' ? 'green' : item.status === 'awaiting_evaluation' ? 'blue' : item.status === 'missing' ? 'orange' : 'gray'}>{item.status.replaceAll('_', ' ')}</Badge>
                          </Group>
                        ))}
                      </Stack>
                    </Card>
                  )}
                  {child.permissions.canViewAttendance && child.summary.attendance && (
                    <Text size="sm" c="dimmed" mt="md">Attendance: {child.summary.attendance.present} present · {child.summary.attendance.absent} absent · {child.summary.attendance.late} late</Text>
                  )}
                </>
              ) : (
                <Text size="sm" c="dimmed">The school has not enabled results access for this student, or the student has no active class assignment.</Text>
              )}
            </Card>
          ))}
        </Stack>
      )}
    </div>
  );
}
