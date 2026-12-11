import { Component, OnInit } from '@angular/core';

import { AppService } from '../../shared/services/app.service';
import { UserTripService } from '../../shared/services/user-trip.service';
import { APP_STAGE, DEFAULT_APP_STAGE, FLAG_NEW_ISSUE_FLOW, FLAG_USE_2nd_SHAPE_PROVIDER } from '../../config/constants';
import { OJPHelpers } from '../../helpers/ojp-helpers';

@Component({
  selector: 'journey-search',
  templateUrl: './journey-search.component.html',
  styleUrls: ['./journey-search.component.scss'],
})
export class JourneySearchComponent implements OnInit {
  public queryParams: Record<string, string>;

  constructor(public appService: AppService, public userTripService: UserTripService) {
    this.queryParams = this._computeTabQueryParams(DEFAULT_APP_STAGE);
  }

  ngOnInit(): void {
    const sectionTitle = 'TripRequest';
    this.appService.updatePageTitle(sectionTitle, this.userTripService.currentAppStage);

    this.userTripService.stageChanged.subscribe(newStage => {
      this.queryParams = this._computeTabQueryParams(newStage);
      this.appService.updatePageTitle(sectionTitle, this.userTripService.currentAppStage);
    });
  }

  private _computeTabQueryParams(stage: APP_STAGE): Record<string, string> {
    const queryParams: Record<string, string> = {};
    if (stage !== DEFAULT_APP_STAGE) {
      queryParams['stage'] = stage;
    }

    const currentQueryParams = new URLSearchParams(document.location.search);
    const userVersion = currentQueryParams.get('v');
    if (userVersion) {
      queryParams['v'] = userVersion;
    }

    if (FLAG_USE_2nd_SHAPE_PROVIDER) {
      queryParams['shapes'] = 'yes';
    }
    if (FLAG_NEW_ISSUE_FLOW) {
      queryParams['new-issue-flow'] = 'yes';
    }

    return queryParams;
  }

  public onActiveTabClick(): void {
    OJPHelpers.resetTabNavigation('search');
  }
}
