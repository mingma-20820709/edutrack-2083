import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Checkbox, Group, NumberInput, Select, SimpleGrid, Skeleton, Stack, Switch, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useParams } from 'react-router-dom';
import api from '../../lib/api';
import { markQuizWorkspaceSaved } from '../../lib/quizWorkspace';

type Round = {
  _id?: string; name: string; format: string; questionFormat: string; answerMode: string;
  timeLimitSeconds: number; correctPoints: number; wrongPenalty: number; negativeMarkingEnabled: boolean;
  allowPass: boolean; passPoints: number; maxPassesPerQuestion: number; rotationType: string;
  allowAudienceFallback: boolean; audienceAnswerSeconds: number; audiencePoints: number;
  questionCount: number; qualificationMarks: number; questionCategoryMode: string;
};

const blankRound = (index: number): Round => ({
  name: `Round ${index + 1}`, format: 'standard_qa', questionFormat: 'mixed', answerMode: 'direct',
  timeLimitSeconds: 30, correctPoints: 10, wrongPenalty: 0, negativeMarkingEnabled: false,
  allowPass: false, passPoints: 5, maxPassesPerQuestion: 0, rotationType: 'unidirectional',
  allowAudienceFallback: false, audienceAnswerSeconds: 20, audiencePoints: 0,
  questionCount: 10, qualificationMarks: 0, questionCategoryMode: 'mixed',
});

const formatOptions = [
  ['standard_qa','Standard Q&A'],['direct_answer','Direct answer'],['mcq','Multiple choice'],['written','Written'],['true_false','True / False'],['one_word','One word'],['buzzer','Buzzer'],['rapid_fire','Rapid fire'],['picture','Picture round'],['audio','Audio round'],['video','Video round'],['pass','Pass / bounce back'],['head_to_head','Head to head'],['sudden_death','Sudden death'],
].map(([value,label])=>({value,label}));
const questionFormats=['mixed','mcq','single_choice','true_false','fill_blank','short_answer','written','matching','multiple_select','numerical','image','audio','video','puzzle'].map(value=>({value,label:value.replaceAll('_',' ')}));
const answerModes=['direct','direct_answer','mcq_selection','oral_direct','written','buzzer','early_buzzer','written_submission','simultaneous','rapid_fire','relay','captain_only','team_consensus','audience_vote'].map(value=>({value,label:value.replaceAll('_',' ')}));

export function QuizRoundsPage() {
  const { quizId = '' } = useParams();
  const [rounds,setRounds]=useState<Round[]>([]);
  const [configuredLimit,setConfiguredLimit]=useState(1);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [selectedRounds,setSelectedRounds]=useState<number[]>([]);
  const [editingRound,setEditingRound]=useState<number|null>(null);

  const load=async()=>{
    setLoading(true);
    try{
      const [roundResponse,quizResponse]=await Promise.all([
        api.get<Round[]>(`/quiz/quizzes/${quizId}/rounds`),
        api.get<{noOfRounds?:number}>(`/quiz/quizzes/${quizId}`),
      ]);
      const limit=Math.max(1,Number(quizResponse.data.noOfRounds||1));
      const existing=roundResponse.data.slice(0,limit).map((round,index)=>({...blankRound(index),...round}));
      const complete=Array.from({length:limit},(_,index)=>existing[index]||blankRound(index));
      setRounds(complete);
      setConfiguredLimit(limit);
      setSelectedRounds(complete.map((_,index)=>index));
      setEditingRound(null);
    }catch(error){
      const message=(error as {response?:{data?:{message?:string}}}).response?.data?.message;
      notifications.show({title:'Could not load rounds',message:message||'Check quiz access and try again.',color:'red'});
    }finally{setLoading(false);}
  };
  useEffect(()=>{void load();},[quizId]);

  const update=(index:number,key:keyof Round,value:unknown)=>setRounds(current=>current.map((round,i)=>i===index?{...round,[key]:value}:round));
  const toggleRound=(index:number,checked:boolean)=>setSelectedRounds(current=>checked?[...new Set([...current,index])]:current.filter(item=>item!==index));

  const removeRound=async(index:number)=>{
    const round=rounds[index];
    if(round._id){
      try{await api.delete(`/quiz/quizzes/${quizId}/rounds/${round._id}`);}
      catch(error){const message=(error as {response?:{data?:{message?:string}}}).response?.data?.message;notifications.show({title:'Could not remove round',message:message||'This round may already be active.',color:'red'});return;}
    }
    setRounds(current=>current.map((item,i)=>i===index?blankRound(index):item));
    setEditingRound(index);
  };

  const save=async()=>{
    if(rounds.some(round=>!round.name.trim())){notifications.show({title:'Round name required',message:'Give every round a name.',color:'yellow'});return;}
    const roundsToSave=selectedRounds.length?rounds.filter((_,index)=>selectedRounds.includes(index)):rounds;
    if(rounds.length!==configuredLimit){notifications.show({title:'Round count mismatch',message:`Settings allow ${configuredLimit} rounds; configure exactly ${configuredLimit} before saving.`,color:'yellow'});return;}
    setSaving(true);
    try{
      for (const round of roundsToSave) {
        // Build an explicit DTO payload. The loaded API document also contains
        // database-managed fields (programmeQuizId, order, reserve snapshots,
        // schoolId, timestamps and __v), which must never be sent back as input.
        const payload = {
          name: round.name,
          format: round.format,
          questionFormat: round.questionFormat,
          answerMode: round.answerMode,
          questionCategoryMode: round.questionCategoryMode,
          timeLimitSeconds: round.timeLimitSeconds,
          correctPoints: round.correctPoints,
          wrongPenalty: round.wrongPenalty,
          negativeMarkingEnabled: round.negativeMarkingEnabled,
          allowPass: round.allowPass,
          passPoints: round.passPoints,
          maxPassesPerQuestion: round.maxPassesPerQuestion,
          rotationType: round.rotationType,
          allowAudienceFallback: round.allowAudienceFallback,
          audienceAnswerSeconds: round.audienceAnswerSeconds,
          audiencePoints: round.audiencePoints,
          questionCount: round.questionCount,
          qualificationMarks: round.qualificationMarks,
        };
        if (round._id) {
          await api.patch(`/quiz/quizzes/${quizId}/rounds/${round._id}`, payload);
        } else {
          await api.post(`/quiz/quizzes/${quizId}/rounds`, payload);
        }
      }
      markQuizWorkspaceSaved(quizId);
      notifications.show({title:'Rounds saved',message:`Saved ${roundsToSave.length} round configuration(s).`,color:'green'});
      await load();
    }catch(error){
      const message=(error as {response?:{data?:{message?:string|string[]}}}).response?.data?.message;
      notifications.show({title:'Some rounds could not be saved',message:Array.isArray(message)?message.join(', '):message||'Review the round settings. Existing successful saves may already be applied.',color:'red'});
      await load();
    }finally{setSaving(false);}
  };

  if(loading)return <Stack><Skeleton height={40}/><Skeleton height={220}/><Skeleton height={220}/></Stack>;
  return <Stack gap="lg">
    <Group justify="space-between" align="flex-start">
      <div><Title order={2}>Round setup</Title><Text c="dimmed" mt={4}>All rounds are listed together. Select rounds to save, or edit one round at a time.</Text></div>
      <Badge variant="light">{rounds.length} / {configuredLimit} rounds</Badge>
    </Group>
    <Alert color="blue" title="Round count follows Quiz Settings">The round list is generated from the number of rounds configured in Settings. To change the total, return to Quiz Settings.</Alert>
    <Group justify="space-between">
      <Checkbox label="Select all rounds" checked={selectedRounds.length===rounds.length} indeterminate={selectedRounds.length>0&&selectedRounds.length<rounds.length} onChange={event=>setSelectedRounds(event.currentTarget.checked?rounds.map((_,index)=>index):[])}/>
      <Text size="sm" c="dimmed">{selectedRounds.length} selected</Text>
    </Group>
    <SimpleGrid cols={{base:1,sm:2,lg:3}}>
      {rounds.map((round,index)=><Card key={round._id||`round-${index}`} withBorder radius="lg" p="md" style={{borderColor:editingRound===index?'var(--mantine-color-blue-5)':undefined}}>
        <Stack gap="xs">
          <Group justify="space-between" align="center">
            <Checkbox checked={selectedRounds.includes(index)} onChange={event=>toggleRound(index,event.currentTarget.checked)} aria-label={`Select round ${index+1}`}/>
            <Badge color={round._id?'green':'blue'} variant="light">{round._id?'Saved':'Not saved'}</Badge>
          </Group>
          <Title order={4}>Round {index+1}</Title>
          <Text fw={600}>{round.name || `Round ${index+1}`}</Text>
          <Text size="sm" c="dimmed">{formatOptions.find(option=>option.value===round.format)?.label || round.format}</Text>
          <Text size="xs" c="dimmed">{round.questionCount} questions · {round.timeLimitSeconds}s each · {round.correctPoints} marks</Text>
          <Button variant={editingRound===index?'light':'default'} onClick={()=>setEditingRound(editingRound===index?null:index)}>{editingRound===index?'Close editor':'Edit this round'}</Button>
        </Stack>
      </Card>)}
    </SimpleGrid>
    {editingRound!==null && rounds[editingRound] && <Card withBorder radius="lg" p="lg">
      {(() => { const index=editingRound; const round=rounds[index]; return <Stack gap="md">
        <Group justify="space-between"><div><Title order={3}>Edit Round {index+1}</Title><Text size="sm" c="dimmed">Changes here apply only to this round.</Text></div><Button variant="subtle" onClick={()=>setEditingRound(null)}>Close</Button></Group>
        <TextInput label="Round name" value={round.name} onChange={event=>update(index,'name',event.currentTarget.value)}/>
        <SimpleGrid cols={{base:1,sm:3}}>
          <Select label="Round format" data={formatOptions} value={round.format} onChange={value=>value&&update(index,'format',value)}/>
          <Select label="Question format" data={questionFormats} value={round.questionFormat} onChange={value=>value&&update(index,'questionFormat',value)}/>
          <Select label="Answer mode" data={answerModes} value={round.answerMode} onChange={value=>value&&update(index,'answerMode',value)}/>
          <NumberInput label="Question time (seconds)" min={1} max={3600} value={round.timeLimitSeconds} onChange={value=>update(index,'timeLimitSeconds',Number(value)||1)}/>
          <NumberInput label="Questions in round" min={0} max={200} value={round.questionCount} onChange={value=>update(index,'questionCount',Number(value)||0)}/>
          <NumberInput label="Correct answer marks" min={0} max={1000} value={round.correctPoints} onChange={value=>update(index,'correctPoints',Number(value)||0)}/>
        </SimpleGrid>
        <Group grow><Switch label="Enable negative marking" checked={round.negativeMarkingEnabled} onChange={event=>update(index,'negativeMarkingEnabled',event.currentTarget.checked)}/><NumberInput label="Wrong answer penalty" min={0} max={1000} disabled={!round.negativeMarkingEnabled} value={round.wrongPenalty} onChange={value=>update(index,'wrongPenalty',Number(value)||0)}/></Group>
        <SimpleGrid cols={{base:1,sm:3}}>
          <Switch label="Allow passing" checked={round.allowPass} onChange={event=>update(index,'allowPass',event.currentTarget.checked)}/>
          <NumberInput label="Pass marks" min={0} max={1000} disabled={!round.allowPass} value={round.passPoints} onChange={value=>update(index,'passPoints',Number(value)||0)}/>
          <NumberInput label="Maximum passes per question" min={0} max={50} disabled={!round.allowPass} value={round.maxPassesPerQuestion} onChange={value=>update(index,'maxPassesPerQuestion',Number(value)||0)}/>
          <Select label="Participant rotation" value={round.rotationType} onChange={value=>value&&update(index,'rotationType',value)} data={[{value:'unidirectional',label:'Unidirectional'},{value:'bidirectional',label:'Bidirectional'}]}/>
          <Switch label="Audience fallback" checked={round.allowAudienceFallback} onChange={event=>update(index,'allowAudienceFallback',event.currentTarget.checked)}/>
          <NumberInput label="Audience answer time (seconds)" min={1} max={3600} disabled={!round.allowAudienceFallback} value={round.audienceAnswerSeconds} onChange={value=>update(index,'audienceAnswerSeconds',Number(value)||1)}/>
          <NumberInput label="Audience marks" min={0} max={1000} disabled={!round.allowAudienceFallback} value={round.audiencePoints} onChange={value=>update(index,'audiencePoints',Number(value)||0)}/>
          <NumberInput label="Qualification marks" min={0} max={10000} value={round.qualificationMarks} onChange={value=>update(index,'qualificationMarks',Number(value)||0)/>
        </SimpleGrid>
        <Group justify="flex-end"><Button loading={saving} onClick={()=>{setSelectedRounds([index]);void save();}}>Save this round</Button></Group>
      </Stack>; })()}
    </Card>}
    <Group justify="flex-end"><Button loading={saving} onClick={()=>void save()} disabled={rounds.length===0}>Save {selectedRounds.length===rounds.length?'all rounds':selectedRounds.length?'selected rounds':'all rounds'}</Button></Group>
  </Stack>;
}
