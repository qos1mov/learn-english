/**
 * Once per login on this phone: copies what older versions kept only in this browser (first-run
 * choice, placement result, recent Guided Days, today's evidence, light/dark and nav bar choice)
 * into the synced progress, so it reaches the server. Then the synced look settings, chosen on
 * another phone, are applied here.
 */
import {addDays, type DayKey} from '../lib/dates';
import {migrateOnboarding} from '../lib/onboarding';
import {migratePlacement} from '../lib/placementStore';
import {migrateGuidedDays} from '../lib/guidedState';
import {migrateEvidence} from '../lib/evidence';
import {GUIDED_DAYS_KEPT, type LearnerProgress} from './model';
import {readProgress, updateProgress} from './progressBridge';
import {getColorMode, hasLocalColorMode, setColorModeLocal} from './colorMode';
import {getNavLayout, hasLocalNavLayout, setNavLayoutLocal} from './navLayout';

export function migrateLocalToProgress(learnerId: string, today: DayKey): void {
  migrateOnboarding(learnerId);
  migratePlacement(learnerId);
  migrateGuidedDays(learnerId, Array.from({length: GUIDED_DAYS_KEPT}, (_, i) => addDays(today, -i)));
  migrateEvidence(learnerId, today);
  const s = readProgress(learnerId).settings;
  const colorMode = s.colorMode === undefined && hasLocalColorMode() ? getColorMode() : undefined;
  const navLayout = s.navLayout === undefined && hasLocalNavLayout() ? getNavLayout() : undefined;
  if (colorMode || navLayout) {
    updateProgress(learnerId, p => ({...p, settings: {...p.settings, ...(colorMode ? {colorMode} : {}), ...(navLayout ? {navLayout} : {})}}));
  }
}

/** The look chosen on any phone, applied on this one. */
export function applySyncedSettings(settings: Pick<LearnerProgress['settings'], 'colorMode' | 'navLayout'>): void {
  if (settings.colorMode) setColorModeLocal(settings.colorMode);
  if (settings.navLayout) setNavLayoutLocal(settings.navLayout);
}
