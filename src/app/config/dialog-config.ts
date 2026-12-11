import type { SbbDialogConfig } from '@sbb-esta/angular/dialog';

import { isSmallScreen } from '../helpers/screen-helpers';

export function getDialogConfig(): SbbDialogConfig {
  let width = '50vw';
  if (isSmallScreen()) {
    width = '90vw';
  }

  const config: SbbDialogConfig = {
    position: { top: '20px' },
    height: '90vh',
    width,
    maxWidth: width,
  };

  return config;
}
