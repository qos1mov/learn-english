import {IELTS_LOCKED_COPY} from '../lib/ieltsGate';
import {cleanup, render, screen} from '@testing-library/react';
import {RouterProvider, createMemoryRouter} from 'react-router';
import {Theme} from '@curialy/ui/theme';
import {LinkProvider} from '@curialy/ui/Link';
import {routes} from '../routes';
import {ProgressProvider} from '../state/ProgressContext';
import {_resetStorageForTests} from '../state/storage';
import {learnTheme} from '../theme/themes';
import {RouterLink} from '../components/RouterLink';
import {_resetSessionsForTests, setLearnerSession} from '../state/session';
import {_setBackendForTests} from '../server/index';
import {createFakeBackend} from '../server/fakeBackend';

beforeAll(async () => {
  await Promise.all([import('./LearnerLayout'), import('./LevelExamScreen'), import('../components/IeltsGate'), import('./ReadingScreen'), import('./ListeningScreen'), import('./SpeakingScreen')]);
}, 30_000);

function show(path: string) {
  const router = createMemoryRouter(routes, {initialEntries: [path]});
  render(
    <Theme theme={learnTheme} mode="light">
      <LinkProvider component={RouterLink}>
        <ProgressProvider>
          <RouterProvider router={router} />
        </ProgressProvider>
      </LinkProvider>
    </Theme>,
  );
  return router;
}

let backend = createFakeBackend();

async function logIn(email: string, name: string) {
  const r = await backend.signUp(email, 'password123', name, 'g1');
  if (!r.ok) throw new Error(`fake signup failed: ${r.reason}`);
  setLearnerSession({token: r.token, userId: r.userId, email: r.email, displayName: r.displayName, trackId: r.trackId, expiresAt: r.expiresAt});
  return r.userId;
}

beforeEach(() => {
  localStorage.clear();
  _resetStorageForTests();
  _resetSessionsForTests();
  backend = createFakeBackend();
  _setBackendForTests(backend);
});

afterEach(() => cleanup());


describe('IELTS lock below B2 (ROADMAP Phase 7)', () => {
  for (const path of ['reading', 'listening', 'speaking']) {
    it(`an A1 learner on /${path} sees the Uzbek lock notice and no band number`, async () => {
      const uid = await logIn(`a1-${path}@example.com`, 'Zero');
      show(`/learn/${uid}/${path}`);
      expect(await screen.findByRole('heading', {name: IELTS_LOCKED_COPY.title}, {timeout: 10000})).toBeInTheDocument();
      const text = document.body.textContent ?? '';
      expect(text).not.toMatch(/Band\s*\d/i);
      expect(text).not.toMatch(/IELTS\s*\d/);
    }, 20000);
  }
});
