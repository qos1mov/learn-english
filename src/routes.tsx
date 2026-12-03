import {lazy, Suspense, type ReactNode} from 'react';
import {createHashRouter, Navigate, type RouteObject} from 'react-router';

/*
 * Every route screen is code-split into its own chunk so the initial entry bundle stays small.
 */
const Home = lazy(() => import('./screens/Home').then(m => ({default: m.Home})));
const LearnerLayout = lazy(() => import('./screens/LearnerLayout').then(m => ({default: m.LearnerLayout})));
const LearnerHome = lazy(() => import('./screens/LearnerHome').then(m => ({default: m.LearnerHome})));
const LessonPlayer = lazy(() => import('./screens/LessonPlayer').then(m => ({default: m.LessonPlayer})));
const ReviewSession = lazy(() => import('./screens/ReviewSession').then(m => ({default: m.ReviewSession})));
const Words = lazy(() => import('./screens/Words').then(m => ({default: m.Words})));
const Tenses = lazy(() => import('./screens/Tenses').then(m => ({default: m.Tenses})));
const Me = lazy(() => import('./screens/Me').then(m => ({default: m.Me})));
const WritingScreen = lazy(() => import('./screens/WritingScreen').then(m => ({default: m.WritingScreen})));
const PlacementScreen = lazy(() => import('./screens/PlacementScreen').then(m => ({default: m.PlacementScreen})));
const ReadingScreen = lazy(() => import('./screens/ReadingScreen').then(m => ({default: m.ReadingScreen})));
const ListeningScreen = lazy(() => import('./screens/ListeningScreen').then(m => ({default: m.ListeningScreen})));
const SpeakingScreen = lazy(() => import('./screens/SpeakingScreen').then(m => ({default: m.SpeakingScreen})));
const IeltsGate = lazy(() => import('./components/IeltsGate').then(m => ({default: m.IeltsGate})));
const GuidedDayScreen = lazy(() => import('./screens/GuidedDayScreen').then(m => ({default: m.GuidedDayScreen})));
const DailyReportScreen = lazy(() => import('./screens/DailyReportScreen').then(m => ({default: m.DailyReportScreen})));
const LevelExamScreen = lazy(() => import('./screens/LevelExamScreen').then(m => ({default: m.LevelExamScreen})));

function ScreenLoading() {
  return (
    <main className="screen tab-screen" id="main" aria-busy="true">
      <p className="muted" role="status">
        Loading…
      </p>
    </main>
  );
}

const load = (node: ReactNode) => <Suspense fallback={<ScreenLoading />}>{node}</Suspense>;

/** The route table, exported so tests can mount it in a memory router. */
export const routes: RouteObject[] = [
  {path: '/', element: load(<Home />)},
  {
    path: '/learn/:learnerId',
    element: load(<LearnerLayout />),
    children: [
      {index: true, element: load(<LearnerHome />)},
      {path: 'lesson/:lessonId', element: load(<LessonPlayer />)},
      {path: 'review', element: load(<ReviewSession />)},
      {path: 'tenses', element: load(<Tenses />)},
      {path: 'words', element: load(<Words />)},
      {path: 'writing', element: load(<WritingScreen />)},
      {path: 'placement', element: load(<PlacementScreen />)},
      {path: 'reading', element: load(<IeltsGate><ReadingScreen /></IeltsGate>)},
      {path: 'listening', element: load(<IeltsGate><ListeningScreen /></IeltsGate>)},
      {path: 'speaking', element: load(<IeltsGate><SpeakingScreen /></IeltsGate>)},
      {path: 'today', element: load(<GuidedDayScreen />)},
        {path: 'report', element: load(<DailyReportScreen />)},
      {path: 'exam', element: load(<LevelExamScreen />)},
      {path: 'me', element: load(<Me />)},
    ],
  },
  {path: '*', element: <Navigate to="/" replace />},
];

export const router = createHashRouter(routes);
