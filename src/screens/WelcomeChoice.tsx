import {useNavigate} from 'react-router';
import {Button} from '@curialy/ui/Button';
import {saveOnboarding, type StartChoice} from '../lib/onboarding';

export interface WelcomeChoiceProps {
  learnerId: string;
  name: string;
  firstLessonHref: string;
  placementHref: string;
  onChosen?: (choice: StartChoice) => void;
}

/** First-run screen: one tap to lesson 1, or the placement test. Uzbek only. */
export function WelcomeChoice({learnerId, name, firstLessonHref, placementHref, onChosen}: WelcomeChoiceProps) {
  const navigate = useNavigate();
  const choose = (choice: StartChoice, href: string) => {
    saveOnboarding(learnerId, choice);
    onChosen?.(choice);
    navigate(href);
  };
  return (
    <main className="screen tab-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">Xush kelibsiz, {name}!</h1>
      </header>
      <section className="card placement-card" aria-label="Qayerdan boshlaymiz">
        <p className="placement-lead">
          Ingliz tilini endi boshlayapsizmi? Birinchi dars 5–10 daqiqa davom etadi va hammasi o‘zbek tilida tushuntiriladi.
        </p>
        <Button label="Noldan boshlayman" variant="primary" size="lg" width="100%" onClick={() => choose('zero', firstLessonHref)} />
        <p className="placement-lead muted">Biroz bilsangiz, qisqa test qayerdan boshlashni tavsiya qiladi.</p>
        <Button label="Darajamni aniqlash" variant="secondary" size="lg" width="100%" onClick={() => choose('placement', placementHref)} />
      </section>
    </main>
  );
}
