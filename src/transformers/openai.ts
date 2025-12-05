/**
 * OpenAI-compatible API transformer
 * Works with: OpenAI, DeepSeek, Codestral, Mistral, OpenRouter, Ollama
 */

import { MessageCreateParams, MessageResponse, ContentBlock } from '../types';

interface OpenAIRequest {
  model: string;
  messages: OpenAIMessage[];
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  stop?: string[];
  stream?: boolean;
  tools?: OpenAITool[];
  tool_choice?: string | { type: string; function?: { name: string } };
}

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: OpenAIToolCall[];
  tool_call_id?: string;
}

interface OpenAITool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface OpenAIToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

interface OpenAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string | null;
      tool_calls?: OpenAIToolCall[];
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

function extractTextContent(content: string | ContentBlock[]): string {
  if (typeof content === 'string') return content;
  return content
    .filter(block => block.type === 'text' && block.text)
    .map(block => block.text!)
    .join('');
}

export function transformOpenAIRequest(params: MessageCreateParams): OpenAIRequest {
  const messages: OpenAIMessage[] = [];

  // Add system message if present
  if (params.system) {
    messages.push({
      role: 'system',
      content: params.system
    });
  }

  // Convert messages
  for (const msg of params.messages) {
    messages.push({
      role: msg.role as OpenAIMessage['role'],
      content: extractTextContent(msg.content)
    });
  }

  const request: OpenAIRequest = {
    model: params.model,
    messages,
    max_tokens: params.max_tokens,
    temperature: params.temperature,
    top_p: params.top_p,
    stop: params.stop_sequences,
    stream: params.stream
  };

  // Convert tools if present
  if (params.tools) {
    request.tools = params.tools.map(tool => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.input_schema
      }
    }));
  }

  // Convert tool_choice
  if (params.tool_choice) {
    if (params.tool_choice.type === 'auto') {
      request.tool_choice = 'auto';
    } else if (params.tool_choice.type === 'any') {
      request.tool_choice = 'required';
    } else if (params.tool_choice.type === 'tool' && params.tool_choice.name) {
      request.tool_choice = {
        type: 'function',
        function: { name: params.tool_choice.name }
      };
    }
  }

  return request;
}

export function transformOpenAIResponse(response: unknown): MessageResponse {
  const openaiResponse = response as OpenAIResponse;
  const choice = openaiResponse.choices?.[0];

  if (!choice) {
    throw new Error('No response from OpenAI-compatible API');
  }

  const content: ContentBlock[] = [];

  // Add text content
  if (choice.message.content) {
    content.push({
      type: 'text',
      text: choice.message.content
    });
  }

  // Convert tool calls
  if (choice.message.tool_calls) {
    for (const toolCall of choice.message.tool_calls) {
      content.push({
        type: 'tool_use',
        id: toolCall.id,
        name: toolCall.function.name,
        input: JSON.parse(toolCall.function.arguments || '{}')
      });
    }
  }

  const stopReasonMap: Record<string, MessageResponse['stop_reason']> = {
    'stop': 'end_turn',
    'length': 'max_tokens',
    'tool_calls': 'tool_use',
    'function_call': 'tool_use'
  };

  return {
    id: openaiResponse.id || `msg-${Date.now()}`,
    type: 'message',
    role: 'assistant',
    content,
    model: openaiResponse.model,
    stop_reason: stopReasonMap[choice.finish_reason] || 'end_turn',
    stop_sequence: null,
    usage: {
      input_tokens: openaiResponse.usage?.prompt_tokens || 0,
      output_tokens: openaiResponse.usage?.completion_tokens || 0
    }
  };
}
