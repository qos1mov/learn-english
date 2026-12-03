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
import {loadOnboarding, saveOnboarding} from '../lib/onboarding';
import {_setManifestForTests} from '../lib/speech';

beforeAll(async () => {
  await Promise.all([import('./LearnerLayout'), import('./LearnerHome'), import('./LessonPlayer'), import('./PlacementScreen')]);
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

describe('zero-level onboarding (ROADMAP 3)', () => {
  it('a new learner sees the Uzbek first-run choice, and Noldan boshlayman opens lesson 1 in one tap', async () => {
    const uid = await logIn('zero@example.com', 'Dilnoza');
    const router = show(`/learn/${uid}`);
    expect(await screen.findByRole('heading', {level: 1, name: /Xush kelibsiz, Dilnoza/}, {timeout: 5000})).toBeInTheDocument();
    expect(screen.getByRole('button', {name: 'Darajamni aniqlash'})).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', {name: 'Noldan boshlayman'}));
    await waitFor(() => expect(router.state.location.pathname).toMatch(new RegExp(`^/learn/${uid}/lesson/`)));
    expect(loadOnboarding(uid)?.choice).toBe('zero');
  });

  it('Darajamni aniqlash opens the placement test with Noldan boshlayman on its first screen', async () => {
    const uid = await logIn('place@example.com', 'Bekzod');
    const router = show(`/learn/${uid}`);
    await userEvent.click(await screen.findByRole('button', {name: 'Darajamni aniqlash'}, {timeout: 5000}));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/learn/${uid}/placement`));
    expect(await screen.findByRole('heading', {level: 1, name: 'Qayerdan boshlaymiz?'}, {timeout: 5000})).toBeInTheDocument();
    expect(screen.getAllByText('Noldan boshlayman').length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', {name: 'Testni boshlash'}));
    expect(await screen.findByRole('button', {name: 'Bilmayman'})).toBeInTheDocument();
    expect(screen.getByRole('button', {name: 'O‘tkazib yuborish'})).toBeInTheDocument();
  });

  it('after the choice, a reload or a returning visit lands on Home with Continue', async () => {
    const uid = await logIn('back@example.com', 'Madina');
    show(`/learn/${uid}`);
    await userEvent.click(await screen.findByRole('button', {name: 'Noldan boshlayman'}, {timeout: 5000}));
    cleanup();
    _resetStorageForTests();
    _resetSessionsForTests();
    show(`/learn/${uid}`);
    expect(await screen.findByRole('heading', {level: 1, name: /Madina/}, {timeout: 5000})).toBeInTheDocument();
    expect(screen.queryByRole('button', {name: 'Darajamni aniqlash'})).toBeNull();
    // ROADMAP 7.2: no guided step done today, so Home shows the start state of its one primary button.
    expect(await screen.findByRole('link', {name: 'Bugungi darsni boshlash'}, {timeout: 5000})).toBeInTheDocument();
  });
  it('the A1 Home and tab bar carry no English-only functional labels', async () => {
    const uid = await logIn('uzbek@example.com', 'Sardor');
    saveOnboarding(uid, 'zero');
    show(`/learn/${uid}`);
    expect(await screen.findByRole('heading', {level: 1, name: /Sardor/}, {timeout: 5000})).toBeInTheDocument();
    const english = [/^Continue/, /^My path$/, /^Learn$/, /^Review/, /^Coming soon$/, /day streak/, /Today's goal/, /^Practise/, /^Back to my path$/];
    for (const el of document.querySelectorAll('button, a, h1, h2, h3, [role="tab"], .tab span, .streak-text')) {
      const text = (el.textContent ?? '').trim();
      for (const re of english) expect(re.test(text), `English label "${text}"`).toBe(false);
    }
    expect(screen.getByRole('link', {name: /O‘rganish/})).toBeInTheDocument();
  });

  async function reachAudioAnchor(email: string) {
    const uid = await logIn(email, 'Nodira');
    show(`/learn/${uid}/placement`);
    await userEvent.click(await screen.findByRole('button', {name: 'Testni boshlash'}, {timeout: 5000}));
    for (let i = 0; i < 3; i++) await userEvent.click(await screen.findByRole('button', {name: 'Bilmayman'}));
  }

  it('the stage A audio anchor falls back to its English text when no sound is available', async () => {
    _setManifestForTests({});
    await reachAudioAnchor('noaudio@example.com');
    const heading = await screen.findByRole('heading', {level: 2, name: 'Good morning'}, {timeout: 5000});
    expect(heading).toHaveAttribute('lang', 'en');
    expect(screen.getByRole('radio', {name: 'Xayrli tong'})).toHaveAttribute('lang', 'uz');
    _setManifestForTests(null);
  });

  it('the stage A audio anchor asks what was heard when a clip exists', async () => {
    _setManifestForTests({'good morning': 'f17ab010.mp3'});
    await reachAudioAnchor('audio@example.com');
    expect(await screen.findByRole('heading', {level: 2, name: 'Nimani eshitdingiz?'}, {timeout: 5000})).toBeInTheDocument();
    expect(screen.queryByRole('heading', {level: 2, name: 'Good morning'})).toBeNull();
    expect(screen.getByRole('radio', {name: 'Xayrli tong'})).toHaveAttribute('lang', 'uz');
    _setManifestForTests(null);
  });
});
