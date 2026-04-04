import { Redirect, useLocalSearchParams } from 'expo-router';

import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';

export default function LeagueIndexRedirect() {
  const { id } = useLocalSearchParams();
  const leagueId = Array.isArray(id) ? id[0] : id;

  if (!leagueId) {
    return null;
  }

  if (isHiddenLeagueId(leagueId)) {
    return null;
  }

  return <Redirect href={`/league/${leagueId}/matchday`} />;
}
