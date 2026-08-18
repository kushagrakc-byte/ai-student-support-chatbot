export interface SourceChunk {
  id: string;
  documentId: string;
  documentName: string;
  fileType: 'pdf' | 'xlsx' | 'xls' | 'seed';
  location: string; // e.g., "Page 3" or "Sheet: Examination Timetable, Row 12"
  content: string;
  score?: number;
  metadata?: {
    category?: string;
    keywords?: string[];
  };
}

export interface DocumentRecord {
  id: string;
  name: string;
  fileType: 'pdf' | 'xlsx' | 'xls' | 'seed';
  size: number;
  uploadedAt: string;
  status: 'ready' | 'processing' | 'error';
  chunkCount: number;
  details?: {
    pageCount?: number;
    sheetNames?: string[];
    topics?: string[];
  };
  errorMessage?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  sources?: SourceChunk[];
  isGrounded?: boolean;
  retrievalSummary?: {
    normalizedQuery: string;
    matchedChunksCount: number;
    topMatchScore?: number;
  };
}

export interface KnowledgeBaseStats {
  totalDocuments: number;
  totalChunks: number;
  categories: { name: string; count: number }[];
  isApiKeyConfigured: boolean;
}
