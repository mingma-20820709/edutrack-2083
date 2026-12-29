import { useState } from 'react';
import { Button, Grid, Group, Modal, Stack, Text, TextInput, Textarea } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

type Props = { opened: boolean; collection: 'cdc_content_nodes' | 'cdc_learning_outcomes'; onClose: () => void; onCreated: () => void };
const initial = { code: '', title: '', titleNe: '', datasetCode: '', datasetVersion: '', curriculumVersionCode: '', gradeCode: '', subjectCode: '', curriculumSubjectCode: '', parentCode: '', nodeType: 'UNIT', contentNodeCode: '', learningOutcomeType: 'LEARNING_OUTCOME', sourceCodes: '', sourcePage: '', description: '' };

export function CdcDraftCreateModal({ opened, collection, onClose, onCreated }: Props) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof initial, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: Record<string, unknown> = {
      ...form,
      sourceCodes: form.sourceCodes.split(',').map((value) => value.trim()).filter(Boolean),
    };
    if (collection === 'cdc_content_nodes') {
      delete payload.contentNodeCode;
      delete payload.learningOutcomeType;
    } else {
      delete payload.parentCode;
      delete payload.nodeType;
    }
    setSaving(true);
    try {
      await api.post(`/cdc-curriculum/records/${collection}`, payload);
      notifications.show({ title: 'Draft created', message: 'Saved as a draft. It is not published curriculum data.', color: 'green' });
      setForm(initial);
      onCreated();
      onClose();
    } catch (error: any) {
      notifications.show({ title: 'Could not create draft', message: error?.response?.data?.message || error.message, color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title={collection === 'cdc_content_nodes' ? 'Create curriculum content node' : 'Create learning outcome'} size="lg">
      <form onSubmit={submit}>
        <Stack gap="sm">
          <Text size="xs" c="dimmed">Drafts require existing dataset and source records. Saving here does not publish or seed a curriculum version.</Text>
          <TextInput label="Stable code" required value={form.code} onChange={(event) => set('code', event.currentTarget.value)} />
          <TextInput label="Title (English)" value={form.title} onChange={(event) => set('title', event.currentTarget.value)} />
          <TextInput label="Title (Nepali)" value={form.titleNe} onChange={(event) => set('titleNe', event.currentTarget.value)} />
          <Grid>
            <Grid.Col span={6}><TextInput label="Dataset code" required value={form.datasetCode} onChange={(event) => set('datasetCode', event.currentTarget.value)} /></Grid.Col>
            <Grid.Col span={6}><TextInput label="Dataset version" required value={form.datasetVersion} onChange={(event) => set('datasetVersion', event.currentTarget.value)} /></Grid.Col>
          </Grid>
          <TextInput label="Curriculum version code" value={form.curriculumVersionCode} onChange={(event) => set('curriculumVersionCode', event.currentTarget.value)} />
          <Grid>
            <Grid.Col span={6}><TextInput label="Grade / stage code" value={form.gradeCode} onChange={(event) => set('gradeCode', event.currentTarget.value)} /></Grid.Col>
            <Grid.Col span={6}><TextInput label="Subject / learning area code" value={form.subjectCode} onChange={(event) => set('subjectCode', event.currentTarget.value)} /></Grid.Col>
          </Grid>
          {collection === 'cdc_content_nodes' ? (
            <>
              <TextInput label="Node type" required value={form.nodeType} onChange={(event) => set('nodeType', event.currentTarget.value.toUpperCase().replaceAll(' ', '_'))} />
              <TextInput label="Parent node code (optional)" value={form.parentCode} onChange={(event) => set('parentCode', event.currentTarget.value)} />
            </>
          ) : (
            <>
              <TextInput label="Content node code (optional)" value={form.contentNodeCode} onChange={(event) => set('contentNodeCode', event.currentTarget.value)} />
              <TextInput label="Learning outcome type" value={form.learningOutcomeType} onChange={(event) => set('learningOutcomeType', event.currentTarget.value.toUpperCase().replaceAll(' ', '_'))} />
            </>
          )}
          <TextInput label="Curriculum subject code (optional)" value={form.curriculumSubjectCode} onChange={(event) => set('curriculumSubjectCode', event.currentTarget.value)} />
          <TextInput label="Source codes (comma separated)" required value={form.sourceCodes} onChange={(event) => set('sourceCodes', event.currentTarget.value)} />
          <TextInput label="Source page" value={form.sourcePage} onChange={(event) => set('sourcePage', event.currentTarget.value)} />
          <Textarea label="Description / notes" value={form.description} onChange={(event) => set('description', event.currentTarget.value)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Save draft</Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
