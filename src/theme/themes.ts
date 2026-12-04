import {defineTheme} from '@curialy/ui/theme';
import {themes} from '../ui-themes';

/**
 * "Grammar in colour" — see DESIGN.md.
 * Three themes from one base: learner (Group 1 + home), kids (Group 2), teacher (desktop).
 */
const heading = {family: 'Nunito', fallbacks: '"Trebuchet MS", system-ui, sans-serif'};
const body = {family: 'Nunito', fallbacks: '"Segoe UI", system-ui, sans-serif'};

const surfaces = {
  // [light, dark]: the same pairs as src/theme/tokens.css (--page, --paper, --ink, --slate, --track-g1).
  '--color-background-body': ['#FFFFFF', '#131F24'],
  '--color-background-surface': ['#FFFFFF', '#131F24'],
  '--color-background-card': ['#FFFFFF', '#131F24'],
  '--color-text-primary': ['#3C3C3C', '#F1F7FB'],
  '--color-text-secondary': ['#6F6F6F', '#9FB0B8'],
  '--focus-outline-width': '3px',
  '--focus-outline-offset': '2px',
  '--focus-outline-color': ['#1CB0F6', '#49C0F8'],
} satisfies Record<string, string | [string, string]>;

export const learnTheme = defineTheme({
  name: 'learn',
  extends: themes.butter,
  color: {accent: ['#58CC02', '#58CC02'], neutralStyle: 'cool'},
  typography: {heading, body, scale: {base: 17, ratio: 1.2}},
  radius: {base: 12, multiplier: 1.5},
  motion: {character: 'standard'},
  tokens: {
    ...surfaces,
    // Touch-sized controls: 36 / 44 / 52 px
    '--size-element-sm': '36px',
    '--size-element-md': '44px',
    '--size-element-lg': '52px',
  },
  // Chunky, pressable buttons: a solid fill sitting on a darker "lip" that the press sinks into.
  components: {
    'progress-bar-track': {
      base: {backgroundColor: 'var(--line)', borderRadius: '999px'},
    },
    'progress-bar-fill': {
      base: {borderRadius: '999px', boxShadow: 'inset 0 -4px 0 rgb(255 255 255 / 0.25)'},
    },
    button: {
      base: {
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
        borderRadius: '16px',
        transition: 'transform 80ms ease, box-shadow 80ms ease, filter 150ms ease',
        ':active': {transform: 'translateY(4px)', boxShadow: 'none'},
      },
      'variant:primary': {
        backgroundColor: 'var(--duo-green)',
        color: '#FFFFFF',
        boxShadow: '0 4px 0 var(--duo-green-lip)',
        ':hover': {backgroundColor: 'var(--duo-green-hover)'},
      },
      'variant:accent': {
        backgroundColor: 'var(--duo-blue)',
        color: '#FFFFFF',
        boxShadow: '0 4px 0 var(--duo-blue-lip)',
        ':hover': {filter: 'brightness(1.06)'},
      },
      'variant:orange': {
        backgroundColor: 'var(--duo-orange)',
        color: '#FFFFFF',
        boxShadow: '0 4px 0 var(--duo-orange-lip)',
      },
      'variant:destructive': {
        backgroundColor: 'var(--duo-red)',
        color: '#FFFFFF',
        boxShadow: '0 4px 0 var(--duo-red-lip)',
      },
      'variant:secondary': {
        backgroundColor: 'var(--paper)',
        color: 'var(--track-g1)',
        border: '2px solid var(--line)',
        boxShadow: '0 4px 0 var(--duo-lip)',
        ':hover': {backgroundColor: 'var(--duo-hover)'},
      },
      'variant:neutral': {
        backgroundColor: 'var(--paper)',
        color: 'var(--slate)',
        border: '2px solid var(--line)',
        boxShadow: '0 4px 0 var(--duo-lip)',
      },
      'variant:ghost': {
        color: 'var(--track-g1)',
        ':active': {transform: 'none'},
      },
    },
  },
});
