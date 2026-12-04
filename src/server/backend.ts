import type {TrackId} from '../content/types';

/**
 * What the app needs from the server. Two implementations: Supabase (the live
 * server using Supabase Auth + RLS) and an in-browser fake for development and tests.
 */

export type AuthResult =
  | {ok: true; token: string; userId: string; email: string; displayName: string; trackId: TrackId; expiresAt: string}
  | {ok: false; reason: 'invalid_credentials' | 'email_taken' | 'weak_password' | 'invalid_email' | 'network' | 'unknown'; message?: string};

export interface VersionedDoc {
  doc: unknown;
  version: number;
}

export type SaveResult = {ok: true; version: number} | {ok: false; version: number; doc: unknown};

export interface Backend {
  readonly kind: 'supabase' | 'fake';
  signUp(email: string, password: string, displayName: string, trackId: TrackId): Promise<AuthResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
  logout(token: string): Promise<void>;
  /**
   * The server's own copy of the login, renewed if needed: null when there is none (logged out
   * elsewhere, refresh token revoked). Throws NetworkError when offline. Optional: the fake has none.
   */
  restore?(): Promise<AuthResult | null>;
  /** null when this learner has never saved. */
  getProgress(token: string): Promise<VersionedDoc | null>;
  saveProgress(token: string, doc: unknown, expectedVersion: number): Promise<SaveResult>;
}

/** The token expired or was logged out: log in again. */
export class InvalidSession extends Error {
  constructor() {
    super('invalid_session');
    this.name = 'InvalidSession';
  }
}

/** The server couldn't be reached (offline, timeout). Retry later. */
export class NetworkError extends Error {
  constructor(message = 'network') {
    super(message);
    this.name = 'NetworkError';
  }
}

/** The server said no for another reason. */
export class ServerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ServerError';
  }
}
