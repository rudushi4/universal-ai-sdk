# Universal AI SDK

Drop-in replacement for `@anthropic-ai/sdk` that supports multiple AI providers.

## Supported Providers

| Provider | Endpoint | Models |
|----------|----------|--------|
| **Anthropic** | api.anthropic.com | claude-3.5-sonnet, claude-3-opus |
| **Google Gemini** | generativelanguage.googleapis.com | gemini-2.5-flash, gemini-2.5-pro |
| **OpenAI** | api.openai.com | gpt-4o, gpt-4-turbo |
| **DeepSeek** | api.deepseek.com | deepseek-chat, deepseek-reasoner |
| **Codestral** | codestral.mistral.ai | codestral-latest |
| **Mistral** | api.mistral.ai | mistral-large-latest |
| **OpenRouter** | openrouter.ai | Any model |
| **Ollama** | localhost:11434 | Local models |

## Installation

```bash
npm install @anthropic-ai/sdk-universal
```

## Usage

### Basic Usage (Same as @anthropic-ai/sdk)

```typescript
import Anthropic from '@anthropic-ai/sdk-universal';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

const message = await client.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello!' }]
});

console.log(message.content[0].text);
```

### Using with Google Gemini

```typescript
import { UniversalAI } from '@anthropic-ai/sdk-universal';

const client = new UniversalAI({
  provider: 'gemini',
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY
});

const message = await client.messages.create({
  model: 'gemini-2.5-flash',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello!' }]
});
```

### Using with Codestral (Mistral)

```typescript
import { UniversalAI } from '@anthropic-ai/sdk-universal';

const client = new UniversalAI({
  provider: 'codestral',
  apiKey: process.env.MISTRAL_API_KEY
});

const message = await client.messages.create({
  model: 'codestral-latest',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Write a Python function to sort a list' }]
});
```

### Using with DeepSeek

```typescript
import { UniversalAI } from '@anthropic-ai/sdk-universal';

const client = new UniversalAI({
  provider: 'deepseek',
  apiKey: process.env.DEEPSEEK_API_KEY
});

const message = await client.messages.create({
  model: 'deepseek-chat',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello!' }]
});
```

### Custom baseURL

```typescript
import { UniversalAI } from '@anthropic-ai/sdk-universal';

const client = new UniversalAI({
  baseURL: 'https://your-proxy.com/v1',
  apiKey: 'your-api-key'
});
```

### Auto-detection from Environment

The SDK automatically detects the provider based on environment variables:

```bash
# For Gemini
export GOOGLE_GENERATIVE_AI_API_KEY="your-key"

# For OpenAI
export OPENAI_API_KEY="your-key"

# For DeepSeek
export DEEPSEEK_API_KEY="your-key"

# For Mistral/Codestral
export MISTRAL_API_KEY="your-key"
```

```typescript
import { UniversalAI } from '@anthropic-ai/sdk-universal';

// Will auto-detect provider from environment
const client = new UniversalAI();
```

## API Compatibility

This SDK maintains full compatibility with `@anthropic-ai/sdk`:

- `client.messages.create()` - Create a message
- `client.messages.stream()` - Stream a message
- Same request/response format
- Same error types

## Environment Variables

| Variable | Provider |
|----------|----------|
| `ANTHROPIC_API_KEY` | Anthropic |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google Gemini |
| `OPENAI_API_KEY` | OpenAI |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `MISTRAL_API_KEY` | Mistral/Codestral |
| `OPENROUTER_API_KEY` | OpenRouter |

## License

MIT
