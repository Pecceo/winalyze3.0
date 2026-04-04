import React, { useEffect, useState } from 'react';

import { BirthDatePickerDialog } from '@/modules/auth/components/BirthDatePickerDialog';

import { COPY } from '../constants';
import { useUpdateProfile } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

interface Props {
  visible: boolean;
  onClose: () => void;
  initialValue?: string | null;
}

export function BirthDateModal({ visible, onClose, initialValue }: Props) {
  const [error, setError] = useState('');
  const updateProfile = useUpdateProfile();

  useEffect(() => {
    if (!visible) return;
    setError('');
  }, [visible]);

  return (
    <BirthDatePickerDialog
      visible={visible}
      title={COPY.birthDateTitle}
      confirmLabel={COPY.birthDateCta}
      value={initialValue}
      error={error}
      loading={updateProfile.isPending}
      onClose={onClose}
      onConfirm={async (iso) => {
        setError('');
        try {
          await updateProfile.mutateAsync({ birth_date: iso });
          showToast(COPY.birthDateSaved);
          onClose();
        } catch (err) {
          const message = mapErrorToUserMessage(err);
          setError(message);
        }
      }}
    />
  );
}
