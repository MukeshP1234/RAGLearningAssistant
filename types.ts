
export enum DifficultyLevel {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard'
}

export interface DocumentChunk {
  id: string;
  docId: string;
  text: string;
  metadata: {
    pageNumber?: number;
    fileName: string;
  };
}

export interface AppDocument {
  id: string;
  name: string;
  size: string;
  chunkCount: number;
  uploadedAt: string;
  status: 'Ready' | 'Processing';
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  difficulty: DifficultyLevel;
  lastUpdated: string;
}
