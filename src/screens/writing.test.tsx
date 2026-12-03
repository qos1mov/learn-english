import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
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
import type {FeedbackResult} from '../lib/aiClient';
import type {WritingFeedback} from '../lib/writing';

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

const mockRequest = vi.fn<(...args: unknown[]) => Promise<FeedbackResult>>();
vi.mock('../lib/aiClient', async orig => ({
  ...(await orig<typeof import('../lib/aiClient')>()),
  requestWritingFeedback: (...args: unknown[]) => mockRequest(...args),
}));

const crit = {band: 6.5, summary: 'Clear position, some underdeveloped ideas.', issues: [{quote: 'people agree', problem: 'Vague subject', fix: 'Name who agrees', band9Rewrite: 'Many urban planners contend that...'}]};
const feedback: WritingFeedback = {criteria: {taskResponse: crit, coherence: crit, lexical: crit, grammar: crit}, overall: 6.5, nextSteps: ['Add one example per paragraph'], model: 'gpt-oss:120b', estimate: true};
const words = (n: number) => Array.from({length: n}, (_, i) => `word${i}`).join(' ');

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
const submitBtn = () => screen.getByRole('button', {name: 'Get feedback'});

beforeEach(async () => {
  localStorage.clear();
  _resetStorageForTests();
  _resetSessionsForTests();
  backend = createFakeBackend();
  _setBackendForTests(backend);
  mockRequest.mockReset();
  const r = await backend.signUp('writer@example.com', 'password123', 'Writer', 'g1');
  if (!r.ok) throw new Error('signup failed');
  userId = r.userId;
  setLearnerSession({token: r.token, userId: r.userId, email: r.email, displayName: r.displayName, trackId: r.trackId, expiresAt: r.expiresAt});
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

  it('disables submit under the minimum word count', async () => {
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    fireEvent.change(editor(), {target: {value: words(49)}});
    expect(submitBtn()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.change(editor(), {target: {value: words(50)}});
    expect(submitBtn()).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('shows feedback with the estimate label', async () => {
    mockRequest.mockResolvedValue({ok: true, feedback});
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    fireEvent.change(editor(), {target: {value: words(60)}});
    await act(async () => {
      fireEvent.click(submitBtn());
    });
    expect(await screen.findByText(/Taxminiy baho — rasmiy IELTS bali emas/)).toBeInTheDocument();
    expect(screen.getByText(/Estimate, not an official IELTS score/)).toBeInTheDocument();
    expect(screen.getByRole('heading', {level: 3, name: 'Task Response'})).toBeInTheDocument();
    expect(screen.getAllByText(/Band 9\.0 versiyasi:/).length).toBeGreaterThan(0);
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  it('explains the daily limit (429) with the reset time', async () => {
    mockRequest.mockResolvedValue({ok: false, error: 'rate_limited', limit: 10, resetsAt: '2026-12-04T00:00:00Z'});
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    fireEvent.change(editor(), {target: {value: words(60)}});
    await act(async () => {
      fireEvent.click(submitBtn());
    });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Bugungi limit tugadi');
    expect(alert).toHaveTextContent('Bugun 10 ta so‘rovdan foydalandingiz');
    expect(screen.queryByText(/Taxminiy baho/)).not.toBeInTheDocument();
  });

  it('says when AI feedback is not configured (503) and shows no feedback', async () => {
    mockRequest.mockResolvedValue({ok: false, error: 'not_configured'});
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});
    fireEvent.change(editor(), {target: {value: words(60)}});
    await act(async () => {
      fireEvent.click(submitBtn());
    });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('AI baholash hali sozlanmagan'));
    expect(screen.queryByText(/Taxminiy baho/)).not.toBeInTheDocument();
  });

  it('shows A1 without a timer, locks A2 until A1 is passed, and supports offline check + version comparison', async () => {
    show();
    await screen.findByRole('heading', {level: 1, name: 'IELTS Writing'});

    // A1 has no timer
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();

    // A2 is locked initially
    fireEvent.click(screen.getByRole('button', {name: /A2/}));
    expect(screen.getByText(/A2 bosqichini ochish uchun avval A1/)).toBeInTheDocument();

    // Lesson tabs work (Namuna & Mashq)
    fireEvent.click(screen.getByRole('tab', {name: '2. Namuna'}));
    expect(screen.getByText(/I am Sardor, and I am from Samarkand\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', {name: '3. Mashq'}));
    expect(screen.getByTestId('guided-practice')).toBeInTheDocument();

    // First offline check with mistakes saves a version & surfaces recurring mistake
    fireEvent.change(editor(), {target: {value: 'i am Ali in Tashkent'}});
    fireEvent.click(screen.getByRole('button', {name: 'Oflayn tekshirish'}));
    const offlineBox = screen.getByTestId('offline-feedback');
    expect(offlineBox).toHaveTextContent('Yana biroz tuzatish kerak');
    expect(offlineBox).toHaveTextContent('Oflayn tekshiruv ma’no');
    expect(screen.getByTestId('mistake-reminder')).toBeInTheDocument();

    // Second offline check passes & enables side-by-side version comparison
    fireEvent.change(editor(), {target: {value: 'I am Ali, and I live in Tashkent.'}});
    fireEvent.click(screen.getByRole('button', {name: 'Oflayn tekshirish'}));
    expect(screen.getByTestId('offline-feedback')).toHaveTextContent("Oflayn tekshiruvdan o'tdi!");

    fireEvent.click(screen.getByRole('button', {name: /Versiyalarni solishtirish/}));
    const compareGrid = screen.getByTestId('version-compare-grid');
    expect(compareGrid).toHaveTextContent('Oldingi versiya');
    expect(compareGrid).toHaveTextContent('Yangi versiya');
  });
});
