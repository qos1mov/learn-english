import {fireEvent, render, screen} from '@testing-library/react';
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
import {normalizeWriting} from '../lib/writing';

// Lazy route screens (src/routes.tsx) are loaded once before the tests, so the first
// findBy/waitFor never races a cold module transform on a busy machine.
beforeAll(async () => {
  await Promise.all([
    import('./LearnerHome'),
    import('./LessonPlayer'),
    import('./Me'),
    import('./ReviewSession'),
    import('./Tenses'),
    import('./Words'),
    import('./WritingScreen'),
  ]);
}, 30_000);

let backend = createFakeBackend();
let userId = '';

function show() {
  const router = createMemoryRouter(routes, {initialEntries: [`/learn/${userId}/writing`]});
  return render(
    <Theme theme={learnTheme} mode="light">
      <LinkProvider component={RouterLink}>
        <ProgressProvider>
          <RouterProvider router={router} />
        </ProgressProvider>
      </LinkProvider>
    </Theme>,
  );
}

const editor = () => screen.getByLabelText(/Your essay/) as HTMLTextAreaElement;
const checkBtn = () => screen.getByRole('button', {name: 'Tekshirish'});
const SCREENSHOT = 'I am Rahmatullo, and I am a software engineer.';

beforeEach(async () => {
  localStorage.clear();
  _resetStorageForTests();
  _resetSessionsForTests();
  backend = createFakeBackend();
  _setBackendForTests(backend);
  const r = await backend.signUp('writer@example.com', 'password123', 'Writer', 'g1');
  if (!r.ok) throw new Error('signup failed');
  userId = r.userId;
  setLearnerSession({token: r.token, userId: r.userId, email: r.email, displayName: r.displayName, trackId: r.trackId, expiresAt: r.expiresAt});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('IELTS Writing screen', () => {
  it('updates the word count live', async () => {
    show();
    expect(await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'})).toBeInTheDocument();
    expect(screen.getByTestId('word-count')).toHaveTextContent('0');
    await userEvent.type(editor(), 'Cities are growing fast');
    expect(screen.getByTestId('word-count')).toHaveTextContent('4');
  });

  it('keeps the draft when the screen is closed and opened again', async () => {
    const first = show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    fireEvent.change(editor(), {target: {value: 'My saved opening paragraph'}});
    first.unmount();
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    expect(editor().value).toBe('My saved opening paragraph');
  });

  it('disables the check on an empty draft and enables it once there is text', async () => {
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    expect(checkBtn()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.change(editor(), {target: {value: 'I am Ali.'}});
    expect(checkBtn()).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('button', {name: 'Get feedback'})).not.toBeInTheDocument();
  });

  it('accepts the A1 screenshot sentence with no errors and makes no network request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    fireEvent.change(editor(), {target: {value: SCREENSHOT}});
    const before = fetchSpy.mock.calls.length;
    fireEvent.click(checkBtn());
    const panel = screen.getByTestId('check-feedback');
    expect(panel).toHaveTextContent('Xato topilmadi');
    expect(panel).toHaveTextContent('Yaxshi');
    expect(panel.querySelector('[data-rule]')).toBeNull();
    expect(panel).not.toHaveTextContent(/band|ball/i);
    expect(fetchSpy.mock.calls.length).toBe(before);
  });

  it('flags the missing final period in Uzbek', async () => {
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    fireEvent.change(editor(), {target: {value: SCREENSHOT.slice(0, -1)}});
    fireEvent.click(checkBtn());
    const panel = screen.getByTestId('check-feedback');
    const fix = panel.querySelector('[data-rule="end_punct"]');
    expect(fix).not.toBeNull();
    expect(fix!.textContent!.trim().length).toBeGreaterThan(10);
    expect(panel).toHaveTextContent('Tuzatilgan variant');
  });

  it('loads an old saved state that still carries AI feedback fields', () => {
    const old = {
      drafts: {},
      submissions: [{id: 's1', taskId: 'a1-intro', kind: 'task1', text: 'I am Ali.', words: 3, elapsedSec: 0, submittedAt: '2026-11-01T00:00:00Z',
        feedback: {criteria: {}, overall: 6.5, nextSteps: [], model: 'gpt-oss:120b', estimate: true}}],
      versions: [{id: 'v1', taskId: 'a1-intro', text: 'I am Ali.', words: 3, savedAt: '2026-11-01T00:00:00Z', source: 'ai', passed: true, overall: 6.5}],
    };
    expect(() => normalizeWriting(old)).not.toThrow();
    const w = normalizeWriting(old);
    expect(w.drafts).toEqual({});
    expect(Array.isArray(w.submissions)).toBe(true);
  });

  it('shows A1 without a timer, locks A2 until A1 is passed, and supports the check + version comparison', async () => {
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', {name: /A2/}));
    expect(screen.getByText(/A2 bosqichini ochish uchun avval A1/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', {name: '2. Namuna'}));
    expect(screen.getByText(/I am Sardor, and I am from Samarkand\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', {name: '3. Mashq'}));
    expect(screen.getByTestId('guided-practice')).toBeInTheDocument();

    // First check with mistakes saves a version and surfaces the recurring mistake.
    fireEvent.change(editor(), {target: {value: 'i am Ali in Tashkent'}});
    fireEvent.click(checkBtn());
    expect(screen.getByTestId('offline-feedback')).toHaveTextContent('Yana biroz tuzatish kerak');
    expect(screen.getByTestId('check-feedback').querySelector('[data-rule="capital_i"]')).not.toBeNull();
    expect(screen.getByTestId('mistake-reminder')).toBeInTheDocument();

    // Second check passes and enables side-by-side version comparison.
    fireEvent.change(editor(), {target: {value: 'I am Ali, and I live in Tashkent.'}});
    fireEvent.click(checkBtn());
    expect(screen.getByTestId('offline-feedback')).toHaveTextContent("Oflayn tekshiruvdan o'tdi!");
    expect(screen.getByTestId('check-feedback')).toHaveTextContent('Xato topilmadi');

    fireEvent.click(screen.getByRole('button', {name: /Versiyalarni solishtirish/}));
    const compareGrid = screen.getByTestId('version-compare-grid');
    expect(compareGrid).toHaveTextContent('Oldingi versiya');
    expect(compareGrid).toHaveTextContent('Yangi versiya');
  });
});
