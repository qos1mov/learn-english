import {cleanup, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
import {saveOnboarding} from '../lib/onboarding';
import {loadSnapshot} from '../test/content';

const a1 = loadSnapshot().levels.a1;

beforeAll(async () => {
  await Promise.all([import('./LearnerLayout'), import('./LevelExamScreen')]);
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

const tab = (name: string) => [...screen.queryAllByRole('tab'), ...screen.queryAllByRole('button')].find(el => el.textContent?.trim() === name);

describe('level exam route (A1 skill items are reachable)', () => {
  it('shows every A1 reading task and every A1 listening task from a1.json', async () => {
    const uid = await logIn('exam@example.com', 'Aziza');
    saveOnboarding(uid, 'zero');
    show(`/learn/${uid}/exam`);
    expect(await screen.findByRole('heading', {level: 1, name: /Daraja imtihoni \(A1\)/}, {timeout: 8000})).toBeInTheDocument();

    const reading = tab('Reading');
    expect(reading).toBeDefined();
    await userEvent.click(reading!);
    for (const r of a1.reading) {
      expect(await screen.findByRole('heading', {level: 3, name: r.title})).toBeInTheDocument();
    }

    const listening = tab('Listening');
    expect(listening).toBeDefined();
    await userEvent.click(listening!);
    for (const t of a1.listening) {
      expect(await screen.findByRole('heading', {level: 3, name: t.title})).toBeInTheDocument();
    }
  }, 30_000);
});
