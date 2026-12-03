import {fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {Theme} from '@curialy/ui/theme';
import {learnTheme} from '../theme/themes';
import {SpeakingScreen} from './SpeakingScreen';

vi.mock('../lib/speech', async orig => ({
  ...(await orig<typeof import('../lib/speech')>()),
  isSpeechAvailable: () => true,
  primeAudio: vi.fn(),
  speak: vi.fn(async () => {}),
  stopSpeaking: vi.fn(),
}));

function show() {
  return render(
    <Theme theme={learnTheme} mode="light">
      <SpeakingScreen />
    </Theme>,
  );
}

const transcriptBox = () => screen.getByLabelText(/Aytganingizni yozing/) as HTMLTextAreaElement;
const checkBtn = () => screen.getByRole('button', {name: 'Tekshirish'});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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

  it('updates the word count live and enables the check once there is text', () => {
    show();
    expect(screen.getByTestId('speaking-word-count')).toHaveTextContent('0');
    expect(checkBtn()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.change(transcriptBox(), {target: {value: 'I live in Tashkent.'}});
    expect(screen.getByTestId('speaking-word-count')).toHaveTextContent('4');
    expect(checkBtn()).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('button', {name: 'Get feedback'})).not.toBeInTheDocument();
  });

  it('checks the typed answer locally with no network request and no score', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    show();
    fireEvent.change(transcriptBox(), {target: {value: 'i live in Tashkent and she like tea'}});
    fireEvent.click(checkBtn());
    const panel = screen.getByTestId('check-feedback');
    expect(panel.querySelector('[data-rule="capital_i"]')).not.toBeNull();
    expect(panel).not.toHaveTextContent(/band|ball/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('says in Uzbek that the browser cannot record when MediaRecorder is missing', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    show();
    expect(screen.getByText(/Bu brauzer ovoz yozishni qo\u2018llamaydi/)).toBeInTheDocument();
    expect(screen.getByText(/Ovozingiz faqat shu qurilmada qoladi/)).toBeInTheDocument();
  });

  it('explains a denied microphone permission in Uzbek and sends nothing', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    vi.stubGlobal('MediaRecorder', class {});
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {getUserMedia: vi.fn(() => Promise.reject(new DOMException('denied', 'NotAllowedError')))},
    });
    show();
    await userEvent.click(screen.getByRole('button', {name: 'Yozishni boshlash'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Mikrofonga ruxsat berilmadi');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
