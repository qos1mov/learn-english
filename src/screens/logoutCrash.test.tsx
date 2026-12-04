import {act, cleanup, render, screen} from '@testing-library/react';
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
  await Promise.all([import('./LearnerLayout'), import('./LearnerHome')]);
}, 30_000);

beforeEach(() => {
  localStorage.clear();
  _resetStorageForTests();
  _resetSessionsForTests();
});
afterEach(() => cleanup());

// React error #300 ("Rendered fewer hooks than expected"): LearnerLayout called a hook after
// its early returns, so the session turning null (logout, expiry) crashed the whole app.
it('the learner layout survives the session ending while it is on screen', async () => {
  const backend = createFakeBackend();
  _setBackendForTests(backend);
  const r = await backend.signUp('crash@example.com', 'password123', 'Aziza', 'g1');
  if (!r.ok) throw new Error(r.reason);
  setLearnerSession({token: r.token, userId: r.userId, email: r.email, displayName: r.displayName, trackId: r.trackId, expiresAt: r.expiresAt});
  saveOnboarding(r.userId, 'zero');
  const router = createMemoryRouter(routes, {initialEntries: [`/learn/${r.userId}`]});
  const errors: unknown[] = [];
  const spy = vi.spyOn(console, 'error').mockImplementation((...a) => void errors.push(a));
  render(
    <Theme theme={learnTheme} mode="light">
      <LinkProvider component={RouterLink}>
        <ProgressProvider>
          <RouterProvider router={router} />
        </ProgressProvider>
      </LinkProvider>
    </Theme>,
  );
  await screen.findByRole('navigation', {}, {timeout: 10000}).catch(() => undefined);
  act(() => setLearnerSession(null));
  await vi.waitFor(() => expect(router.state.location.pathname).not.toMatch(/^\/learn\//));
  spy.mockRestore();
  expect(String(errors.flat().map(String))).not.toMatch(/fewer hooks|#300|Unexpected Application Error/i);
}, 20000);
