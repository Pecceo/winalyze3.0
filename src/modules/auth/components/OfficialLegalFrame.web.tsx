import React from 'react';

import { isOfficialWebsiteUrl } from '@/core/auth/links';

import type { OfficialLegalFrameProps } from './OfficialLegalFrame';

export function OfficialLegalFrame({ url, onFailure }: OfficialLegalFrameProps) {
  return (
    <iframe
      data-testid="auth.legal.web"
      title="WinAlyze"
      src={isOfficialWebsiteUrl(url) ? url : undefined}
      onError={onFailure}
      sandbox="allow-same-origin"
      style={frameStyle}
    />
  );
}
const frameStyle = { minHeight: 640, width: '100%', border: 0 };
