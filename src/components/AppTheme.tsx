import type {ReactNode} from 'react';
import {Theme} from '@curialy/ui/theme';
import {learnTheme} from '../theme/themes';
import {useResolvedMode} from '../state/colorMode';

/** The learner theme in the chosen light / dark mode (Me → Ko‘rinish). */
export function AppTheme({children}: {children: ReactNode}) {
  const mode = useResolvedMode();
  return (
    <Theme theme={learnTheme} mode={mode}>
      {children}
    </Theme>
  );
}
