let shouldRestoreValuebets = false;

export function markWinAiValuebetsReturn(): void {
  shouldRestoreValuebets = true;
}

export function consumeWinAiValuebetsReturn(): boolean {
  const value = shouldRestoreValuebets;
  shouldRestoreValuebets = false;
  return value;
}
