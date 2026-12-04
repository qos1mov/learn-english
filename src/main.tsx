import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './index.css';
import {loadRelease} from './content/repo';
import {loadManifest} from './lib/speech';
import {applyColorMode} from './state/colorMode';

// Light / dark before the first paint, so a dark-mode learner doesn't see a white flash.
applyColorMode();

// The list of natural voice clips: small, fetched once at start.
void loadManifest();

const root = createRoot(document.getElementById('root')!);

/** Long enough for the splash to read as intentional, short enough not to slow a warm start. */
const SPLASH_MIN_MS = 900;

/** Fades out the splash screen from index.html once the first real screen is on the page. */
function hideSplash() {
  const splash = document.getElementById('splash');
  if (!splash) return;
  const wait = Math.max(0, SPLASH_MIN_MS - performance.now());
  setTimeout(() => {
    splash.classList.add('is-leaving');
    splash.setAttribute('aria-hidden', 'true');
    setTimeout(() => splash.remove(), 400);
  }, wait);
}

/** Shown when content cannot load: plain markup, because the app modules are not imported yet. */
function LoadError({message}: {message: string}) {
  return (
    <main role="alert" style={{maxWidth: '36rem', margin: '20vh auto', padding: '0 1rem', font: '16px/1.5 system-ui, sans-serif'}}>
      <p>{message}</p>
      <button type="button" onClick={() => location.reload()} style={{minHeight: 44, padding: '0 1rem', font: 'inherit'}}>
        Qayta urinish
      </button>
    </main>
  );
}

/** Content first, then the screens: no module reads content before the release is in memory. */
async function start() {
  // Renew a saved login in parallel with the content (bounded wait; offline keeps what's saved).
  const restoring = import('./state/auth').then(m => m.restoreSession()).catch(() => {});
  try {
    await loadRelease();
  } catch (e) {
    root.render(<LoadError message={(e as Error).message} />);
    hideSplash();
    return;
  }
  const [{RouterProvider}, {AppTheme}, {LinkProvider}, {RouterLink}, {router}, {ProgressProvider}] = await Promise.all([
    import('react-router'),
    import('./components/AppTheme'),
    import('@curialy/ui/Link'),
    import('./components/RouterLink'),
    import('./routes'),
    import('./state/ProgressContext'),
    restoring,
  ]);
  root.render(
    <StrictMode>
      <AppTheme>
        <LinkProvider component={RouterLink}>
          <ProgressProvider>
            <RouterProvider router={router} />
          </ProgressProvider>
        </LinkProvider>
      </AppTheme>
    </StrictMode>,
  );
  // After React commits the first screen, so the splash never uncovers an empty page.
  requestAnimationFrame(() => requestAnimationFrame(hideSplash));
}

void start();
