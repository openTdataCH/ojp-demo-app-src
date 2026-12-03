import { Breakpoints } from '@angular/cdk/layout';
import type { SbbDialogConfig } from '@sbb-esta/angular/dialog';

export function getDialogConfig(): SbbDialogConfig {
  const smallScreenQuery = `${Breakpoints.XSmall}, ${Breakpoints.Small}`;
  let width = '50vw';
  if (window.matchMedia(smallScreenQuery).matches) {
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
