import { useEffect, useState } from 'react';
import { Badge, Button, Card, Group, NumberInput, Select, SimpleGrid, Skeleton, Stack, Switch, Text, TextInput, Title } from '@mantine/core';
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
  const [activeRound,setActiveRound]=useState<string>('0');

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
      setActiveRound(current => Number(current) < limit ? current : '0');
    }catch(error){
      const message=(error as {response?:{data?:{message?:string}}}).response?.data?.message;
      notifications.show({title:'Could not load rounds',message:message||'Check quiz access and try again.',color:'red'});
    }finally{setLoading(false);}
  };
  useEffect(()=>{void load();},[quizId]);

  const update=(index:number,key:keyof Round,value:unknown)=>setRounds(current=>current.map((round,i)=>i===index?{...round,[key]:value}:round));

  const save=async(indices?:number[])=>{
    if(rounds.some(round=>!round.name.trim())){notifications.show({title:'Round name required',message:'Give every round a name.',color:'yellow'});return;}
    const targetIndices=indices ?? [Number(activeRound)];
    const roundsToSave=rounds.filter((_,index)=>targetIndices.includes(index));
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
  const activeIndex = Math.min(Math.max(0, Number(activeRound) || 0), Math.max(0, rounds.length - 1));
  const active = rounds[activeIndex];
  const roundNameOptions = formatOptions;
  return <Stack gap="lg">
    <Group justify="space-between" align="flex-start">
      <div><Title order={2}>Round setup</Title><Text c="dimmed" mt={4}>Choose a round type for each round below. The number of selection fields follows Quiz Settings. Select any round to edit its detailed settings.</Text></div>
      <Badge variant="light">{rounds.length} rounds configured</Badge>
    </Group>
    <Card withBorder radius="lg" p="md">
      <Stack gap="md">
        <Text fw={600}>Select round types</Text>
        <Text size="sm" c="dimmed">Each selection field represents one round. Choose its type, then select the round to configure marks, timing and other rules.</Text>
        <SimpleGrid cols={{base:1,sm:2,lg:3}}>
          {rounds.map((round,index)=><Select
            key={round._id || `round-select-${index}`}
            label={`Round ${index+1}`}
            description={round._id ? 'Saved configuration' : 'Not saved yet'}
            searchable
            data={roundNameOptions}
            value={round.format}
            onChange={value=>{
              if(!value)return;
              const option=roundNameOptions.find(item=>item.value===value);
              update(index,'format',value);
              if(option && (!round.name || round.name===`Round ${index+1}`)) update(index,'name',option.label);
              setActiveRound(String(index));
            }}
          />)}
        </SimpleGrid>
        <Select
          label="Choose round to edit"
          data={rounds.map((round,index)=>({value:String(index),label:round.name || `Round ${index+1}`}))}
          value={activeRound}
          onChange={value=>value!==null&&setActiveRound(value)}
          allowDeselect={false}
        />
        {active && <Group justify="space-between">
          <div><Text fw={600}>{active.name || `Round ${activeIndex+1}`}</Text><Text size="xs" c="dimmed">{active.questionCount} questions · {active.timeLimitSeconds}s each · {active.correctPoints} marks</Text></div>
          <Badge color={active._id?'green':'orange'} variant="light">{active._id?'Saved':'Not saved yet'}</Badge>
        </Group>}
      </Stack>
    </Card>
    {active && <Card withBorder radius="lg" p="lg">
      <Stack gap="md">
        <Group justify="space-between"><div><Title order={3}>Edit Round {activeIndex+1}</Title><Text size="sm" c="dimmed">Only the selected round is shown and edited.</Text></div><Badge color="blue" variant="light">Round {activeIndex+1} of {configuredLimit}</Badge></Group>
        <TextInput label="Round name" value={active.name} onChange={event=>update(activeIndex,'name',event.currentTarget.value)}/>
        <SimpleGrid cols={{base:1,sm:3}}>
          <Select label="Round format" data={formatOptions} value={active.format} onChange={value=>value&&update(activeIndex,'format',value)}/>
          <Select label="Question format" data={questionFormats} value={active.questionFormat} onChange={value=>value&&update(activeIndex,'questionFormat',value)}/>
          <Select label="Answer mode" data={answerModes} value={active.answerMode} onChange={value=>value&&update(activeIndex,'answerMode',value)}/>
          <NumberInput label="Question time (seconds)" min={1} max={3600} value={active.timeLimitSeconds} onChange={value=>update(activeIndex,'timeLimitSeconds',Number(value)||1)}/>
          <NumberInput label="Questions in round" min={0} max={200} value={active.questionCount} onChange={value=>update(activeIndex,'questionCount',Number(value)||0)}/>
          <NumberInput label="Correct answer marks" min={0} max={1000} value={active.correctPoints} onChange={value=>update(activeIndex,'correctPoints',Number(value)||0)}/>
        </SimpleGrid>
        <Group grow><Switch label="Enable negative marking" checked={active.negativeMarkingEnabled} onChange={event=>update(activeIndex,'negativeMarkingEnabled',event.currentTarget.checked)}/><NumberInput label="Wrong answer penalty" min={0} max={1000} disabled={!active.negativeMarkingEnabled} value={active.wrongPenalty} onChange={value=>update(activeIndex,'wrongPenalty',Number(value)||0)}/></Group>
        <SimpleGrid cols={{base:1,sm:3}}>
          <Switch label="Allow passing" checked={active.allowPass} onChange={event=>update(activeIndex,'allowPass',event.currentTarget.checked)}/>
          <NumberInput label="Pass marks" min={0} max={1000} disabled={!active.allowPass} value={active.passPoints} onChange={value=>update(activeIndex,'passPoints',Number(value)||0)}/>
          <NumberInput label="Maximum passes per question" min={0} max={50} disabled={!active.allowPass} value={active.maxPassesPerQuestion} onChange={value=>update(activeIndex,'maxPassesPerQuestion',Number(value)||0)}/>
          <Select label="Participant rotation" value={active.rotationType} onChange={value=>value&&update(activeIndex,'rotationType',value)} data={[{value:'unidirectional',label:'Unidirectional'},{value:'bidirectional',label:'Bidirectional'}]}/>
          <Switch label="Audience fallback" checked={active.allowAudienceFallback} onChange={event=>update(activeIndex,'allowAudienceFallback',event.currentTarget.checked)}/>
          <NumberInput label="Audience answer time (seconds)" min={1} max={3600} disabled={!active.allowAudienceFallback} value={active.audienceAnswerSeconds} onChange={value=>update(activeIndex,'audienceAnswerSeconds',Number(value)||1)}/>
          <NumberInput label="Audience marks" min={0} max={1000} disabled={!active.allowAudienceFallback} value={active.audiencePoints} onChange={value=>update(activeIndex,'audiencePoints',Number(value)||0)}/>
          <NumberInput label="Qualification marks" min={0} max={10000} value={active.qualificationMarks} onChange={value=>update(activeIndex,'qualificationMarks',Number(value)||0)}/>
        </SimpleGrid>
        <Group justify="flex-end">
          <Button loading={saving} onClick={()=>void save([activeIndex])}>Save Round {activeIndex+1}</Button>
        </Group>
      </Stack>
    </Card>}
  </Stack>;
}
