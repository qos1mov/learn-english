import {useState, type FormEvent} from 'react';
import {Navigate, useNavigate} from 'react-router';
import {Banner} from '@curialy/ui/Banner';
import {Button} from '@curialy/ui/Button';
import {SegmentedControl, SegmentedControlItem} from '@curialy/ui/SegmentedControl';
import {tracks} from '../content/index';
import type {TrackId} from '../content/types';
import {serverMode} from '../server/index';
import type {AuthResult} from '../server/backend';
import {signInWithEmail, signUpWithEmail} from '../state/auth';
import {useProgress} from '../state/ProgressContext';
import {useLearnerSession} from '../state/session';

type Mode = 'login' | 'signup';

function errorText(r: Extract<AuthResult, {ok: false}>): string {
  switch (r.reason) {
    case 'invalid_credentials':
      return 'Incorrect email or password.';
    case 'email_taken':
      return 'An account with this email already exists. Try logging in.';
    case 'weak_password':
      return 'Password must be at least 6 characters.';
    case 'invalid_email':
      return 'Please enter a valid email address.';
    case 'network':
      return 'Could not reach the server. Check your internet connection.';
    default:
      return r.message || 'Something went wrong. Please try again.';
  }
}

/**
 * #/ — Welcome & authentication screen (Log in or Create account).
 */
export function Home() {
  const session = useLearnerSession();
  const {canSave, ensureLearner, pullFromServer} = useProgress();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [trackId, setTrackId] = useState<TrackId>('g1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offline = serverMode === 'none';

  if (session) return <Navigate to={`/learn/${session.userId}`} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (offline || busy) return;
    setError(null);
    setBusy(true);
    try {
      const r =
        mode === 'signup'
          ? await signUpWithEmail(email, password, displayName, trackId)
          : await signInWithEmail(email, password);
      if (!r.ok) {
        setError(errorText(r));
        return;
      }
      ensureLearner(r.userId, r.trackId);
      await Promise.race([pullFromServer(r.userId), new Promise(res => setTimeout(res, 4000))]);
      navigate(`/learn/${r.userId}`, {replace: true});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-frame">
      <div className="screen home">
        <header className="home-header">
          <img className="home-logo" src="./icon.svg" alt="" width={32} height={32} />
          <span>Learn English</span>
        </header>
        <main className="home-main" id="main">
          <div>
            <h1 className="screen-title">{mode === 'login' ? 'Welcome back!' : 'Create your account'}</h1>
            <p className="home-lead">
              {mode === 'login'
                ? 'Log in to continue your lessons and keep your streak.'
                : 'Pick your learning style and start practising in minutes.'}
            </p>
          </div>

          {offline ? (
            <Banner status="error" title="Not connected to the server" description="This copy of the app was built without the server settings." />
          ) : null}
          {canSave ? null : (
            <p className="save-warning" role="status">
              This browser can't keep a local copy (private mode or full storage). Your progress still goes to the server while you are online.
            </p>
          )}

          <SegmentedControl
            label="Account action"
            value={mode}
            onChange={v => {
              setMode(v as Mode);
              setError(null);
            }}
            layout="fill"
            size="lg"
          >
            <SegmentedControlItem value="login" label="Log in" />
            <SegmentedControlItem value="signup" label="Create account" />
          </SegmentedControl>

          <form className="auth-form" onSubmit={submit}>
            {mode === 'signup' ? (
              <label className="auth-field">
                <span className="auth-label">Your name</span>
                <input
                  className="auth-input"
                  type="text"
                  name="displayName"
                  autoComplete="name"
                  placeholder="e.g. Ali"
                  required
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                />
              </label>
            ) : null}

            <label className="auth-field">
              <span className="auth-label">Email</span>
              <input
                className="auth-input"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </label>

            <label className="auth-field">
              <span className="auth-label">Password</span>
              <input
                className="auth-input"
                type="password"
                name="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="At least 6 characters"
                minLength={6}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </label>

            {mode === 'signup' ? (
              <fieldset className="auth-tracks">
                <legend className="auth-label">Choose your course</legend>
                <div className="track-picker">
                  {tracks.map(t => {
                    const selected = trackId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`track-choice${selected ? ' is-selected' : ''}`}
                        aria-pressed={selected}
                        onClick={() => setTrackId(t.id)}
                      >
                        <span className="track-choice-title">{t.name}</span>
                        <span className="track-choice-desc">{t.description}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            {error ? <Banner status="error" title={error} /> : null}

            <Button
              type="submit"
              label={mode === 'login' ? 'Log in' : 'Start learning'}
              variant="primary"
              size="lg"
              width="100%"
              isLoading={busy}
              isDisabled={offline}
            />
          </form>
        </main>
        <footer className="home-footer">
          <span>Your progress is saved to your account, so you can learn on any device.</span>
        </footer>
      </div>
    </div>
  );
}
