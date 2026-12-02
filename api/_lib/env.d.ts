/** The only Node global the API code uses (Vercel provides it at runtime). Local type, so @types/node is not needed. */
declare const process: {env: Record<string, string | undefined>};
