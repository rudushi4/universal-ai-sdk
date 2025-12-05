/**
 * Provider utilities and configurations
 */

import { Provider, ProviderConfig, DEFAULT_CONFIGS } from '../types';

export function getProviderConfig(provider: Provider, apiKey: string): ProviderConfig {
  return {
    ...DEFAULT_CONFIGS[provider],
    apiKey
  };
}

export function detectProviderFromURL(url: string): Provider | null {
  const patterns: [RegExp, Provider][] = [
    [/anthropic\.com/, 'anthropic'],
    [/openai\.com/, 'openai'],
    [/generativelanguage\.googleapis\.com/, 'gemini'],
    [/deepseek\.com/, 'deepseek'],
    [/codestral\.mistral\.ai/, 'codestral'],
    [/api\.mistral\.ai/, 'mistral'],
    [/openrouter\.ai/, 'openrouter'],
    [/localhost:11434/, 'ollama']
  ];

  for (const [pattern, provider] of patterns) {
    if (pattern.test(url)) return provider;
  }

  return null;
}

export function detectProviderFromEnv(): Provider | null {
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) return 'gemini';
  if (process.env.OPENAI_API_KEY) return 'openai';
  if (process.env.DEEPSEEK_API_KEY) return 'deepseek';
  if (process.env.MISTRAL_API_KEY) return 'mistral';
  if (process.env.OPENROUTER_API_KEY) return 'openrouter';
  return null;
}

export { DEFAULT_CONFIGS };
