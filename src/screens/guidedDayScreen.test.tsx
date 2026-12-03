import {cleanup, render, screen, waitFor} from '@testing-library/react';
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
import {currentDay} from '../lib/clock';
import {guidedDayStorageKey} from '../lib/guidedDay';

beforeAll(async () => {
  await Promise.all([import('./LearnerLayout'), import('./GuidedDayScreen')]);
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

async function logIn(email: string) {
  const r = await backend.signUp(email, 'password123', 'Aziza', 'g1');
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

function storedDone(uid: string): string[] {
  const raw = localStorage.getItem(guidedDayStorageKey(uid, currentDay()));
  return raw ? (JSON.parse(raw).doneSteps as string[]) : [];
}

describe('guided-day screen (ROADMAP 7.3)', () => {
  it('a double tap marks the step once, and a reload resumes at the next step', async () => {
    const uid = await logIn('guided-screen@example.com');
    saveOnboarding(uid, 'zero');
    show(`/learn/${uid}/today`);
    const buttons = await screen.findAllByRole('button', {name: 'Tugatdim'}, {timeout: 10000});
    expect(buttons).toHaveLength(5);
    const user = userEvent.setup();
    await user.click(buttons[0]);
    await user.click(buttons[0]);
    await waitFor(() => expect(storedDone(uid)).toHaveLength(1));
    expect(storedDone(uid)[0]).toBe(`${currentDay()}:review`);

    // Reload: unmount and mount again from storage.
    cleanup();
    show(`/learn/${uid}/today`);
    await screen.findByText(/Navbatdagi qadam: 2-qadam/, undefined, {timeout: 10000});
    expect(screen.getAllByRole('button', {name: 'Tugatdim'})).toHaveLength(4);
    expect(screen.getAllByRole('button', {name: 'Bajarildi'})).toHaveLength(1);
  }, 30000);
});
