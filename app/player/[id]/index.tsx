import { Redirect, useLocalSearchParams } from 'expo-router';

export default function PlayerIndexRedirect() {
  const { id } = useLocalSearchParams();
  const playerId = Array.isArray(id) ? id[0] : id;

  if (!playerId) {
    return null;
  }

  return <Redirect href={`/player/${playerId}/synopsis`} />;
}
