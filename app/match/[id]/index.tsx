import { Redirect, useLocalSearchParams } from 'expo-router';

import { useMatchContext } from '@/app-lib/match/MatchContext';

export default function MatchIndexRedirect() {
  const { id } = useLocalSearchParams();
  const matchId = Array.isArray(id) ? id[0] : id;
  const match = useMatchContext();

  if (!matchId || !match || match.loading) {
    return null;
  }

  if (match.isFinished) {
    return <Redirect href={`/match/${matchId}/events`} />;
  }

  return <Redirect href={`/match/${matchId}/compare`} />;
}
