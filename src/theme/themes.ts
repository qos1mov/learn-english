import {defineTheme} from '@curialy/ui/theme';
import {themes} from '../ui-themes';

/**
 * "Grammar in colour" — see DESIGN.md.
 * Three themes from one base: learner (Group 1 + home), kids (Group 2), teacher (desktop).
 */
const heading = {family: 'Baloo 2', fallbacks: '"Trebuchet MS", system-ui, sans-serif'};
const body = {family: 'Lexend', fallbacks: '"Segoe UI", system-ui, sans-serif'};

const surfaces = {
  // [light, dark]: the same pairs as src/theme/tokens.css (--page, --paper, --ink, --slate, --track-g1).
  '--color-background-body': ['#F3F7FF', '#0E131D'],
  '--color-background-surface': ['#FFFFFF', '#171F2E'],
  '--color-background-card': ['#FFFFFF', '#171F2E'],
  '--color-text-primary': ['#172033', '#E6EBF5'],
  '--color-text-secondary': ['#475069', '#A9B3C7'],
  '--focus-outline-width': '3px',
  '--focus-outline-offset': '2px',
  '--focus-outline-color': ['#1D5FD1', '#7AA7FF'],
} satisfies Record<string, string | [string, string]>;

export const learnTheme = defineTheme({
  name: 'learn',
  extends: themes.butter,
  color: {accent: ['#1D5FD1', '#7AA7FF'], neutralStyle: 'cool'},
  typography: {heading, body, scale: {base: 17, ratio: 1.2}},
  radius: {base: 8, multiplier: 1.5},
  motion: {character: 'standard'},
  tokens: {
    ...surfaces,
    // Touch-sized controls: 36 / 44 / 52 px
    '--size-element-sm': '36px',
    '--size-element-md': '44px',
    '--size-element-lg': '52px',
  },
});
