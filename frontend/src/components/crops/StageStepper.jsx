import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { CROP_STAGES } from '../../utils/constants';
import { tv } from '../../utils/format';

/** Visual timeline of crop growth stages (Sowing → Harvest). */
export function StageStepper({ stage, compact = false }) {
  const { t } = useTranslation();
  const currentIndex = CROP_STAGES.indexOf(stage);

  return (
    <ol className={`stepper ${compact ? 'stepper--compact' : ''}`} aria-label={t('crops.stageLabel', { stage: tv(stage) })}>
      {CROP_STAGES.map((name, index) => {
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'upcoming';
        return (
          <li key={name} className={`stepper__step stepper__step--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="stepper__dot">{state === 'done' && !compact ? <Check size={12} /> : null}</span>
            {!compact && <span className="stepper__label">{tv(name)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
