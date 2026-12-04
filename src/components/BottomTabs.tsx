import {Link, NavLink, useLocation} from 'react-router';
import {ArrowPathIcon, BookOpenIcon, ClockIcon, MapIcon, PencilSquareIcon, UserCircleIcon} from '@heroicons/react/24/outline';
import type {Track} from '../content/types';
import {useProgress} from '../state/ProgressContext';
import {dueCount} from '../state/selectors';

/** Each tab has its own icon colour, like the coloured icons of a Duolingo-style sidebar. */
const TABS = [
  {to: '', label: 'O‘rganish', Icon: MapIcon, color: 'var(--duo-green)'},
  {to: 'review', label: 'Takrorlash', Icon: ArrowPathIcon, color: 'var(--duo-orange)'},
  {to: 'tenses', label: 'Zamonlar', Icon: ClockIcon, color: 'var(--duo-blue)'},
  {to: 'words', label: 'So‘zlar', Icon: BookOpenIcon, color: 'var(--duo-red)'},
  {to: 'writing', label: 'Yozish', Icon: PencilSquareIcon, color: 'var(--duo-purple)'},
  {to: 'me', label: 'Men', Icon: UserCircleIcon, color: 'var(--duo-yellow)'},
] as const;

function activeIndex(pathname: string, base: string): number {
  const rest = pathname.slice(base.length).replace(/^\//, '');
  const i = TABS.findIndex(t => t.to !== '' && rest.startsWith(t.to));
  return i === -1 ? 0 : i;
}

/** Learn · Review · Tenses · Words · Writing · Me, with a highlight that slides to the open tab. */
export function BottomTabs({learnerId, today}: {learnerId: string; track: Track; today: string}) {
  const {get} = useProgress();
  const {pathname} = useLocation();
  const base = `/learn/${learnerId}`;
  const due = dueCount(get(learnerId), today);
  const index = activeIndex(pathname, base);
  return (
    <nav className="tabbar" aria-label="Asosiy menyu">
      <Link to={base} className="tabbar-brand" aria-label="Learn English — bosh sahifa">
        <img className="tabbar-brand-logo" src="./icon.svg" alt="" width={40} height={40} />
        <span className="tabbar-brand-name">Learn English</span>
      </Link>
      <div className="tabbar-inner">
        <span className="tab-indicator" aria-hidden="true" style={{'--tab-index': index} as React.CSSProperties} />
        {TABS.map(({to, label, Icon, color}) => (
          <NavLink
            key={label}
            to={to ? `${base}/${to}` : base}
            end={to === ''}
            className="tab"
            style={{'--tab-color': color} as React.CSSProperties}
          >
            <Icon aria-hidden="true" />
            <span className="tab-label">{label}</span>
            {to === 'review' && due > 0 ? (
              <span className="tab-badge">
                {due}
                <span className="visually-hidden"> ta takrorlash</span>
              </span>
            ) : null}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
