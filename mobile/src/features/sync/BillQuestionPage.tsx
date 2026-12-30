import { useWindowDimensions } from 'react-native';
import { isLargeText } from '@/components/largeText';
import type { BillQuestionData } from '@/hooks/queries/billQuestionData';
import {
  useChooseBillAnswer,
  useChooseVersion,
  type Questions,
} from '@/hooks/queries/useQuestions';
import { useChangeTime } from '@/hooks/useChangeTime';
import { useBack } from '@/hooks/useLeaveAccount';
import { useToday } from '@/hooks/useToday';
import type { Selection } from '@/data/sync/questions';
import { AnswerPage } from './AnswerPage';
import type { AnswerView, Screen } from './answerView';
import { billPage } from './billViews';

function useAnswerScreen(): Screen {
  const { fontScale } = useWindowDimensions();
  const changeTime = useChangeTime();
  return { isLarge: isLargeText(fontScale), timeText: (time) => changeTime(time).text };
}

export function BillQuestionPage({ entry, data }: { entry: BillQuestionData; data: Questions }) {
  const goBack = useBack();
  const today = useToday();
  const screen = useAnswerScreen();
  const choice = useChooseBillAnswer(goBack);
  return <AnswerPage view={billPage(entry, data, today, screen)} choice={choice} />;
}

export function RoutineAmountPage({ view }: { view: (screen: Screen) => AnswerView<Selection> }) {
  const goBack = useBack();
  const screen = useAnswerScreen();
  const choice = useChooseVersion(goBack);
  return <AnswerPage view={view(screen)} choice={choice} />;
}
