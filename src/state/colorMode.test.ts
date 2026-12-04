import {getColorMode, resolveMode, setColorMode} from './colorMode';

describe('light / dark mode', () => {
  it('saves the choice and marks <html> so the tokens switch', () => {
    setColorMode('dark');
    expect(getColorMode()).toBe('dark');
    expect(document.documentElement.dataset.mode).toBe('dark');
    expect(localStorage.getItem('le:v1:color-mode')).toBe('dark');
    setColorMode('light');
    expect(document.documentElement.dataset.mode).toBe('light');
  });

  it("'system' follows the phone", () => {
    const mm = vi.fn((q: string) => ({matches: q.includes('dark'), addEventListener() {}, removeEventListener() {}}));
    vi.stubGlobal('matchMedia', mm);
    expect(resolveMode('system')).toBe('dark');
    vi.unstubAllGlobals();
  });
});
