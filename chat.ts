export type AssistantMode = 'chat' | 'translate' | 'learn' | 'code';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  data: string; // base64 without data: prefix
  previewUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  attachments?: Attachment[];
  isError?: boolean;
}

export type TranslationStyle = 'natural' | 'literary' | 'detailed';

export interface TranslationConfig {
  sourceLang: string;
  targetLang: string;
  style: TranslationStyle;
}

export interface Conversation {
  id: string;
  title: string;
  mode: AssistantMode;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  translationConfig?: TranslationConfig;
}
