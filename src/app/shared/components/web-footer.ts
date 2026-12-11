import { Component, OnInit } from '@angular/core';

import * as OJP_Types from 'ojp-shared-types';
import * as OJP from 'ojp-sdk';

import { FLAG_NEW_ISSUE_FLOW, FLAG_USE_2nd_SHAPE_PROVIDER, OJP_VERSION } from '../../config/constants';

type PageModel = {
  lastUpdate: string,
  shapesEnabled: boolean,
  newIssueFlowEnabled: boolean,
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
      newIssueFlowEnabled: FLAG_NEW_ISSUE_FLOW,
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

  public onFeatureChanged(flag: 'shapes' | 'new-issue-flow', enabled: boolean): void {
    const url = new URL(window.location.href);
    if (enabled) {
      url.searchParams.set(flag, 'yes');
    } else {
      url.searchParams.delete(flag);
    }

    window.location.assign(url.toString());
  }
}
