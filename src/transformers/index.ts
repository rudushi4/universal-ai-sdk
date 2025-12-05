/**
 * Request/Response transformers for different providers
 */

import { Provider, MessageCreateParams, MessageResponse, ContentBlock } from '../types';
import { transformGeminiRequest, transformGeminiResponse } from './gemini';
import { transformOpenAIRequest, transformOpenAIResponse } from './openai';

export function transformRequest(provider: Provider, params: MessageCreateParams): unknown {
  switch (provider) {
    case 'gemini':
      return transformGeminiRequest(params);
    case 'openai':
    case 'deepseek':
    case 'codestral':
    case 'mistral':
    case 'openrouter':
    case 'ollama':
      return transformOpenAIRequest(params);
    case 'anthropic':
    default:
      return params;
  }
}

export function transformResponse(provider: Provider, response: unknown): MessageResponse {
  switch (provider) {
    case 'gemini':
      return transformGeminiResponse(response);
    case 'openai':
    case 'deepseek':
    case 'codestral':
    case 'mistral':
    case 'openrouter':
    case 'ollama':
      return transformOpenAIResponse(response);
    case 'anthropic':
    default:
      return response as MessageResponse;
  }
}

export function extractTextContent(content: string | ContentBlock[]): string {
  if (typeof content === 'string') return content;
  return content
    .filter(block => block.type === 'text' && block.text)
    .map(block => block.text!)
    .join('');
}
