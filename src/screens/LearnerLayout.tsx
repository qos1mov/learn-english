import {useEffect} from 'react';
import {Navigate, Outlet, useLocation, useParams} from 'react-router';
import {Theme} from '@curialy/ui/theme';
import {getTrack} from '../content/index';
import {currentDay} from '../lib/clock';
import {learnTheme} from '../theme/themes';
import {BottomTabs} from '../components/BottomTabs';
import {useLearnerSession} from '../state/session';
import {useNavLayout} from '../state/navLayout';
import {useProgress} from '../state/ProgressContext';
import {useActivityTracker} from '../lib/useActivityTracker';
import type {LearnerCtx} from './learnerContext';

/**
 * Everything under #/learn/:learnerId. Requires an authenticated session.
 */
export function LearnerLayout() {
  const {learnerId} = useParams();
  const {pathname} = useLocation();
  const session = useLearnerSession();
  const navLayout = useNavLayout();
  const {ensureLearner, pullFromServer} = useProgress();
  const allowed = Boolean(session && learnerId === session.userId);

  useEffect(() => {
    if (session && allowed) {
      ensureLearner(session.userId, session.trackId);
      void pullFromServer(session.userId);
    }
  }, [session, allowed, ensureLearner, pullFromServer]);

  // Every hook runs before the early returns: on logout session turns null and
  // returning before a hook would render fewer hooks (React error #300).
  const today = currentDay();
  useActivityTracker(session?.userId ?? '', today, allowed);

  if (!session) return <Navigate to="/" replace />;
  if (!allowed) return <Navigate to={`/learn/${session.userId}`} replace />;

  const track = getTrack(session.trackId);
  const learner = {id: session.userId, name: session.displayName};
  const ctx: LearnerCtx = {learner, track, today};
  const inPlayer = /\/lesson\//.test(pathname);
  return (
    <Theme theme={learnTheme} mode="light">
      <div className="app-frame" data-track={track.id} data-nav={navLayout}>
        <Outlet context={ctx} />
        {inPlayer ? null : <BottomTabs learnerId={learner.id} track={track} today={today} />}
      </div>
    </Theme>
  );
}
