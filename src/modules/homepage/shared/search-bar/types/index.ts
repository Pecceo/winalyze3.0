export interface SearchResult {
  id: string;
  name: string;
  image?: string;
  type: 'team' | 'player' | 'referee';
}
