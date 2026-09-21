import { Redirect, useLocalSearchParams } from 'expo-router';

import { useMatchContext } from '@/app-lib/match/MatchContext';

export default function MatchIndexRedirect() {
  const { id, returnTo } = useLocalSearchParams();
  const matchId = Array.isArray(id) ? id[0] : id;
  const returnToParam = Array.isArray(returnTo) ? returnTo[0] : returnTo;
  const match = useMatchContext();

  if (!matchId || !match || match.loading) {
    return null;
  }

  if (match.isFinished) {
    const suffix = returnToParam ? `?returnTo=${encodeURIComponent(returnToParam)}` : '';
    return <Redirect href={`/match/${matchId}/events${suffix}`} />;
  }

  const suffix = returnToParam ? `?returnTo=${encodeURIComponent(returnToParam)}` : '';
  return <Redirect href={`/match/${matchId}/compare${suffix}`} />;
}
