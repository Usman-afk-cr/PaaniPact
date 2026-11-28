import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Ban, Check, CheckCheck, Repeat, ShieldAlert, X } from 'lucide-react';
import { Button, FormField, Modal, errorMessage } from '../ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { availableActions, requestService } from '../../api/requestService';
import { useForm } from '../../hooks/useForm';
import { dateNotBefore, maxLength, required } from '../../utils/validators';
import { isoDateFromToday, todayIso } from '../../utils/format';
import './requests.css';

const ACTION_UI = {
  accept: { icon: Check, variant: 'primary' },
  acceptProposal: { icon: Check, variant: 'primary' },
  propose: { icon: Repeat, variant: 'secondary' },
  complete: { icon: CheckCheck, variant: 'primary' },
  reject: { icon: X, variant: 'danger' },
  cancel: { icon: Ban, variant: 'secondary' },
};

/** Dialog that collects a message (and a new date/time when proposing). */
function ActionDialog({ action, request, onClose, onDone }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const isPropose = action === 'propose';
  const needsReason = action === 'reject';

  const rules = useMemo(
    () => ({
      message: needsReason ? [required('validation.reasonRequired'), maxLength(300)] : [maxLength(300)],
      ...(isPropose ? { proposedDate: [required(), dateNotBefore(todayIso())], proposedTime: [required()] } : {}),
    }),
    [isPropose, needsReason],
  );
  const { values, errors, submitting, handleChange, handleSubmit } = useForm(
    { message: '', proposedDate: isoDateFromToday(1), proposedTime: request.requestedTime },
    rules,
  );

  const submit = handleSubmit(async (formValues) => {
    try {
      await requestService.act(request.id, action, formValues);
      toast.success(t(`requests.actionDone.${action}`, { id: request.id }));
      onDone();
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={t(`requests.actionTitle.${action}`, { id: request.id })}
      description={user.role === 'admin' ? t('requests.adminActingNote') : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="action-form" variant={ACTION_UI[action].variant === 'danger' ? 'danger' : 'primary'} loading={submitting} icon={ACTION_UI[action].icon}>
            {t(`requests.actions.${action}`)}
          </Button>
        </>
      }
    >
      <form id="action-form" className="form-grid" onSubmit={submit} noValidate>
        {isPropose && (
          <>
            <FormField label={t('requests.newDate')} required error={errors.proposedDate}>
              {(p) => <input {...p} className="input" type="date" min={todayIso()} name="proposedDate" value={values.proposedDate} onChange={handleChange} />}
            </FormField>
            <FormField label={t('requests.newTime')} required error={errors.proposedTime}>
              {(p) => <input {...p} className="input" type="time" name="proposedTime" value={values.proposedTime} onChange={handleChange} />}
            </FormField>
          </>
        )}
        <FormField
          label={needsReason ? t('requests.reason') : t('requests.messageToOther')}
          required={needsReason}
          error={errors.message}
          hint={needsReason ? undefined : t('common.optional')}
          className="field--full"
        >
          {(p) => <textarea {...p} className="input" name="message" value={values.message} onChange={handleChange} placeholder={t(`requests.messageHint.${action}`)} />}
        </FormField>
      </form>
    </Modal>
  );
}

/**
 * Buttons for the actions the logged-in user may take on a request right now
 * (owner: accept / reject / propose / complete; farmer: accept new time / cancel; admin: all).
 */
export function RequestActions({ request, onChanged, size = 'md' }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(null);
  const actions = availableActions(request, user);

  if (!actions.length) return null;

  // Accept / accept-proposal / complete happen in one click; the others ask for details.
  const run = async (action) => {
    if (['reject', 'propose', 'cancel'].includes(action) || (user.role === 'owner' && action === 'accept') || user.role === 'admin') {
      setDialog(action);
      return;
    }
    setBusy(action);
    try {
      await requestService.act(request.id, action);
      toast.success(t(`requests.actionDone.${action}`, { id: request.id }));
      onChanged?.();
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="req-actions">
      {user.role === 'admin' && (
        <p className="req-actions__admin">
          <ShieldAlert size={14} aria-hidden="true" /> {t('requests.adminInterventionHint')}
        </p>
      )}
      <div className="req-actions__buttons">
        {actions.map((action) => {
          const ui = ACTION_UI[action];
          return (
            <Button key={action} size={size} variant={ui.variant} icon={ui.icon} loading={busy === action} onClick={() => run(action)}>
              {t(`requests.actions.${action}`)}
            </Button>
          );
        })}
      </div>
      {dialog && (
        <ActionDialog
          action={dialog}
          request={request}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            onChanged?.();
          }}
        />
      )}
    </div>
  );
}
