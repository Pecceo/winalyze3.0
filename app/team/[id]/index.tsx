import { Redirect, useLocalSearchParams } from 'expo-router';

export default function TeamIndexRedirect() {
  const { id } = useLocalSearchParams();
  const teamId = Array.isArray(id) ? id[0] : id;

  if (!teamId) {
    return null;
  }

  return <Redirect href={`/team/${teamId}/overview`} />;
}
