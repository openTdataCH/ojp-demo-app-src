import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';

import { AppService } from '../shared/services/app.service';
import { DEFAULT_APP_STAGE, FLAG_NEW_ISSUE_FLOW, FLAG_USE_2nd_SHAPE_PROVIDER, OJP_VERSION } from '../config/constants';
import { StationBoardService } from './station-board.service';
import { OJPHelpers } from '../helpers/ojp-helpers';
import { UserTripService } from '../shared/services/user-trip.service';

@Component({
  selector: 'station-board',
  templateUrl: './station-board.component.html',
  styleUrls: ['./station-board.component.scss'],
})
export class StationBoardComponent implements OnInit, OnDestroy {
  public routeQueryParams: Record<string, string>;
  private stageSubscription: Subscription | null = null;

  constructor(public appService: AppService, private userTripService: UserTripService, private stationBoardService: StationBoardService) {
    this.routeQueryParams = {};
  }

  ngOnInit(): void {
    const sectionTitle = 'StopEventRequest';
    this.appService.updatePageTitle(sectionTitle, this.userTripService.currentAppStage);

    this.stageSubscription = this.stationBoardService.stageChanged.subscribe(newStage => {
      const queryParams = new URLSearchParams(this.routeQueryParams);

      if (newStage === DEFAULT_APP_STAGE) {
        if (queryParams.get('stage') !== null) {
          queryParams.delete('stage');
        }
      } else {
        queryParams.set('stage', newStage);
      }

      this.appService.updatePageTitle(sectionTitle, this.userTripService.currentAppStage);

      this.updateRouteQueryParams(queryParams);
    });

    this.updateRouteQueryParams(new URLSearchParams());
  }

  ngOnDestroy(): void {
    this.stageSubscription?.unsubscribe();
  }

  private updateRouteQueryParams(queryParams: URLSearchParams) {
    const isOJPv1 = OJP_VERSION === '1.0';
    if (isOJPv1) {
      queryParams.set('v', '1');
    }
    if (FLAG_USE_2nd_SHAPE_PROVIDER) {
      queryParams.set('shapes', 'yes');
    }
    if (FLAG_NEW_ISSUE_FLOW) {
      queryParams.set('new-issue-flow', 'yes');
    }

    this.routeQueryParams = Object.fromEntries(queryParams.entries());
  }

  public onActiveTabClick(): void {
    OJPHelpers.resetTabNavigation('board');
  }
}
