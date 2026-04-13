// Helper function to format player name (abbreviate first name)
export const formatPlayerName = (fullName: string | null | undefined): string => {
  if (!fullName) return '';

  const nameParts = fullName.split(' ');
  if (nameParts.length === 1) return fullName;

  const firstName = nameParts[0];
  const restOfName = nameParts.slice(1).join(' ');

  return `${firstName.charAt(0)}. ${restOfName}`;
};

// Helper function to format date
export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

// Helper function to format time
export const formatTime = (dateString: string | null | undefined): string => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Helper function to get match result indicator
export const getMatchResult = (
  match: {
    status?: string | null;
    home_team_id?: number | null;
    score_home?: number | null;
    score_away?: number | null;
  },
  teamId: string,
): { result: string; color: string; bgColor: string } | null => {
  if (match.status !== 'FT') return null;

  const isHome = match.home_team_id === parseInt(teamId);
  const teamScore = isHome ? match.score_home : match.score_away;
  const opponentScore = isHome ? match.score_away : match.score_home;
  if (teamScore === null || teamScore === undefined) return null;
  if (opponentScore === null || opponentScore === undefined) return null;

  if (teamScore > opponentScore) {
    return { result: 'V', color: '#10b981', bgColor: '#d1fae5' }; // Win - Green
  } else if (teamScore < opponentScore) {
    return { result: 'S', color: '#ef4444', bgColor: '#fee2e2' }; // Loss - Red
  } else {
    return { result: 'P', color: '#f59e0b', bgColor: '#fef3c7' }; // Draw - Yellow
  }
};

// Dummy default export to prevent Expo Router from treating this as a route
export default function TeamUtils() {
  return null;
}
