import {useEffect} from 'react';
import {Navigate, Outlet, useLocation, useParams} from 'react-router';
import {getTrack} from '../content/index';
import {currentDay} from '../lib/clock';
import {AppTheme} from '../components/AppTheme';
import {BottomTabs} from '../components/BottomTabs';
import {useLearnerSession} from '../state/session';
import {useNavLayout} from '../state/navLayout';
import {useProgress} from '../state/ProgressContext';
import {useActivityTracker} from '../lib/useActivityTracker';
import {applySyncedSettings, migrateLocalToProgress} from '../state/syncLocal';
import type {LearnerCtx} from './learnerContext';

/**
 * Everything under #/learn/:learnerId. Requires an authenticated session.
 */
export function LearnerLayout() {
  const {learnerId} = useParams();
  const {pathname} = useLocation();
  const session = useLearnerSession();
  const navLayout = useNavLayout();
  const {ensureLearner, pullFromServer, get} = useProgress();
  const allowed = Boolean(session && learnerId === session.userId);
  const today = currentDay();

  useEffect(() => {
    if (session && allowed) {
      ensureLearner(session.userId, session.trackId);
      migrateLocalToProgress(session.userId, today);
      void pullFromServer(session.userId);
    }
  }, [session, allowed, ensureLearner, pullFromServer, today]);

  // Light/dark and nav bar chosen on another phone (arrives with the pull) apply here too.
  const synced = session && allowed ? get(session.userId, session.trackId).settings : null;
  const syncedColor = synced?.colorMode;
  const syncedNav = synced?.navLayout;
  useEffect(() => {
    applySyncedSettings({colorMode: syncedColor, navLayout: syncedNav});
  }, [syncedColor, syncedNav]);

  // Every hook runs before the early returns: on logout session turns null and
  // returning before a hook would render fewer hooks (React error #300).
  useActivityTracker(session?.userId ?? '', today, allowed);

  if (!session) return <Navigate to="/" replace />;
  if (!allowed) return <Navigate to={`/learn/${session.userId}`} replace />;

  const track = getTrack(session.trackId);
  const learner = {id: session.userId, name: session.displayName};
  const ctx: LearnerCtx = {learner, track, today};
  const inPlayer = /\/lesson\//.test(pathname);
  return (
    <AppTheme>
      <div className="app-frame" data-track={track.id} data-nav={navLayout}>
        <Outlet context={ctx} />
        {inPlayer ? null : <BottomTabs learnerId={learner.id} track={track} today={today} />}
      </div>
    </AppTheme>
  );
}
