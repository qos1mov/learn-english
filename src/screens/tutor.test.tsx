import {act, fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router';
import {Theme} from '@curialy/ui/theme';
import {describe, expect, it, beforeEach, vi} from 'vitest';
import {learnTheme} from '../theme/themes';
import {QUICK_PROMPTS, TutorScreen} from './TutorScreen';
import type {TutorClientResult} from '../lib/tutorClient';

const mockRequestTutor = vi.fn<(...args: unknown[]) => Promise<TutorClientResult>>();
vi.mock('../lib/tutorClient', async orig => ({
  ...(await orig<typeof import('../lib/tutorClient')>()),
  requestTutorReply: (...args: unknown[]) => mockRequestTutor(...args),
}));

function show() {
  return render(
    <MemoryRouter>
      <Theme theme={learnTheme} mode="light">
        <TutorScreen
          contextOverride={{
            level: 'A2',
            accuracyPercent: 75,
            activeMinutes: 10,
            recentMistakes: ['He go -> He goes'],
          }}
        />
      </Theme>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mockRequestTutor.mockReset();
});

describe('TutorScreen', () => {
  it('renders heading, context summary, and all three quick prompts', () => {
    show();
    expect(screen.getByRole('heading', {level: 1, name: /AI Ustoz/})).toBeInTheDocument();
    expect(screen.getByText(/Daraja: A2/)).toBeInTheDocument();
    for (const prompt of QUICK_PROMPTS) {
      expect(screen.getByRole('button', {name: prompt})).toBeInTheDocument();
    }
  });

  it('sends quick prompt and renders AI reply with usage', async () => {
    mockRequestTutor.mockResolvedValue({
      ok: true,
      reply: "Present Simple da uchinchi shaxs birlikda fe'lga -s qo'shiladi: He goes.",
      model: 'gpt-oss:120b',
      usage: {used: 2, limit: 10, resetsAt: '2026-12-04T00:00:00Z'},
    });

    show();
    await userEvent.click(screen.getByRole('button', {name: 'Xatolarimni tushuntir'}));

    expect(mockRequestTutor).toHaveBeenCalledTimes(1);
    expect(mockRequestTutor.mock.calls[0]?.[0]).toMatchObject({
      message: 'Xatolarimni tushuntir',
      context: {
        level: 'A2',
        accuracyPercent: 75,
        activeMinutes: 10,
        recentMistakes: ['He go -> He goes'],
      },
    });

    expect(await screen.findByText(/uchinchi shaxs birlikda/)).toBeInTheDocument();
    expect(screen.getByText('Bugungi limit: 2/10')).toBeInTheDocument();
  });

  it('sends typed message from form submit', async () => {
    mockRequestTutor.mockResolvedValue({
      ok: true,
      reply: 'Mashq: She ___ (like) tea.',
      model: 'gpt-oss:120b',
    });

    show();
    const box = screen.getByLabelText('Savolingizni yozing') as HTMLTextAreaElement;
    fireEvent.change(box, {target: {value: 'Menga bitta misol bering'}});
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Yuborish'}));
    });

    expect(mockRequestTutor).toHaveBeenCalledTimes(1);
    expect(mockRequestTutor.mock.calls[0]?.[0]).toMatchObject({
      message: 'Menga bitta misol bering',
      history: [],
      context: {
        level: 'A2',
        accuracyPercent: 75,
        activeMinutes: 10,
        recentMistakes: ['He go -> He goes'],
      },
    });
    expect(await screen.findByText(/She ___ \(like\) tea/)).toBeInTheDocument();
  });

  it('shows honest fallback in demo mode and when AI is not configured (503)', async () => {
    mockRequestTutor.mockResolvedValue({ok: false, error: 'demo'});
    show();

    await userEvent.click(screen.getByRole('button', {name: 'Menga mashq ber'}));
    expect(await screen.findByRole('alert')).toHaveTextContent(/demo rejimda ishlamaydi/i);

    mockRequestTutor.mockResolvedValue({ok: false, error: 'not_configured'});
    await userEvent.click(screen.getByRole('button', {name: 'Qoidani sodda tushuntir'}));
    expect(await screen.findByRole('alert')).toHaveTextContent(/OLLAMA_API_KEY/i);
  });
});
