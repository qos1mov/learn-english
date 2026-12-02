import {useState, type FormEvent} from 'react';
import {Navigate, useNavigate} from 'react-router';
import {Banner} from '@curialy/ui/Banner';
import {Button} from '@curialy/ui/Button';
import {SegmentedControl, SegmentedControlItem} from '@curialy/ui/SegmentedControl';
import {serverMode} from '../server/index';
import type {AuthResult} from '../server/backend';
import {signInWithEmail, signUpWithEmail} from '../state/auth';
import {useProgress} from '../state/ProgressContext';
import {useLearnerSession} from '../state/session';

type Mode = 'login' | 'signup';

function errorText(r: Extract<AuthResult, {ok: false}>): string {
  switch (r.reason) {
    case 'invalid_credentials':
      return 'Email yoki parol noto‘g‘ri.';
    case 'email_taken':
      return 'Bu email bilan hisob allaqachon bor. Kirib ko‘ring.';
    case 'weak_password':
      return 'Parol kamida 6 ta belgidan iborat bo‘lsin.';
    case 'invalid_email':
      return 'To‘g‘ri email manzilini kiriting.';
    case 'network':
      return 'Serverga ulanib bo‘lmadi. Internetni tekshiring.';
    default:
      return r.message || 'Nimadir xato ketdi. Qayta urinib ko‘ring.';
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
          ? await signUpWithEmail(email, password, displayName, 'g1')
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
            <h1 className="screen-title">{mode === 'login' ? 'Xush kelibsiz!' : 'Hisob yaratish'}</h1>
            <p className="home-lead">
              {mode === 'login'
                ? 'Darslaringizni davom ettirish uchun kiring.'
                : 'Hisob yarating va bir necha daqiqada birinchi darsni boshlang.'}
            </p>
          </div>

          {offline ? (
            <Banner status="error" title="Serverga ulanmagan" description="Ilovaning bu nusxasi server sozlamalarisiz yig‘ilgan." />
          ) : null}
          {canSave ? null : (
            <p className="save-warning" role="status">
              Bu brauzer mahalliy nusxani saqlay olmaydi (maxfiy rejim yoki xotira to‘lgan). Internet bor paytda natijalaringiz serverga saqlanadi.
            </p>
          )}

          <SegmentedControl
            label="Hisob amali"
            value={mode}
            onChange={v => {
              setMode(v as Mode);
              setError(null);
            }}
            layout="fill"
            size="lg"
          >
            <SegmentedControlItem value="login" label="Kirish" />
            <SegmentedControlItem value="signup" label="Ro‘yxatdan o‘tish" />
          </SegmentedControl>

          <form className="auth-form" onSubmit={submit}>
            {mode === 'signup' ? (
              <label className="auth-field">
                <span className="auth-label">Ismingiz</span>
                <input
                  className="auth-input"
                  type="text"
                  name="displayName"
                  autoComplete="name"
                  placeholder="masalan, Ali"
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
              <span className="auth-label">Parol</span>
              <input
                className="auth-input"
                type="password"
                name="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="Kamida 6 ta belgi"
                minLength={6}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </label>

            {error ? <Banner status="error" title={error} /> : null}

            <Button
              type="submit"
              label={mode === 'login' ? 'Kirish' : 'O‘qishni boshlash'}
              variant="primary"
              size="lg"
              width="100%"
              isLoading={busy}
              isDisabled={offline}
            />
          </form>
        </main>
        <footer className="home-footer">
          <span>Natijalaringiz hisobingizga saqlanadi, istalgan qurilmada davom ettirishingiz mumkin.</span>
        </footer>
      </div>
    </div>
  );
}
