import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserCheck } from 'lucide-react';
import { Button, FormField, Modal, SelectInput, errorMessage } from '../ui';
import { useToast } from '../../context/ToastContext';
import { tubeWellService } from '../../api/tubeWellService';
import { isolate } from '../../utils/format';

/** Admin: assign a tube well to a registered owner (ownership becomes "pending verification"). */
export function AssignOwnerModal({ tubeWell, owners, onClose }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [ownerId, setOwnerId] = useState(tubeWell?.ownerId ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!tubeWell) return null;

  const submit = async () => {
    if (!ownerId) {
      setError('validation.ownerRequired');
      return;
    }
    setBusy(true);
    try {
      await tubeWellService.assignOwner(tubeWell.id, ownerId);
      toast.success(t('admin.ownerAssigned', { id: tubeWell.id }));
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={t('admin.assignOwnerTitle', { id: tubeWell.id })}
      description={tubeWell.ownerId ? undefined : t('admin.currentlyUnregistered', { name: tubeWell.ownerName, phone: isolate(tubeWell.ownerPhone) })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button icon={UserCheck} onClick={submit} loading={busy}>
            {t('admin.assign')}
          </Button>
        </>
      }
    >
      <FormField label={t('tubeWell.owner')} required error={error} hint={t('admin.assignHint')}>
        {(p) => (
          <SelectInput
            {...p}
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            placeholder={t('tubeWell.selectOwner')}
            options={owners.map((o) => ({ value: o.id, label: `${o.name} (${isolate(o.phone)})` }))}
          />
        )}
      </FormField>
    </Modal>
  );
}
