import { Redirect, useLocalSearchParams } from 'expo-router';

export default function TeamIndexRedirect() {
  const { id, leagueId, seasonId } = useLocalSearchParams();
  const teamId = Array.isArray(id) ? id[0] : id;

  if (!teamId) {
    return null;
  }

  return (
    <Redirect
      href={{
        pathname: '/team/[id]/overview',
        params: {
          id: teamId,
          ...(leagueId !== undefined ? { leagueId } : {}),
          ...(seasonId !== undefined ? { seasonId } : {}),
        },
      }}
    />
  );
}
