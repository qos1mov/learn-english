import {CheckCircleIcon, CheckIcon, ExclamationTriangleIcon, InformationCircleIcon, XMarkIcon} from '@heroicons/react/24/outline';
import type {CheckResult, Finding} from '../lib/writingEngine';

const SEVERITY_LABEL: Record<Finding['severity'], string> = {error: 'Xato', warning: 'E\u2019tibor bering', tip: 'Maslahat'};

function FixCard({f, text}: {f: Finding; text: string}) {
  const Icon = f.severity === 'tip' ? InformationCircleIcon : ExclamationTriangleIcon;
  const fragment = text.slice(f.start, f.end);
  return (
    <li className={`offline-issue is-${f.severity === 'error' ? 'error' : 'hint'}`} data-rule={f.rule}>
      <strong>
        <Icon aria-hidden="true" width={18} height={18} style={{verticalAlign: 'text-bottom'}} /> {SEVERITY_LABEL[f.severity]}:
      </strong>{' '}
      {fragment ? <span style={{textDecoration: 'underline', textUnderlineOffset: 3}}>{fragment}</span> : null} {f.messageUz}
      {f.fix !== undefined && f.certain ? <span className="muted"> To\u2018g\u2018risi: {f.fix || '(o\u2018chiring)'}</span> : null}
    </li>
  );
}

/** Instant, rule-based feedback: what is right, 1-3 fixes, level criteria and a corrected version. No score. */
export function WritingCheckPanel({result, text}: {result: CheckResult; text: string}) {
  const corrected = result.rewrite.trim() !== text.trim();
  return (
    <section className="offline-result" aria-live="polite" data-testid="check-feedback" aria-labelledby="check-title">
      <h2 className="section-title" id="check-title">Tekshiruv natijasi</h2>
      {result.strengths.length > 0 ? (
        <div>
          <strong>
            <CheckCircleIcon aria-hidden="true" width={18} height={18} style={{verticalAlign: 'text-bottom'}} /> Yaxshi
          </strong>
          <ul className="next-steps">
            {result.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {result.topFixes.length > 0 ? (
        <div>
          <strong>Tuzatish</strong>
          <ul className="offline-issue-list">
            {result.topFixes.map((f, i) => (
              <FixCard key={`${f.rule}-${i}`} f={f} text={text} />
            ))}
          </ul>
        </div>
      ) : (
        <p>Xato topilmadi.</p>
      )}
      {result.moreFixes.length > 0 ? (
        <details>
          <summary>Yana {result.moreFixes.length} ta tavsiya</summary>
          <ul className="offline-issue-list">
            {result.moreFixes.map((f, i) => (
              <FixCard key={`more-${f.rule}-${i}`} f={f} text={text} />
            ))}
          </ul>
        </details>
      ) : null}
      <div>
        <strong>Daraja mezonlari</strong>
        <ul className="next-steps">
          {result.criteria.map((c, i) => (
            <li key={i}>
              {c.passed ? (
                <CheckIcon role="img" aria-label="Bajarildi" width={16} height={16} />
              ) : (
                <XMarkIcon role="img" aria-label="Hali emas" width={16} height={16} />
              )}{' '}
              {c.labelUz}
            </li>
          ))}
        </ul>
      </div>
      {corrected ? (
        <details>
          <summary>Tuzatilgan variant</summary>
          <p lang="en">{result.rewrite}</p>
        </details>
      ) : null}
    </section>
  );
}
