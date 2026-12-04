import {cleanup, render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {Outlet, RouterProvider, createMemoryRouter} from 'react-router';
import {Theme} from '@curialy/ui/theme';
import {learnTheme} from '../theme/themes';
import {getTrack} from '../content/index';
import {ProgressProvider} from '../state/ProgressContext';
import {_resetStorageForTests} from '../state/storage';
import {ReadingScreen} from './ReadingScreen';
import type {LearnerCtx} from './learnerContext';

beforeEach(() => {
  localStorage.clear();
  _resetStorageForTests();
});
afterEach(() => cleanup());

function show() {
  const ctx: LearnerCtx = {learner: {id: 'u-done', name: 'Aziza'}, track: getTrack('g1'), today: '2026-12-04'};
  const router = createMemoryRouter([{path: '/', element: <Outlet context={ctx} />, children: [{index: true, element: <ReadingScreen />}]}]);
  render(
    <Theme theme={learnTheme} mode="light">
      <ProgressProvider>
        <RouterProvider router={router} />
      </ProgressProvider>
    </Theme>,
  );
}

async function answerFirstAndCheck() {
  const group = screen.getAllByRole('group', {name: /Savol 1 /})[0];
  await userEvent.click(within(group).getAllByRole('button')[0]);
  await userEvent.click(screen.getByRole('button', {name: 'Tekshirish va Bandni hisoblash'}));
}

describe('a checked task shows as done before, with how many times', () => {
  it('reading passage: nothing before, then "1 marta", then "2 marta" after another try', async () => {
    show();
    expect(screen.queryByText(/marta bajarilgan/)).toBeNull();

    await answerFirstAndCheck();
    expect(await screen.findByText('Oldin 1 marta bajarilgan')).toBeInTheDocument();
    expect(screen.getByRole('tab', {name: /Passage 1/})).toHaveTextContent('1×');

    await userEvent.click(screen.getByRole('button', {name: 'Qaytadan yechish'}));
    await answerFirstAndCheck();
    expect(await screen.findByText('Oldin 2 marta bajarilgan')).toBeInTheDocument();

    // Saved in the learner's progress, so it syncs and survives a reload.
    const saved = JSON.parse(localStorage.getItem('le:v1:learner:u-done') ?? '{}');
    expect(Object.values(saved.attempts)).toEqual([expect.objectContaining({times: 2, first: '2026-12-04'})]);
  });
});
