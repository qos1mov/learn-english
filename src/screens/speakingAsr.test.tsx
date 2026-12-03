import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {Theme} from '@curialy/ui/theme';
import {learnTheme} from '../theme/themes';

const transcribe = vi.fn();
vi.mock('../lib/speechClient', async orig => ({...(await orig<typeof import('../lib/speechClient')>()), transcribeSpeech: (...a: unknown[]) => transcribe(...a)}));

import {SpeakingScreen, ASR_CONSENT_KEY} from './SpeakingScreen';

class FakeRecorder {
  stream = {getTracks: () => [{stop() {}}]};
  mimeType = 'audio/webm';
  ondataavailable: ((e: {data: Blob}) => void) | null = null;
  onstop: (() => void) | null = null;
  start() {}
  stop() {
    this.ondataavailable?.({data: new Blob(['x'], {type: 'audio/webm'})});
    this.onstop?.();
  }
}

function setupRecorder() {
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  Object.defineProperty(navigator, 'mediaDevices', {configurable: true, value: {getUserMedia: vi.fn(async () => ({getTracks: () => []}))}});
  URL.createObjectURL = vi.fn(() => 'blob:rec');
  URL.revokeObjectURL = vi.fn();
}

const show = () => render(<Theme theme={learnTheme}><SpeakingScreen /></Theme>);
async function record() {
  await userEvent.click(screen.getByRole('button', {name: 'Yozishni boshlash'}));
  await userEvent.click(await screen.findByRole('button', {name: 'To\u2018xtatish'}));
}

beforeEach(() => {
  localStorage.clear();
  transcribe.mockReset();
  setupRecorder();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Speaking pronunciation check', () => {
  it('asks for consent before any upload; declining keeps it on the device', async () => {
    show();
    await record();
    expect(screen.getByText(/Groq serveriga yuboriladi va saqlanmaydi/)).toBeInTheDocument();
    expect(screen.queryByRole('button', {name: 'Talaffuzni tekshirish'})).toBeNull();
    await userEvent.click(screen.getByRole('button', {name: 'Faqat qurilmada qolsin'}));
    expect(localStorage.getItem(ASR_CONSENT_KEY)).toBe('no');
    expect(screen.queryByRole('button', {name: 'Talaffuzni tekshirish'})).toBeNull();
    expect(transcribe).not.toHaveBeenCalled();
  });

  it('shows the Uzbek quota message and no chips when the daily limit is used', async () => {
    transcribe.mockResolvedValueOnce({ok: false, error: 'quota_user'});
    show();
    await record();
    await userEvent.click(screen.getByRole('button', {name: 'Roziman'}));
    await userEvent.click(screen.getByRole('button', {name: 'Talaffuzni tekshirish'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Bugungi bepul limit tugadi');
    expect(screen.queryByLabelText('Talaffuz natijasi')).toBeNull();
  });

  it('compares the typed answer with what was heard and labels every word', async () => {
    localStorage.setItem(ASR_CONSENT_KEY, 'yes');
    transcribe.mockResolvedValueOnce({
      ok: true,
      asr: {text: 'I sink so.', words: [{word: 'I', start: 0, end: 0.2}, {word: 'sink', start: 0.3, end: 0.6}, {word: 'so.', start: 0.7, end: 1}], segments: [{start: 0, end: 1, avg_logprob: -0.2, no_speech_prob: 0.01}]},
      remainingToday: 29,
    });
    show();
    await userEvent.type(screen.getByLabelText(/Aytganingizni yozing/), 'I think so.');
    await record();
    await userEvent.click(screen.getByRole('button', {name: 'Talaffuzni tekshirish'}));
    const result = await screen.findByLabelText('Talaffuz natijasi');
    expect(result).toHaveTextContent('eshitildi');
    expect(result).toHaveTextContent('eshitilmadi');
    expect(result).toHaveTextContent('tishlar orasiga');
    expect(result).not.toHaveTextContent(/\d+\s*%|ball|band/i);
    expect(screen.getByText(/Bugun: 1\/30/)).toBeInTheDocument();
  });
});
