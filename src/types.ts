/**
 * Types compatible with @anthropic-ai/sdk
 */

export type Provider = 'anthropic' | 'openai' | 'gemini' | 'deepseek' | 'codestral' | 'mistral' | 'openrouter' | 'ollama' | 'custom';

export interface ClientOptions {
  apiKey?: string;
  baseURL?: string;
  provider?: Provider;
  timeout?: number;
  maxRetries?: number;
  defaultHeaders?: Record<string, string>;
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string | ContentBlock[];
}

export interface ContentBlock {
  type: 'text' | 'image' | 'tool_use' | 'tool_result';
  text?: string;
  source?: ImageSource;
  id?: string;
  name?: string;
  input?: unknown;
  tool_use_id?: string;
  content?: string;
}

export interface ImageSource {
  type: 'base64' | 'url';
  media_type: string;
  data?: string;
  url?: string;
}

export interface MessageCreateParams {
  model: string;
  messages: Message[];
  max_tokens: number;
  system?: string;
  temperature?: number;
  top_p?: number;
  top_k?: number;
  stop_sequences?: string[];
  stream?: boolean;
  tools?: Tool[];
  tool_choice?: ToolChoice;
  metadata?: Record<string, string>;
}

export interface Tool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface ToolChoice {
  type: 'auto' | 'any' | 'tool';
  name?: string;
}

export interface MessageResponse {
  id: string;
  type: 'message';
  role: 'assistant';
  content: ContentBlock[];
  model: string;
  stop_reason: 'end_turn' | 'max_tokens' | 'stop_sequence' | 'tool_use' | null;
  stop_sequence: string | null;
  usage: Usage;
}

export interface Usage {
  input_tokens: number;
  output_tokens: number;
}

export interface StreamEvent {
  type: string;
  message?: MessageResponse;
  index?: number;
  content_block?: ContentBlock;
  delta?: Delta;
  usage?: Usage;
}

export interface Delta {
  type: string;
  text?: string;
  partial_json?: string;
}

export interface MessageStream {
  [Symbol.asyncIterator](): AsyncIterator<StreamEvent>;
  on(event: 'text', callback: (text: string) => void): this;
  on(event: 'message', callback: (message: MessageResponse) => void): this;
  on(event: 'error', callback: (error: Error) => void): this;
  finalMessage(): Promise<MessageResponse>;
  finalText(): Promise<string>;
}

// Provider-specific configs
export interface ProviderConfig {
  name: Provider;
  baseURL: string;
  apiKey: string;
  models?: string[];
  headers?: Record<string, string>;
}

export const DEFAULT_CONFIGS: Record<Provider, Omit<ProviderConfig, 'apiKey'>> = {
  anthropic: {
    name: 'anthropic',
    baseURL: 'https://api.anthropic.com/v1',
    models: ['claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-haiku-20240307']
  },
  openai: {
    name: 'openai',
    baseURL: 'https://api.openai.com/v1',
    models: ['gpt-4o', 'gpt-4-turbo', 'gpt-4o-mini', 'gpt-3.5-turbo']
  },
  gemini: {
    name: 'gemini',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']
  },
  deepseek: {
    name: 'deepseek',
    baseURL: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-coder', 'deepseek-reasoner']
  },
  codestral: {
    name: 'codestral',
    baseURL: 'https://codestral.mistral.ai/v1',
    models: ['codestral-latest', 'codestral-2501']
  },
  mistral: {
    name: 'mistral',
    baseURL: 'https://api.mistral.ai/v1',
    models: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest']
  },
  openrouter: {
    name: 'openrouter',
    baseURL: 'https://openrouter.ai/api/v1',
    models: ['anthropic/claude-3.5-sonnet', 'openai/gpt-4o', 'google/gemini-pro-1.5']
  },
  ollama: {
    name: 'ollama',
    baseURL: 'http://localhost:11434/v1',
    models: ['llama3.2', 'codellama', 'mistral']
  },
  custom: {
    name: 'custom',
    baseURL: '',
    models: []
  }
};
