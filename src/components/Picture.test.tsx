import {render} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {Picture} from './Picture';

describe('Picture', () => {
  it('renders an icon as an svg <use> into the sprite', () => {
    const {container} = render(<Picture value="icon:apple" label="olma" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('olma');
    expect(svg?.querySelector('use')?.getAttribute('href')).toMatch(/icons\/pictures\.svg#pic-apple$/);
  });

  it('hides a decorative icon from assistive tech', () => {
    const {container} = render(<Picture value="icon:apple" label="" />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders nothing for an invalid icon name', () => {
    const {container} = render(<Picture value="icon:Bad Name" label="x" />);
    expect(container.firstChild).toBeNull();
  });

  it('has a fixed square size per slot', () => {
    const {container} = render(<Picture value="icon:apple" label="" size="lg" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('56');
    expect(svg?.getAttribute('height')).toBe('56');
  });

  it('keeps colour swatches', () => {
    const {container} = render(<Picture value="swatch:#ff0000" label="qizil" />);
    expect(container.querySelector('.picture-swatch')).not.toBeNull();
  });
});
