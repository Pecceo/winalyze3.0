// League utility functions

/**
 * Renders form dots for team performance visualization
 * @param form - String representing recent form (e.g., "WWDLL")
 * @returns Array of dot configurations
 */
export const getFormDots = (form: string | null) => {
  if (!form) return [];

  const formArray = form.split("").slice(0, 5); // Take last 5 matches

  return formArray.map((result, index) => {
    let dotColor = "#9ca3af"; // Default gray

    if (result === "W")
      dotColor = "#10b981"; // Green for win
    else if (result === "D")
      dotColor = "#f59e0b"; // Yellow for draw
    else if (result === "L") dotColor = "#ef4444"; // Red for loss

    return {
      key: index,
      color: dotColor,
    };
  });
};

/**
 * Formats goal difference with proper sign
 * @param difference - Goal difference number
 * @returns Formatted string with + or - sign
 */
export const formatGoalDifference = (difference: number): string => {
  return difference > 0 ? `+${difference}` : difference.toString();
};

/**
 * Sorts matchdays numerically
 * @param matchdays - Array of matchday strings
 * @returns Sorted array
 */
export const sortMatchdays = (matchdays: string[]): string[] => {
  return matchdays.sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ""));
    const numB = parseInt(b.replace(/\D/g, ""));
    return numA - numB;
  });
};

// Dummy default export to prevent Expo Router from treating this as a route
export default function LeagueUtils() {
  return null;
}
