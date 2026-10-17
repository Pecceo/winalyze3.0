import React from 'react';

import type { ValuebetControlsProps } from './valuebetControls.types';
import { ValuebetControlsContent } from './ValuebetControlsContent';

export type { ValuebetControlsProps } from './valuebetControls.types';

export function ValuebetControls(props: ValuebetControlsProps): React.ReactElement {
  return <ValuebetControlsContent {...props} />;
}
