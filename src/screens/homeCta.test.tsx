import {GUIDED_STEP_ORDER, markGuidedStepDone} from '../lib/guidedDay';
import {currentDay} from '../lib/clock';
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
import {saveOnboarding} from '../lib/onboarding';

beforeAll(async () => {
  await Promise.all([import('./LearnerLayout'), import('./LevelExamScreen'), import('./LearnerHome')]);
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


const LABELS = ['Bugungi darsni boshlash', 'Davom ettirish', 'Bugungi dars bajarildi'];

async function homeFor(email: string, doneSteps: number) {
  const uid = await logIn(email, 'Aziza');
  saveOnboarding(uid, 'zero');
  const day = currentDay();
  for (const kind of GUIDED_STEP_ORDER.slice(0, doneSteps)) markGuidedStepDone(uid, day, kind);
  show(`/learn/${uid}`);
  return uid;
}

function primaryCtas() {
  return screen.queryAllByRole('link').filter(el => LABELS.includes(el.textContent?.trim() ?? ''));
}

describe('Home has exactly one primary button (ROADMAP 2.3, 7.2)', () => {
  it('start state: no guided step done today', async () => {
    await homeFor('home-start@example.com', 0);
    const cta = await screen.findByRole('link', {name: 'Bugungi darsni boshlash'}, {timeout: 10000});
    expect(cta.getAttribute('href') ?? '').toMatch(/today/);
    expect(primaryCtas()).toHaveLength(1);
    expect(document.body.textContent ?? '').not.toMatch(/IELTS 9\.0 Studio/);
  }, 20000);

  it('continue state: some guided steps done today', async () => {
    await homeFor('home-continue@example.com', 2);
    const cta = await screen.findByRole('link', {name: 'Davom ettirish'}, {timeout: 10000});
    expect(cta.getAttribute('href') ?? '').toMatch(/today/);
    expect(primaryCtas()).toHaveLength(1);
  }, 20000);

  it('done state: all five guided steps done, links to the daily report', async () => {
    await homeFor('home-done@example.com', GUIDED_STEP_ORDER.length);
    const cta = await screen.findByRole('link', {name: 'Bugungi dars bajarildi'}, {timeout: 10000});
    expect(cta.getAttribute('href') ?? '').toMatch(/report/);
    expect(primaryCtas()).toHaveLength(1);
  }, 20000);
});
