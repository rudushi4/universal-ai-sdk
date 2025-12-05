/**
 * Universal AI Client - Drop-in replacement for @anthropic-ai/sdk
 */

import {
  ClientOptions,
  Provider,
  MessageCreateParams,
  MessageResponse,
  MessageStream,
  StreamEvent,
  ContentBlock,
  DEFAULT_CONFIGS
} from './types';
import { APIError, AuthenticationError, RateLimitError } from './errors';
import { transformRequest, transformResponse } from './transformers';

export class UniversalAI {
  private apiKey: string;
  private baseURL: string;
  private provider: Provider;
  private timeout: number;
  private maxRetries: number;
  private defaultHeaders: Record<string, string>;

  public messages: Messages;

  constructor(options: ClientOptions = {}) {
    this.provider = this.detectProvider(options);
    this.apiKey = options.apiKey || this.getEnvApiKey();
    this.baseURL = options.baseURL || DEFAULT_CONFIGS[this.provider].baseURL;
    this.timeout = options.timeout || 600000;
    this.maxRetries = options.maxRetries || 2;
    this.defaultHeaders = options.defaultHeaders || {};

    this.messages = new Messages(this);
  }

  private detectProvider(options: ClientOptions): Provider {
    if (options.provider) return options.provider;
    
    const baseURL = options.baseURL || '';
    
    if (baseURL.includes('anthropic.com')) return 'anthropic';
    if (baseURL.includes('openai.com')) return 'openai';
    if (baseURL.includes('generativelanguage.googleapis.com')) return 'gemini';
    if (baseURL.includes('deepseek.com')) return 'deepseek';
    if (baseURL.includes('codestral.mistral.ai')) return 'codestral';
    if (baseURL.includes('api.mistral.ai')) return 'mistral';
    if (baseURL.includes('openrouter.ai')) return 'openrouter';
    if (baseURL.includes('localhost:11434')) return 'ollama';
    
    // Check environment variables
    if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) return 'gemini';
    if (process.env.OPENAI_API_KEY) return 'openai';
    if (process.env.DEEPSEEK_API_KEY) return 'deepseek';
    if (process.env.MISTRAL_API_KEY) return 'codestral';
    
    return 'anthropic';
  }

  private getEnvApiKey(): string {
    const envKeys: Record<Provider, string[]> = {
      anthropic: ['ANTHROPIC_API_KEY'],
      openai: ['OPENAI_API_KEY'],
      gemini: ['GOOGLE_GENERATIVE_AI_API_KEY', 'GEMINI_API_KEY'],
      deepseek: ['DEEPSEEK_API_KEY'],
      codestral: ['MISTRAL_API_KEY', 'CODESTRAL_API_KEY'],
      mistral: ['MISTRAL_API_KEY'],
      openrouter: ['OPENROUTER_API_KEY'],
      ollama: ['OLLAMA_API_KEY'],
      custom: ['API_KEY']
    };

    for (const key of envKeys[this.provider]) {
      if (process.env[key]) return process.env[key]!;
    }

    return '';
  }

  getProvider(): Provider {
    return this.provider;
  }

  getBaseURL(): string {
    return this.baseURL;
  }

  async request<T>(endpoint: string, body: MessageCreateParams): Promise<T> {
    const url = this.buildURL(endpoint, body.model);
    const headers = this.buildHeaders();
    const transformedBody = transformRequest(this.provider, body);

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(transformedBody),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorBody = await response.text();
          throw this.handleError(response.status, errorBody);
        }

        const data = await response.json();
        return transformResponse(this.provider, data) as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof RateLimitError && attempt < this.maxRetries) {
          await this.delay(Math.pow(2, attempt) * 1000);
          continue;
        }
        throw error;
      }
    }

    throw lastError;
  }

  private buildURL(endpoint: string, model: string): string {
    switch (this.provider) {
      case 'gemini': {
        return `${this.baseURL}/models/${model}:generateContent?key=${this.apiKey}`;
      }
      case 'codestral':
      case 'mistral':
        return `${this.baseURL}/chat/completions`;
      case 'openai':
      case 'deepseek':
      case 'openrouter':
      case 'ollama':
        return `${this.baseURL}/chat/completions`;
      default:
        return `${this.baseURL}${endpoint}`;
    }
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...this.defaultHeaders
    };

    switch (this.provider) {
      case 'anthropic':
        headers['x-api-key'] = this.apiKey;
        headers['anthropic-version'] = '2023-06-01';
        break;
      case 'gemini':
        // API key is in URL for Gemini
        break;
      case 'openai':
      case 'deepseek':
      case 'codestral':
      case 'mistral':
      case 'openrouter':
      case 'ollama':
        headers['Authorization'] = `Bearer ${this.apiKey}`;
        break;
      default:
        headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    return headers;
  }

  private handleError(status: number, body: string): Error {
    let message = body;
    try {
      const parsed = JSON.parse(body);
      message = parsed.error?.message || parsed.message || body;
    } catch {}

    switch (status) {
      case 401:
        return new AuthenticationError(message);
      case 429:
        return new RateLimitError(message);
      default:
        return new APIError(status, message);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

class Messages {
  constructor(private client: UniversalAI) {}

  async create(params: MessageCreateParams): Promise<MessageResponse> {
    if (params.stream) {
      throw new Error('Use stream() for streaming responses');
    }
    return this.client.request<MessageResponse>('/messages', params);
  }

  stream(params: MessageCreateParams): MessageStream {
    return new MessageStreamImpl(this.client, { ...params, stream: true });
  }
}

class MessageStreamImpl implements MessageStream {
  private listeners: Map<string, Function[]> = new Map();
  private finalMessagePromise: Promise<MessageResponse> | null = null;
  private fullText = '';

  constructor(
    private client: UniversalAI,
    private params: MessageCreateParams
  ) {}

  async *[Symbol.asyncIterator](): AsyncIterator<StreamEvent> {
    // Implementation would handle SSE streaming
    // For now, fall back to non-streaming
    const response = await this.client.request<MessageResponse>('/messages', {
      ...this.params,
      stream: false
    });

    const startEvent: StreamEvent = {
      type: 'message_start',
      message: response
    };
    yield startEvent;

    for (let i = 0; i < response.content.length; i++) {
      const block = response.content[i];
      if (block.type === 'text' && block.text) {
        this.fullText += block.text;
        yield {
          type: 'content_block_delta',
          index: i,
          delta: { type: 'text_delta', text: block.text }
        };
      }
    }

    yield {
      type: 'message_stop',
      message: response
    };
  }

  on(event: string, callback: Function): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
    return this;
  }

  async finalMessage(): Promise<MessageResponse> {
    if (!this.finalMessagePromise) {
      this.finalMessagePromise = (async () => {
        let lastMessage: MessageResponse | null = null;
        for await (const event of this) {
          if (event.message) {
            lastMessage = event.message;
          }
        }
        if (!lastMessage) {
          throw new Error('No message received');
        }
        return lastMessage;
      })();
    }
    return this.finalMessagePromise;
  }

  async finalText(): Promise<string> {
    const message = await this.finalMessage();
    return message.content
      .filter((block): block is ContentBlock & { text: string } => 
        block.type === 'text' && typeof block.text === 'string'
      )
      .map(block => block.text)
      .join('');
  }
}

export default UniversalAI;
