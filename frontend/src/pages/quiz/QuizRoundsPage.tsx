import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Group, NumberInput, Select, SimpleGrid, Skeleton, Stack, Switch, Text, TextInput, Title } from '@mantine/core';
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

  const load=async()=>{
    setLoading(true);
    try{
      const [roundResponse,quizResponse]=await Promise.all([
        api.get<Round[]>(`/quiz/quizzes/${quizId}/rounds`),
        api.get<{noOfRounds?:number}>(`/quiz/quizzes/${quizId}`),
      ]);
      setRounds(roundResponse.data.map((round)=>({...blankRound(0),...round})));
      setConfiguredLimit(Number(quizResponse.data.noOfRounds||1));
    }catch(error){
      const message=(error as {response?:{data?:{message?:string}}}).response?.data?.message;
      notifications.show({title:'Could not load rounds',message:message||'Check quiz access and try again.',color:'red'});
    }finally{setLoading(false);}
  };
  useEffect(()=>{void load();},[quizId]);

  const update=(index:number,key:keyof Round,value:unknown)=>setRounds(current=>current.map((round,i)=>i===index?{...round,[key]:value}:round));
  const addRound=()=>setRounds(current=>current.length<configuredLimit?[...current,blankRound(current.length)]:current);

  const removeRound=async(index:number)=>{
    const round=rounds[index];
    if(round._id){
      try{await api.delete(`/quiz/quizzes/${quizId}/rounds/${round._id}`);}
      catch(error){const message=(error as {response?:{data?:{message?:string}}}).response?.data?.message;notifications.show({title:'Could not remove round',message:message||'This round may already be active.',color:'red'});return;}
    }
    setRounds(current=>current.filter((_,i)=>i!==index));
  };

  const save=async()=>{
    if(rounds.some(round=>!round.name.trim())){notifications.show({title:'Round name required',message:'Give every round a name.',color:'yellow'});return;}
    if(rounds.length!==configuredLimit){notifications.show({title:'Round count mismatch',message:`Settings allow ${configuredLimit} rounds; configure exactly ${configuredLimit} before saving.`,color:'yellow'});return;}
    setSaving(true);
    try{
      for (const round of rounds) {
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
      markQuizWorkspaceSaved(quizId, 'rounds');\n      notifications.show({title:'Rounds saved',message:`Saved ${rounds.length} round configuration(s).`,color:'green'});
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
      <div><Title order={2}>Round setup</Title><Text c="dimmed" mt={4}>Configure each round’s format, timing, scoring, pass rules and rotation. Save the complete setup together.</Text></div>
      <Badge variant="light">{rounds.length} / {configuredLimit} rounds</Badge>
    </Group>
    <Alert color="blue" title="Round count is controlled by Quiz Settings">Set the total number of rounds in Settings first. This page configures the rules for each round.</Alert>
    {rounds.map((round,index)=><Card key={round._id||`new-${index}`} withBorder radius="lg" p="lg">
      <Stack gap="md">
        <Group justify="space-between"><Title order={4}>Round {index+1}</Title><Group><Badge color={round._id?'green':'blue'} variant="light">{round._id?'Saved':'New'}</Badge><Button size="xs" color="red" variant="subtle" onClick={()=>void removeRound(index)}>Remove</Button></Group></Group>
        <TextInput label="Round name" value={round.name} onChange={event=>update(index,'name',event.currentTarget.value)}/>
        <SimpleGrid cols={{base:1,sm:3}}>
          <Select label="Round format" data={formatOptions} value={round.format} onChange={value=>value&&update(index,'format',value)}/>
          <Select label="Question format" data={questionFormats} value={round.questionFormat} onChange={value=>value&&update(index,'questionFormat',value)}/>
          <Select label="Answer mode" data={answerModes} value={round.answerMode} onChange={value=>value&&update(index,'answerMode',value)}/>
          <NumberInput label="Question time (seconds)" min={1} max={3600} value={round.timeLimitSeconds} onChange={value=>update(index,'timeLimitSeconds',Number(value)||1)}/>
          <NumberInput label="Questions in round" min={0} max={200} value={round.questionCount} onChange={value=>update(index,'questionCount',Number(value)||0)}/>
          <NumberInput label="Correct answer marks" min={0} max={1000} value={round.correctPoints} onChange={value=>update(index,'correctPoints',Number(value)||0)}/>
        </SimpleGrid>
        <Group grow>
          <Switch label="Enable negative marking" checked={round.negativeMarkingEnabled} onChange={event=>update(index,'negativeMarkingEnabled',event.currentTarget.checked)}/>
          <NumberInput label="Wrong answer penalty" min={0} max={1000} disabled={!round.negativeMarkingEnabled} value={round.wrongPenalty} onChange={value=>update(index,'wrongPenalty',Number(value)||0)}/>
        </Group>
        <SimpleGrid cols={{base:1,sm:3}}>
          <Switch label="Allow passing" checked={round.allowPass} onChange={event=>update(index,'allowPass',event.currentTarget.checked)}/>
          <NumberInput label="Pass marks" min={0} max={1000} disabled={!round.allowPass} value={round.passPoints} onChange={value=>update(index,'passPoints',Number(value)||0)}/>
          <NumberInput label="Maximum passes per question" min={0} max={50} disabled={!round.allowPass} value={round.maxPassesPerQuestion} onChange={value=>update(index,'maxPassesPerQuestion',Number(value)||0)}/>
        </SimpleGrid>
        <SimpleGrid cols={{base:1,sm:3}}>
          <Select label="Participant rotation" value={round.rotationType} onChange={value=>value&&update(index,'rotationType',value)} data={[{value:'unidirectional',label:'Unidirectional'},{value:'bidirectional',label:'Bidirectional'}]}/>
          <Switch label="Audience fallback" checked={round.allowAudienceFallback} onChange={event=>update(index,'allowAudienceFallback',event.currentTarget.checked)}/>
          <NumberInput label="Audience answer time (seconds)" min={1} max={3600} disabled={!round.allowAudienceFallback} value={round.audienceAnswerSeconds} onChange={value=>update(index,'audienceAnswerSeconds',Number(value)||1)}/>
          <NumberInput label="Audience marks" min={0} max={1000} disabled={!round.allowAudienceFallback} value={round.audiencePoints} onChange={value=>update(index,'audiencePoints',Number(value)||0)}/>
          <NumberInput label="Qualification marks" min={0} max={10000} value={round.qualificationMarks} onChange={value=>update(index,'qualificationMarks',Number(value)||0)}/>
        </SimpleGrid>
      </Stack>
    </Card>)}
    <Group justify="space-between">
      <Button variant="light" onClick={addRound} disabled={rounds.length>=configuredLimit}>Add round</Button>
      <Button loading={saving} onClick={()=>void save()} disabled={rounds.length===0}>Save all rounds</Button>
    </Group>
  </Stack>;
}
