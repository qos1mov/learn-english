import {act, fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {Theme} from '@curialy/ui/theme';
import {learnTheme} from '../theme/themes';
import {SpeakingScreen} from './SpeakingScreen';
import type {SpeakingFeedback, SpeakingFeedbackResult} from '../lib/speaking';

const mockRequest = vi.fn<(...args: unknown[]) => Promise<SpeakingFeedbackResult>>();
vi.mock('../lib/speaking', async orig => ({
  ...(await orig<typeof import('../lib/speaking')>()),
  requestSpeakingFeedback: (...args: unknown[]) => mockRequest(...args),
}));

const mockSpeak = vi.fn<(...args: unknown[]) => Promise<void>>(async () => {});
const mockStopSpeaking = vi.fn();
vi.mock('../lib/speech', async orig => ({
  ...(await orig<typeof import('../lib/speech')>()),
  isSpeechAvailable: () => true,
  primeAudio: vi.fn(),
  speak: (...args: unknown[]) => mockSpeak(...args),
  stopSpeaking: () => mockStopSpeaking(),
}));

const crit = {
  band: 7,
  summary: 'Clear ideas and natural phrasing.',
  summaryUz: "Fikrlar aniq va tabiiy ifodalangan.",
  tip: 'Keep expanding your examples.',
};
const feedback: SpeakingFeedback = {
  criteria: {fluency: crit, lexical: crit, grammar: crit, pronunciation: crit},
  overall: 7,
  band9SampleAnswer: 'What really stands out to me about my hometown is its vibrant cultural life.',
  nextSteps: ['Add one concrete example per answer.'],
  model: 'gpt-oss:120b',
  estimate: true,
};

const words = (n: number) => Array.from({length: n}, (_, i) => `word${i}`).join(' ');

function show() {
  return render(
    <Theme theme={learnTheme} mode="light">
      <SpeakingScreen />
    </Theme>,
  );
}

const transcriptBox = () => screen.getByLabelText(/Your spoken response/) as HTMLTextAreaElement;
const submitBtn = () => screen.getByRole('button', {name: 'Get feedback'});

beforeEach(() => {
  mockRequest.mockReset();
  mockSpeak.mockClear();
  mockStopSpeaking.mockClear();
});

describe('IELTS Speaking screen', () => {
  it('switches between Part 1, Part 2, and Part 3 and shows Part 2 timers & prep notes', async () => {
    show();
    expect(screen.getByRole('heading', {level: 1, name: 'IELTS Speaking'})).toBeInTheDocument();
    expect(screen.getByText(/Hometown & Neighbourhood/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', {name: 'Part 2'}));
    expect(screen.getByText(/Part 2 Cue Card Timers/)).toBeInTheDocument();
    expect(screen.getByRole('timer', {name: /Prep timer 01:00/})).toBeInTheDocument();
    expect(screen.getByRole('timer', {name: /Speaking timer 02:00/})).toBeInTheDocument();
    expect(screen.getByLabelText(/Prep notes/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', {name: 'Part 3'}));
    expect(screen.getByText(/Urbanisation & Society/)).toBeInTheDocument();
  });

  it('updates word count live and disables submit below 15 words', async () => {
    show();
    expect(screen.getByTestId('speaking-word-count')).toHaveTextContent('0');
    fireEvent.change(transcriptBox(), {target: {value: words(14)}});
    expect(screen.getByTestId('speaking-word-count')).toHaveTextContent('14');
    expect(submitBtn()).toHaveAttribute('aria-disabled', 'true');

    fireEvent.change(transcriptBox(), {target: {value: words(15)}});
    expect(screen.getByTestId('speaking-word-count')).toHaveTextContent('15');
    expect(submitBtn()).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('shows honest error alerts in demo / rate-limited states without faking feedback', async () => {
    mockRequest.mockResolvedValue({ok: false, error: 'demo'});
    show();
    fireEvent.change(transcriptBox(), {target: {value: words(20)}});
    await act(async () => {
      fireEvent.click(submitBtn());
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Demo rejimida AI baholash mavjud emas');
    expect(screen.queryByText(/Taxminiy baho/)).not.toBeInTheDocument();

    mockRequest.mockResolvedValue({ok: false, error: 'rate_limited', limit: 10, resetsAt: '2026-12-04T00:00:00Z'});
    await act(async () => {
      fireEvent.click(submitBtn());
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Bugun 10 ta so‘rovdan foydalandingiz');
  });

  it('renders 4-criteria feedback and plays Band 9.0 sample answer via speech.ts', async () => {
    mockRequest.mockResolvedValue({ok: true, feedback});
    show();
    fireEvent.change(transcriptBox(), {target: {value: words(20)}});
    await act(async () => {
      fireEvent.click(submitBtn());
    });

    expect(await screen.findByText(/Taxminiy baho — rasmiy IELTS bali emas/)).toBeInTheDocument();
    expect(screen.getByRole('heading', {level: 3, name: 'Fluency and Coherence'})).toBeInTheDocument();
    expect(screen.getByRole('heading', {level: 3, name: 'Pronunciation / Clarity'})).toBeInTheDocument();
    expect(screen.getByText(feedback.band9SampleAnswer)).toBeInTheDocument();

    const listenBtn = screen.getByRole('button', {name: 'Listen to Band 9.0 answer'});
    await act(async () => {
      fireEvent.click(listenBtn);
    });
    expect(mockSpeak).toHaveBeenCalledWith(feedback.band9SampleAnswer);
  });
});
