import { Component, OnInit } from '@angular/core';

import * as OJP_Types from 'ojp-shared-types';
import * as OJP from 'ojp-sdk';

import { FLAG_USE_2nd_SHAPE_PROVIDER, OJP_VERSION } from '../../config/constants';

type PageModel = {
  lastUpdate: string,
  shapesEnabled: boolean,
  mapSDK_Versions: {
    ojp: string,
    ojpSharedTypes: string,
    ojpAPI: OJP.OJP_VERSION,
  },
  mapChangelogURLs: {
    ojpDemoApp: string,
    ojpSDK: string,
    ojpSDK_SharedTypes: string,
  }
};

@Component({
  selector: 'web-footer',
  templateUrl: './web-footer.html',
})
export class WebFooterComponent implements OnInit {
  public model: PageModel;

  constructor() {
    this.model = {
      lastUpdate: '11.December 2026',
      shapesEnabled: FLAG_USE_2nd_SHAPE_PROVIDER,
      mapSDK_Versions: {
        ojp: OJP.SDK_VERSION,
        ojpSharedTypes: OJP_Types.VERSION,
        ojpAPI: OJP_VERSION,
      },
      mapChangelogURLs: {
        ojpDemoApp: 'https://github.com/openTdataCH/ojp-demo-app-src/blob/main/CHANGELOG.md',
        ojpSDK: 'https://github.com/openTdataCH/ojp-js/blob/main/CHANGELOG.md',
        ojpSDK_SharedTypes: 'https://github.com/openTdataCH/ojp-shared-types/blob/main/CHANGELOG.md',
      },
    }
  }

  ngOnInit() {

  }

  public onShapesChanged(enabled: boolean): void {
    const url = new URL(window.location.href);
    if (enabled) {
      url.searchParams.set('shapes', 'yes');
    } else {
      url.searchParams.delete('shapes');
    }

    window.location.assign(url.toString());
  }
}
