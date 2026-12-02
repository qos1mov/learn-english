import {Link} from 'react-router';
import {accuracyPercent, emptyDailyActivity, formatDuration} from '../lib/activity';
import {formatDay} from '../lib/dates';
import {useProgress} from '../state/ProgressContext';
import {useLearner} from './learnerContext';

export function DailyReportScreen() {
  const {learner, track, today} = useLearner();
  const {get} = useProgress();
  const p = get(learner.id, track.id);
  const activityMap = p.activity ?? {};
  const todayStats = activityMap[today] ?? emptyDailyActivity();
  const acc = accuracyPercent(todayStats);
  const recentDays = Object.keys(activityMap).sort().reverse().slice(0, 7);

  return (
    <main className="screen tab-screen" id="main">
      <header className="screen-head">
        <div>
          <h1 className="screen-title">Kunlik hisobot · Daily report</h1>
          <p className="muted">{formatDay(today)}</p>
        </div>
        <Link className="ielts-hub-placement" to={`/learn/${learner.id}/me`}>
          ← Profilga qaytish
        </Link>
      </header>

      <section className="me-section" aria-labelledby="today-report-title">
        <h2 className="section-title" id="today-report-title">
          Bugungi natija
        </h2>
        <dl className="stat-grid">
          <div className="stat">
            <dt>Ilova ochiq vaqti</dt>
            <dd>{formatDuration(todayStats.openSeconds)}</dd>
          </div>
          <div className="stat">
            <dt>Haqiqiy faol vaqt</dt>
            <dd>{formatDuration(todayStats.activeSeconds)}</dd>
          </div>
          <div className="stat">
            <dt>Chiqib ketishlar</dt>
            <dd>{todayStats.timesLeft}</dd>
          </div>
          <div className="stat">
            <dt>Javoblar / Aniqlik</dt>
            <dd>{todayStats.answers}{acc !== null ? ` (${acc}%)` : ''}</dd>
          </div>
          <div className="stat">
            <dt>Juda tez javoblar</dt>
            <dd>{todayStats.tooFastAnswers}</dd>
          </div>
        </dl>
      </section>

      <section className="me-section" aria-labelledby="tracking-notice-title">
        <h2 className="section-title" id="tracking-notice-title">
          Nima kuzatiladi?
        </h2>
        <p>
          Faqat shu ilova ichidagi o‘qish faolligingiz hisoblanadi: ekran ochiq va fokusda bo‘lib, oxirgi 90 soniyada harakat yoki audio ijro bo‘lgandagina faol vaqt yoziladi. Shuningdek, tabdan chiqish soni, javoblar, aniqlik va 1.5 soniyadan tez bosilgan javoblar qayd etiladi.
        </p>
        <p className="muted">
          Ilovadan tashqarida (boshqa saytlar, brauzer tarixi yoki qurilma fayllari) hech narsa kuzatilmaydi.
        </p>
      </section>

      <section className="me-section" aria-labelledby="history-report-title">
        <h2 className="section-title" id="history-report-title">
          So‘nggi 7 kun
        </h2>
        {recentDays.length === 0 ? (
          <p className="muted">Hali kunlik ma’lumot yig‘ilmagan. Bugun bir mashq bajaring.</p>
        ) : (
          <div style={{overflowX: 'auto'}}>
            <table style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.92rem'}}>
              <thead>
                <tr style={{borderBottom: '1px solid var(--line)'}}>
                  <th style={{padding: '8px 6px'}}>Kun</th>
                  <th style={{padding: '8px 6px'}}>Faol</th>
                  <th style={{padding: '8px 6px'}}>Ochiq</th>
                  <th style={{padding: '8px 6px'}}>Chiqish</th>
                  <th style={{padding: '8px 6px'}}>Javob</th>
                  <th style={{padding: '8px 6px'}}>Aniqlik</th>
                  <th style={{padding: '8px 6px'}}>Tez</th>
                </tr>
              </thead>
              <tbody>
                {recentDays.map(day => {
                  const d = activityMap[day];
                  const dayAcc = accuracyPercent(d);
                  return (
                    <tr key={day} style={{borderBottom: '1px solid var(--line)'}}>
                      <td style={{padding: '8px 6px'}}>{formatDay(day)}</td>
                      <td style={{padding: '8px 6px'}}>{formatDuration(d.activeSeconds)}</td>
                      <td style={{padding: '8px 6px'}}>{formatDuration(d.openSeconds)}</td>
                      <td style={{padding: '8px 6px'}}>{d.timesLeft}</td>
                      <td style={{padding: '8px 6px'}}>{d.answers}</td>
                      <td style={{padding: '8px 6px'}}>{dayAcc !== null ? `${dayAcc}%` : '—'}</td>
                      <td style={{padding: '8px 6px'}}>{d.tooFastAnswers}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
