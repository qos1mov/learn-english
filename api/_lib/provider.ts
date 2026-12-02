import {createOllamaProvider} from './ollama';
import type {AiProvider} from './types';

/** The configured provider, or null when OLLAMA_API_KEY is not set (the route answers 503). */
export function providerFromEnv(env: Record<string, string | undefined>, fetchImpl?: typeof fetch): AiProvider | null {
  const apiKey = env.OLLAMA_API_KEY?.trim();
  if (!apiKey) return null;
  return createOllamaProvider({
    apiKey,
    model: env.OLLAMA_MODEL,
    fetchImpl,
    log: msg => console.info(`[ai] ${msg}`),
  });
}
