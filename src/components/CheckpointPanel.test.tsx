import {describe, expect, it} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import {CheckpointPanel} from './CheckpointPanel';
import type {LevelCheckpoint} from '../content/levelSchema';

const cp: LevelCheckpoint = {
  id: 't-c1', kind: 'unit', title: 'Test check', unitIds: ['u0'], day: 7, passMark: 80,
  questions: [
    {id: 'q1', skill: 'grammar', prompt: 'I ___ a student.', options: ['am', 'is'], correctIndex: 0, explanationUz: "'I' bilan 'am'."},
    {id: 'q2', skill: 'vocab', prompt: 'Opposite of big?', options: ['small', 'new'], correctIndex: 0, explanationUz: "'big' ziddi 'small'."},
  ],
};

describe('CheckpointPanel', () => {
  it('shows an empty state without checkpoints', () => {
    render(<CheckpointPanel checkpoints={[]} />);
    expect(screen.getByText(/hali yo'q/)).toBeTruthy();
  });

  it('grades a passed checkpoint with a text result', () => {
    render(<CheckpointPanel checkpoints={[cp]} />);
    fireEvent.click(screen.getByText('Boshlash'));
    fireEvent.click(screen.getByText('am'));
    fireEvent.click(screen.getByText('small'));
    fireEvent.click(screen.getByText('Tekshirish'));
    expect(screen.getByRole('status', {name: 'Natija'}).textContent).toContain('100%');
    expect(screen.getByRole('status', {name: 'Natija'}).textContent).toContain("O'tdi");
  });

  it('does not pass with a wrong answer and explains it', () => {
    render(<CheckpointPanel checkpoints={[cp]} />);
    fireEvent.click(screen.getByText('Boshlash'));
    fireEvent.click(screen.getByText('is'));
    fireEvent.click(screen.getByText('small'));
    fireEvent.click(screen.getByText('Tekshirish'));
    expect(screen.getByRole('status', {name: 'Natija'}).textContent).toContain('Hali emas');
    expect(screen.getByText(/To'g'ri javob: "am"/)).toBeTruthy();
  });

  it('keeps submit disabled until every question is answered', () => {
    render(<CheckpointPanel checkpoints={[cp]} />);
    fireEvent.click(screen.getByText('Boshlash'));
    expect(screen.getByText('Barcha savollarga javob bering')).toBeTruthy();
  });
});
