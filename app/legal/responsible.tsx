import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';

export default function ResponsibleScreen(): React.ReactElement {
  return <AuthLegalDocumentScreen documentKey="responsibleGaming" fallbackHref="/homepage/home" />;
}
