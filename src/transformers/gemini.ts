/**
 * Google Gemini API transformer
 * Converts between Anthropic format and Gemini format
 */

import { MessageCreateParams, MessageResponse, ContentBlock } from '../types';

interface GeminiRequest {
  contents: GeminiContent[];
  systemInstruction?: { parts: GeminiPart[] };
  generationConfig?: {
    maxOutputTokens?: number;
    temperature?: number;
    topP?: number;
    topK?: number;
    stopSequences?: string[];
  };
}

interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: GeminiPart[];
      role: string;
    };
    finishReason: string;
  }>;
  usageMetadata?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

function extractTextContent(content: string | ContentBlock[]): string {
  if (typeof content === 'string') return content;
  return content
    .filter(block => block.type === 'text' && block.text)
    .map(block => block.text!)
    .join('');
}

export function transformGeminiRequest(params: MessageCreateParams): GeminiRequest {
  const contents: GeminiContent[] = params.messages.map(msg => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: extractTextContent(msg.content) }]
  }));

  const request: GeminiRequest = {
    contents,
    generationConfig: {
      maxOutputTokens: params.max_tokens,
      temperature: params.temperature,
      topP: params.top_p,
      topK: params.top_k,
      stopSequences: params.stop_sequences
    }
  };

  if (params.system) {
    request.systemInstruction = {
      parts: [{ text: params.system }]
    };
  }

  return request;
}

export function transformGeminiResponse(response: unknown): MessageResponse {
  const geminiResponse = response as GeminiResponse;
  const candidate = geminiResponse.candidates?.[0];
  
  if (!candidate) {
    throw new Error('No response from Gemini');
  }

  const text = candidate.content.parts
    .map(part => part.text || '')
    .join('');

  const content: ContentBlock[] = [{
    type: 'text',
    text
  }];

  const stopReasonMap: Record<string, MessageResponse['stop_reason']> = {
    'STOP': 'end_turn',
    'MAX_TOKENS': 'max_tokens',
    'SAFETY': 'end_turn',
    'RECITATION': 'end_turn'
  };

  return {
    id: `gemini-${Date.now()}`,
    type: 'message',
    role: 'assistant',
    content,
    model: 'gemini',
    stop_reason: stopReasonMap[candidate.finishReason] || 'end_turn',
    stop_sequence: null,
    usage: {
      input_tokens: geminiResponse.usageMetadata?.promptTokenCount || 0,
      output_tokens: geminiResponse.usageMetadata?.candidatesTokenCount || 0
    }
  };
}
