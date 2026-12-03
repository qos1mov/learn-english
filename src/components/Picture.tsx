import {audioUrl} from '../lib/speech';

const SPRITE = '/icons/pictures.svg';
const PX = {sm: 20, md: 32, lg: 56} as const;

/**
 * A word's picture: content, never a UI icon. One of:
 * "icon:<name>" for a line icon from public/icons/pictures.svg,
 * "swatch:#hex" for a colour, or a file path under public/.
 * An empty label makes it decorative (the word is written next to it).
 */
export function Picture({value, label, size = 'md'}: {value?: string | null; label: string; size?: 'sm' | 'md' | 'lg'}) {
  if (!value) return null;
  const a11y = label ? {role: 'img' as const, 'aria-label': label} : {'aria-hidden': true as const};
  if (value.startsWith('icon:')) {
    const name = value.slice(5);
    if (!/^[a-z0-9-]+$/.test(name)) return null;
    return (
      <svg className={`picture picture-${size} picture-icon`} width={PX[size]} height={PX[size]} focusable="false" {...a11y}>
        <use href={`${audioUrl(SPRITE)}#pic-${name}`} />
      </svg>
    );
  }
  if (value.startsWith('swatch:')) {
    return <span className={`picture picture-${size} picture-swatch`} {...a11y} style={{background: value.slice(7)}} />;
  }
  if (value.startsWith('/')) {
    return <img className={`picture picture-${size} picture-img`} src={audioUrl(value)} alt={label} />;
  }
  // Legacy: release-1 content still carries emoji pictures. Removed once release 2 (icons only) is current.
  return (
    <span className={`picture picture-${size}`} {...a11y}>
      {value}
    </span>
  );
}
