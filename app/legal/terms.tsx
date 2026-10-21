import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';

export default function TermsScreen(): React.ReactElement {
  return <AuthLegalDocumentScreen documentKey="terms" fallbackHref="/homepage/home" />;
}
