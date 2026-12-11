const SMALL_SCREEN_MAX_WIDTH = 959.98;

export function isSmallScreen(width?: number): boolean {
  if (width !== undefined) {
    return width <= SMALL_SCREEN_MAX_WIDTH;
  }

  const query = `(max-width: ${SMALL_SCREEN_MAX_WIDTH}px)`;
  const matchesSmallScreen = window.matchMedia(query).matches;
  return matchesSmallScreen;
}
