export enum GameState {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  COMBAT = 'COMBAT',
  GAME_OVER = 'GAME_OVER'
}

export interface InventoryItem {
  name: string;
  description: string;
}

export interface GameContextType {
  hp: number;
  maxHp: number;
  inventory: InventoryItem[];
  currentQuest: string;
  history: string[]; // Summary of the story so far
  location: string;
  turnCount: number;
  imageSize: '1K' | '2K' | '4K';
  setImageSize: (size: '1K' | '2K' | '4K') => void;
}

export interface StoryResponse {
  narrative: string;
  choices: string[];
  inventoryUpdate?: {
    add?: InventoryItem[];
    remove?: string[];
  };
  hpChange?: number;
  questUpdate?: string;
  locationUpdate?: string;
  isCombat?: boolean;
  enemyName?: string;
  enemyHp?: number;
  isGameOver?: boolean;
}

export interface User {
  username: string;
  saves: SavedGame[];
}

export interface SavedGame {
  id: string;
  date: string;
  summary: string;
  context: GameContextType;
}
