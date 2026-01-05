export interface SearchResult {
  id: string;
  name: string;
  image?: string;
  type: "team" | "player" | "referee";
}

// Default export for route compatibility
export default {};
