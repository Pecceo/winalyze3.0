import { Redirect, useLocalSearchParams } from 'expo-router';

export default function LeagueIndexRedirect() {
  const { id } = useLocalSearchParams();
  const leagueId = Array.isArray(id) ? id[0] : id;

  if (!leagueId) {
    return null;
  }

  return <Redirect href={`/league/${leagueId}/matchday`} />;
}
