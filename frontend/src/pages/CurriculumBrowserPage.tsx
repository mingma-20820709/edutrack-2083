import { useEffect, useState } from 'react';
import { Accordion, Badge, Card, Group, Select, Stack, Text, Title, Alert } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

type Row = {
  _id: string;
  code: string;
  curriculumVersion: string;
  classLevel: string;
  subjectCode: string;
  schoolSubjectCode?: string;
  title: string;
  titleNe?: string;
  order: number;
  source?: string;
  verificationStatus?: string;
  sourceType?: string;
  unitCode?: string;
  lessonCode?: string;
};

type Data = { units: Row[]; lessons: Row[]; topics: Row[] };

type NormalizedUnit = {
  _id?: string;
  unitCode: string;
  subjectCode: string;
  grade: number;
  sourceCode: string;
  sourceVersion: string;
  unitNumber: number;
  title: string;
  titleNe?: string;
  verificationStatus?: string;
};

type NormalizedLesson = {
  _id?: string;
  lessonCode: string;
  unitCode: string;
  subjectCode: string;
  grade: number;
  sourceCode: string;
  sourceVersion: string;
  lessonNumber: number;
  title: string;
  titleNe?: string;
  verificationStatus?: string;
};

type NormalizedTopic = {
  _id?: string;
  topicCode: string;
  unitCode: string;
  lessonCode?: string;
  subjectCode: string;
  grade: number;
  sourceCode: string;
  sourceVersion: string;
  topicNumber: number;
  title: string;
  titleNe?: string;
  verificationStatus?: string;
};

const labels: Record<string, string> = {
  NEP: 'Nepali',
  ENG: 'English',
  MATH: 'Mathematics',
  SCI: 'Science and Technology',
  SOC: 'Social Studies',
  COMP: 'Computer Science',
  OMATH: 'Optional Mathematics',
  HPE: 'Health, Physical Education and Creative Arts',
};

export function CurriculumBrowserPage() {
  const [classLevel, setClassLevel] = useState('10');
  const [subjectCode, setSubjectCode] = useState<string | null>(null);
  const [data, setData] = useState<Data>({ units: [], lessons: [], topics: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const loadCurriculum = async () => {
      setLoading(true);
      try {
        if (classLevel === '10') {
          const params = {
            grade: 10,
            educationLevel: 'SECONDARY',
            subjectCode: subjectCode || undefined,
            limit: 5000,
          };
          const [unitResponse, lessonResponse, topicResponse] = await Promise.all([
            api.get<NormalizedUnit[]>('/cdc-curriculum/units', { params }),
            api.get<NormalizedLesson[]>('/cdc-curriculum/lessons', { params }),
            api.get<NormalizedTopic[]>('/cdc-curriculum/topics', { params }),
          ]);

          const nextData: Data = {
            units: unitResponse.data.map((row) => ({
              _id: row._id || row.unitCode,
              code: row.unitCode,
              curriculumVersion: row.sourceVersion,
              classLevel: String(row.grade),
              subjectCode: row.subjectCode,
              title: row.title,
              titleNe: row.titleNe,
              order: row.unitNumber,
              source: row.sourceCode,
              verificationStatus: row.verificationStatus,
              sourceType: 'normalized CDC hierarchy',
            })),
            lessons: lessonResponse.data.map((row) => ({
              _id: row._id || row.lessonCode,
              code: row.lessonCode,
              unitCode: row.unitCode,
              curriculumVersion: row.sourceVersion,
              classLevel: String(row.grade),
              subjectCode: row.subjectCode,
              title: row.title,
              titleNe: row.titleNe,
              order: row.lessonNumber,
              source: row.sourceCode,
              verificationStatus: row.verificationStatus,
              sourceType: 'normalized CDC hierarchy',
            })),
            topics: topicResponse.data.map((row) => ({
              _id: row._id || row.topicCode,
              code: row.topicCode,
              lessonCode: row.lessonCode,
              unitCode: row.unitCode,
              curriculumVersion: row.sourceVersion,
              classLevel: String(row.grade),
              subjectCode: row.subjectCode,
              title: row.title,
              titleNe: row.titleNe,
              order: row.topicNumber,
              source: row.sourceCode,
              verificationStatus: row.verificationStatus,
              sourceType: 'normalized CDC hierarchy',
            })),
          };

          if (active) setData(nextData);
        } else {
          const response = await api.get<Data>('/curriculum/reference', {
            params: { classLevel, subjectCode: subjectCode || undefined },
          });
          if (active) setData(response.data);
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        const responseMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
        notifications.show({
          title: 'Could not load curriculum',
          message: responseMessage || message,
          color: 'red',
        });
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadCurriculum();
    return () => {
      active = false;
    };
  }, [classLevel, subjectCode]);

  const lessonsFor = (code: string) => data.lessons.filter((item) => item.unitCode === code);
  const topicsFor = (code: string) => data.topics.filter((item) => item.lessonCode === code);

  return (
    <Stack className="page" gap="lg">
      <Group justify="space-between" align="end">
        <div>
          <Text c="dimmed" size="sm">Academic Management</Text>
          <Title order={2}>Curriculum Library</Title>
          <Text c="dimmed" size="sm">National curriculum reference: class → subject → unit → lesson → topic.</Text>
        </div>
        <Badge variant="light" color="blue">Reference data</Badge>
      </Group>

      <Group grow>
        <Select
          label="Class / Grade"
          value={classLevel}
          onChange={(value) => setClassLevel(value || '10')}
          data={['4', '5', '6', '7', '8', '9', '10'].map((value) => ({
            value,
            label: 'Grade ' + value,
          }))}
        />
        <Select
          label="Subject"
          clearable
          searchable
          value={subjectCode}
          onChange={setSubjectCode}
          data={Object.entries(labels).map(([value, label]) => ({ value, label }))}
        />
      </Group>

      <Alert icon={<IconInfoCircle size={18} />} color="blue" variant="light">
        Grade 10 is loaded from the normalized CDC curriculum collections. Grades 4-9 still use the
        existing reference dataset while their unit, lesson and topic hierarchy is migrated. Topic
        headings marked as curated mappings are not represented as verbatim textbook extracts.
        School-specific additions should remain separate from this national reference.
      </Alert>

      {loading ? (
        <Text c="dimmed">Loading curriculum…</Text>
      ) : data.units.length === 0 ? (
        <Card withBorder>
          <Text fw={600}>No curriculum records found</Text>
          <Text size="sm" c="dimmed">Run the curriculum seed for this grade, then refresh.</Text>
        </Card>
      ) : (
        <Stack gap="sm">
          <Group>
            <Badge>{data.units.length} units</Badge>
            <Badge>{data.lessons.length} lessons</Badge>
            <Badge>{data.topics.length} topics</Badge>
          </Group>

          {data.units.map((unit) => (
            <Card key={unit.code} withBorder radius="md">
              <Group justify="space-between" mb="xs">
                <div>
                  <Text fw={700}>{unit.order}. {unit.title}</Text>
                  {unit.titleNe && unit.titleNe !== unit.title && (
                    <Text size="sm" c="dimmed">{unit.titleNe}</Text>
                  )}
                </div>
                <Badge variant="light">{labels[unit.subjectCode] || unit.subjectCode}</Badge>
              </Group>

              <Accordion variant="separated">
                {lessonsFor(unit.code).map((lesson) => (
                  <Accordion.Item key={lesson.code} value={lesson.code}>
                    <Accordion.Control>
                      <Stack gap={1}>
                        <Text fw={600}>{lesson.title}</Text>
                        {lesson.titleNe && lesson.titleNe !== lesson.title && (
                          <Text size="xs" c="dimmed">{lesson.titleNe}</Text>
                        )}
                      </Stack>
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Stack gap={6}>
                        {topicsFor(lesson.code).map((topic) => (
                          <Group key={topic.code} justify="space-between" wrap="nowrap">
                            <Text size="sm">{topic.title}</Text>
                            <Text size="xs" c="dimmed">
                              {topic.titleNe && topic.titleNe !== topic.title ? topic.titleNe : ''}
                            </Text>
                          </Group>
                        ))}
                        {topicsFor(lesson.code).length === 0 && (
                          <Text size="sm" c="dimmed">No topics recorded.</Text>
                        )}
                      </Stack>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>

              <Text size="xs" c="dimmed">
                Source: {unit.source || 'Not specified'} · {unit.verificationStatus || 'Verification status not specified'}
              </Text>
            </Card>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
