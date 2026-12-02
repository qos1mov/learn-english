import {render, screen, waitFor} from '@testing-library/react';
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

// Lazy route screens (src/routes.tsx) are loaded once before the tests, so the first
// findBy/waitFor never races a cold module transform on a busy machine.
beforeAll(async () => {
  await Promise.all([
    import('./Home'),
    import('./LearnerLayout'),
    import('./LearnerHome'),
    import('./LessonPlayer'),
    import('./Me'),
    import('./ReviewSession'),
    import('./Tenses'),
    import('./Words'),
    import('./WritingScreen'),
  ]);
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

async function logIn(email: string, trackId: 'g1', displayName: string) {
  const r = await backend.signUp(email, 'password123', displayName, trackId);
  if (!r.ok) throw new Error(`fake signup failed: ${r.reason}`);
  setLearnerSession({
    token: r.token,
    userId: r.userId,
    email: r.email,
    displayName: r.displayName,
    trackId: r.trackId,
    expiresAt: r.expiresAt,
  });
  return r.userId;
}

beforeEach(() => {
  localStorage.clear();
  _resetStorageForTests();
  _resetSessionsForTests();
  backend = createFakeBackend();
  _setBackendForTests(backend);
});

describe('screens', () => {
  it('home lets a new user create an account and enter lessons', async () => {
    const router = show('/');
    expect(await screen.findByRole('heading', {level: 1, name: 'Xush kelibsiz!'}, {timeout: 5000})).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', {name: 'Ro‘yxatdan o‘tish'}));
    expect(screen.getByRole('heading', {level: 1, name: 'Hisob yaratish'})).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Ismingiz'), 'Alixon');
    await userEvent.type(screen.getByLabelText('Email'), 'alixon@example.com');
    await userEvent.type(screen.getByLabelText('Parol'), 'secret12');
    await userEvent.click(screen.getByRole('button', {name: 'O‘qishni boshlash'}));

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/learn\//));
    expect(await screen.findByRole('heading', {level: 1, name: /Alixon/})).toBeInTheDocument();
  });

  it('a deep link without a session goes home', async () => {
    const router = show('/learn/someone');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'), {timeout: 5000});
  });

  it('home shows a streak counter', async () => {
    const uid = await logIn('u-std@example.com', 'g1', 'Abdulloh');
    saveOnboarding(uid, 'zero'); // returning learner: start choice already made
    show(`/learn/${uid}`);
    expect(await screen.findByRole('heading', {level: 1, name: /Abdulloh/}, {timeout: 5000})).toBeInTheDocument();
    expect(screen.getAllByText(/kunlik seriya/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Tell about my day/)).toBeNull();
  });

  it('has a Tenses tab where the learner builds a sentence with live help', async () => {
    const uid = await logIn('tenses@example.com', 'g1', 'Abdulloh');
    show(`/learn/${uid}/tenses`);
    expect(await screen.findByRole('link', {name: /Zamonlar/}, {timeout: 5000})).toBeInTheDocument();
    expect(await screen.findByRole('heading', {level: 1, name: 'Make sentences'}, {timeout: 5000})).toBeInTheDocument();
    expect(screen.getByText(/finish ".*" first/i)).toBeInTheDocument();
  });

  it('a wrong verb form gets a hint and the right one goes in the formula', async () => {
    const uid = await logIn('abdulloh@example.com', 'g1', 'Abdulloh');
    localStorage.setItem(
      `le:v1:learner:${uid}`,
      JSON.stringify({
        version: 1,
        learnerId: uid,
        trackId: 'g1',
        xp: 0,
        updatedAt: '2026-05-01T00:00:00.000Z',
        streak: {current: 0, longest: 0, lastActive: null, activeDays: []},
        completed: {'g1-ps-1': {firstCompleted: '2026-05-01', lastCompleted: '2026-05-01', times: 1, bestAccuracy: 1}},
        items: {},
        history: [],
        sentences: [],
        settings: {hint: 'uz'},
      }),
    );
    _resetStorageForTests();
    show(`/learn/${uid}/tenses`);
    await screen.findByRole('heading', {level: 1, name: 'Make sentences'}, {timeout: 5000});
    const tile = (word: string) => {
      const found = screen.getAllByRole('button').filter(b => !b.className.includes('slot') && (b.textContent ?? '').replace(/^[^A-Za-z']+/, '').trim() === word);
      expect(found.length, `a "${word}" tile`).toBeGreaterThan(0);
      return found[found.length - 1];
    };
    await userEvent.click(tile('he'));
    await userEvent.click(tile('play'));
    if (!screen.queryByText(/add -s: play → plays/)) await userEvent.click(tile('play'));
    expect(await screen.findByText(/add -s: play → plays/)).toBeInTheDocument();
    await userEvent.click(tile('plays'));
    expect(screen.getByRole('button', {name: /^does what\?: plays/})).toBeInTheDocument();
  });
});
