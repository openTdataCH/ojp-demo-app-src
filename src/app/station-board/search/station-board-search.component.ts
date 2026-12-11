import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { debounceTime, map, Subscription } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';

import { SbbExpansionPanel } from '@sbb-esta/angular/accordion';
import { SbbDialog } from '@sbb-esta/angular/dialog';
import { SbbNotificationToast } from '@sbb-esta/angular/notification-toast';

import * as GeoJSON from 'geojson';

import * as OJP_Types from 'ojp-shared-types';
import * as OJP from 'ojp-sdk';

import { APP_STAGE, APP_STAGEs, DEFAULT_APP_STAGE, FLAG_NEW_ISSUE_FLOW, FLAG_USE_2nd_SHAPE_PROVIDER, OJP_VERSION, REQUESTOR_REF } from '../../config/constants';
import { getDialogConfig } from '../../config/dialog-config';

import { OJPHelpers } from '../../helpers/ojp-helpers';

import { UserTripService } from '../../shared/services/user-trip.service';
import { MapService } from '../../shared/services/map.service';
import { LanguageService } from '../../shared/services/language.service';

import { StationBoardData, StationBoardSearchPlace, StationBoardService } from '../station-board.service';
import { DebugXmlPopoverComponent } from '../../search-form/debug-xml-popover/debug-xml-popover.component';
import { CustomStopEventXMLPopoverComponent } from './custom-stop-event-xml-popover/custom-stop-event-xml-popover.component';
import { EmbedStationBoardPopoverComponent } from './embed-station-board-popover/embed-station-board-popover.component';
import { StationBoardType } from '../types/stop-event';
import { PlaceLocation } from '../../shared/models/place/location';
import { StopPlace } from '../../shared/models/place/stop-place';
import { StopEventResult } from '../../shared/models/stop-event-result';
import { AnyStopEventRequestResponse } from '../../shared/types/_all';
import { JourneyService } from '../../shared/models/journey-service';
import { AnyPlace, PlaceBuilder } from '../../shared/models/place/place-builder';
import { GeoPositionBBOX } from '../../shared/models/geo/geoposition-bbox';
import { DataHelpers } from '../../helpers/data-helpers';

const DEFAULT_SEARCH_RADIUS = 100;

@Component({
  selector: 'station-board-search',
  templateUrl: './station-board-search.component.html',
  styleUrls: ['./station-board-search.component.scss']
})
export class StationBoardSearchComponent implements OnInit, OnDestroy {
  @ViewChild(SbbExpansionPanel, { static: true }) searchPanel: SbbExpansionPanel | undefined;

  public stationBoardType: StationBoardType;

  public searchPlace: StationBoardSearchPlace | null;
  
  public useRadius: boolean = false;
  public radius: number | null = DEFAULT_SEARCH_RADIUS;
  
  private mapSubscriptions = new Subscription();
  private stopEventSearchId = 0;
  
  public searchTime: string;
  
  public appStageOptions: APP_STAGE[];
  public stationBoardTypes: StationBoardType[];
  public isSearching: boolean;

  private queryParams: URLSearchParams;

  public permalinkRelativeURL: string;
  public otherVersionURL: string | null;
  public zvvURL: string | null;

  public currentRequestInfo: OJP.RequestInfo | null;

  public headerText: string = 'Search';

  private useMocks = false;
  public isEmbed: boolean;

  public isV1: boolean;
  
  public useRealTimeDataType: OJP_Types.UseRealtimeDataEnum;
  public useRealTimeDataTypes: OJP_Types.UseRealtimeDataEnum[];

  get stopPlace(): StopPlace | null {
    if (this.searchPlace instanceof StopPlace) {
      return this.searchPlace;
    }

    return null;
  }

  get isCoordinateSearch(): boolean {
    return this.searchPlace instanceof PlaceLocation;
  }

  get searchDate() {
    return this.stationBoardService.searchDate;
  }
  set searchDate(newDate: Date) {
    newDate.setSeconds(0, 0);
    this.stationBoardService.searchDate = newDate;
  }

  public exampleStopPlaces: StopPlace[];

  constructor(
    private notificationToast: SbbNotificationToast,
    private debugXmlPopover: SbbDialog,
    private customXmlPopover: SbbDialog,
    private mapService: MapService, 
    private stationBoardService: StationBoardService,
    private languageService: LanguageService,
    public userTripService: UserTripService,
    private embedHTMLPopover: SbbDialog,
    private router: Router,
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer,
  ) {
    this.queryParams = new URLSearchParams(document.location.search);

    this.appStageOptions = APP_STAGEs;

    this.stationBoardTypes = ['Departures', 'Arrivals']

    this.stationBoardType = this.computeStationBoardType();

    const queryRadius = Number(this.queryParams.get('radius'));
    if (Number.isFinite(queryRadius)) {
      if (queryRadius > 0) {
        this.useRadius = true;
        this.radius = queryRadius;
      }
    }

    this.searchPlace = this._readCoordinateSearchPlace();
    if (this.isCoordinateSearch) {
      this.useRadius = true;
    }
    this.stationBoardService.searchPlaceUpdated.next(this.searchPlace);
    this.stationBoardService.searchRadiusUpdated.next(this.getSearchRadius());

    this.stationBoardService.searchDate = this.computeSearchDateTime();
    this.searchTime = OJP.DateHelpers.formatTimeHHMM(this.stationBoardService.searchDate);
    
    this.isSearching = false

    this.permalinkRelativeURL = '';
    this.otherVersionURL = null;
    this.zvvURL = null;

    this.currentRequestInfo = null;

    if (document.location.hostname === 'localhost') {
      this.useMocks = this.queryParams.get('use_mocks') === 'yes';
    }

    this.isEmbed = this.router.url.indexOf('/embed/') !== -1;
    this.headerText = this.stationBoardType;

    this.isV1 = OJP_VERSION === '1.0';

    this.useRealTimeDataType = (() => {
      const userValue = this.queryParams.get('real_time_data');
      if (userValue === 'full') {
        return 'full';
      }
      if (userValue === 'none') {
        return 'none';
      }

      return 'explanatory';
    })();
    this.useRealTimeDataTypes = ['full', 'explanatory', 'none'];

    this.userTripService.currentAppStage = OJPHelpers.computeAppStage();

    this.exampleStopPlaces = [];

    this.updateHeaderText();
    this.updateURLs();
  }

  async ngOnInit(): Promise<void> {
    const radiusUpdated = this.stationBoardService.searchRadiusUpdated.subscribe(radius => {
      if (radius === null) {
        return;
      }

      if (radius === this.radius) {
        return;
      }

      this.radius = radius;
      this.updateHeaderText();
      const replaceUrl = true;
      this.updateURLs(replaceUrl);
    });
    this.mapSubscriptions.add(radiusUpdated);

    const radiusDragEnded = this.stationBoardService.searchRadiusDragEnded.pipe(
      map(() => {
        const search = {
          searchId: this.stopEventSearchId,
          radius: this.getSearchRadius(),
        };
        return search;
      }),
      debounceTime(300),
    ).subscribe(({ searchId, radius }) => {
      if (searchId !== this.stopEventSearchId || radius === null || radius !== this.getSearchRadius()) {
        return;
      }

      void this.searchSelectedPlace();
    });
    this.mapSubscriptions.add(radiusDragEnded);

    const markerDropped = this.stationBoardService.searchMarkerDropped.subscribe(searchPlace => {
      this._selectSearchPlace(searchPlace, false);
      void this.searchSelectedPlace();
    });
    this.mapSubscriptions.add(markerDropped);

    const stationOnMapClicked = this.stationBoardService.stationOnMapClicked.subscribe(feature => {
      this.handleMapClick(feature);
    });
    this.mapSubscriptions.add(stationOnMapClicked);

    if (this.useMocks) {
      await this.fetchStopEventFromMocks();
    } else {
      const userStopID = this.queryParams.get('stop_id');
      if (this.isCoordinateSearch) {
        await this.searchSelectedPlace();
      } else if (userStopID) {
        await this._loadStopFromURL(userStopID);
      } else {
        await this.updateExamplePlaces();
      }

      this.customInitFromParams();
    }

    this.stationBoardService.stageChanged.emit(this.userTripService.currentAppStage);
  }

  ngOnDestroy(): void {
    this.mapSubscriptions.unsubscribe();
    this.stopEventSearchId += 1;
  }

  private customInitFromParams() {
    const gistId = this.queryParams.get('gist');
    if (gistId) {
      this.initFromGistRef(gistId);
      return;
    }
  }

  private async initFromGistRef(gistId: string) {
    const mockText = await OJPHelpers.fetchGist(gistId);
    if (mockText === null) {
      console.error('initFromGistRef: cant fetch gist XML');
      return;
    }

    await this.initFromMockXML(mockText);
  }

  public onStopPlaceSelected(place: AnyPlace) {
    if (place instanceof StopPlace) {
      this._selectSearchPlace(place, true);
    }
  }

  private _selectSearchPlace(place: StationBoardSearchPlace, centerMap: boolean): void {
    this.stopEventSearchId += 1;
    this.isSearching = false;
    this._setSearchPlace(place, centerMap);
    this.updateCurrentRequestData(place);
    this.resetResultList();
  }

  private _setSearchPlace(place: StationBoardSearchPlace, centerMap: boolean): void {
    this.searchPlace = place;
    if (this.isCoordinateSearch) {
      this.useRadius = true;
      if (this.getSearchRadius() === null) {
        this.radius = DEFAULT_SEARCH_RADIUS;
      }
      this.stationBoardService.searchRadiusUpdated.next(this.getSearchRadius());
    }
    this.stationBoardService.searchPlaceUpdated.next(place);

    if (centerMap) {
      this.stationBoardService.searchPlaceCenterRequested.emit(place);
    }

    this.updateHeaderText();
    this.updateURLs();
  }

  public onDateTimeChanged() {
    const timeParts = this.searchTime.split(':');
    if (timeParts.length === 2) {
      const timeHours = parseInt(timeParts[0], 10);
      const timeMinutes = parseInt(timeParts[1], 10);
      
      this.stationBoardService.searchDate.setHours(timeHours);
      this.stationBoardService.searchDate.setMinutes(timeMinutes);
    }

    this.updateURLs();
  }

  public onTypeChanged() {
    this.updateURLs();
    this.updateHeaderText();
  }

  public onRadiusChanged(): void {
    this.stationBoardService.searchRadiusUpdated.next(this.getSearchRadius());
    this.updateHeaderText();
    this.updateURLs();
  }

  private getSearchRadius(): number | null {
    if (!this.useRadius) {
      return null;
    }

    const radius = this.radius;
    if (radius === null) {
      return null;
    }
    if (!Number.isFinite(radius)) {
      return null;
    }
    if (radius <= 0) {
      return null;
    }

    return radius;
  }

  public isSearchButtonDisabled(): boolean {
    if (this.isSearching) {
      return true;
    }

    if (this.searchPlace === null) {
      return true;
    }

    if (this.useRadius) {
      if (this.getSearchRadius() === null) {
        return true;
      }
    }

    return false;
  }

  public async searchSelectedPlace() {
    this.notificationToast.dismiss();

    const searchPlace = this.searchPlace;
    if (searchPlace === null) {
      return;
    }
    if (this.useRadius && this.getSearchRadius() === null) {
      return;
    }

    await this.fetchStopEvents(searchPlace);
  }

  private computeSearchDateTime(): Date {
    let searchDate = new Date();
    
    const userSearchDay = this.queryParams.get('day');
    if (userSearchDay) {
      searchDate = new Date(Date.parse(userSearchDay));
    }

    const userSearchTime = this.queryParams.get('time');
    const nowDate = new Date();
    let timeHours = nowDate.getHours();
    let timeMinutes = nowDate.getMinutes();
    if (userSearchTime) {
      const timeParts = userSearchTime.split(':');
      if (timeParts.length === 2) {
        timeHours = parseInt(timeParts[0], 10);
        timeMinutes = parseInt(timeParts[1], 10);
      }
    }

    searchDate.setHours(timeHours);
    searchDate.setMinutes(timeMinutes);
    searchDate.setSeconds(0, 0);

    return searchDate;
  }

  private computeStationBoardType(): StationBoardType {
    const userSearchTypeStationBoardType = this.queryParams.get('type');
    if (userSearchTypeStationBoardType === 'arr') {
      return 'Arrivals';
    }
    if (userSearchTypeStationBoardType === 'dep') {
      return 'Departures';
    }

    const defaultValue: StationBoardType = 'Departures';
    return defaultValue;
  }

  private _readCoordinateSearchPlace(): PlaceLocation | null {
    if (OJP_VERSION === '1.0' || this.queryParams.has('stop_id')) {
      return null;
    }

    const latitudeParam = this.queryParams.get('lat');
    const longitudeParam = this.queryParams.get('lon');
    if (!latitudeParam?.trim() || !longitudeParam?.trim()) {
      return null;
    }

    const latitude = Number(latitudeParam);
    const longitude = Number(longitudeParam);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return null;
    }
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return null;
    }

    return new PlaceLocation(longitude, latitude);
  }

  private computeQueryParams(): URLSearchParams {
    const queryParams = new URLSearchParams();
    queryParams.set('lang', this.languageService.language);

    if (this.stationBoardType === 'Arrivals') {
      queryParams.set('type', 'arr');
    }
    
    if (this.searchPlace instanceof PlaceLocation) {
      queryParams.set('lat', this.searchPlace.geoPosition.latitude.toString());
      queryParams.set('lon', this.searchPlace.geoPosition.longitude.toString());
    } else {
      const stopPlaceRef = this.stopPlace?.placeRef.ref ?? this.queryParams.get('stop_id');
      if (stopPlaceRef) {
        queryParams.set('stop_id', stopPlaceRef);
      }
    }

    const searchRadius = this.getSearchRadius();
    if (searchRadius !== null) {
      queryParams.set('radius', searchRadius.toString());
    }

    const searchDate = this.stationBoardService.searchDate;
    const now = new Date();
    const deltaNowMinutes = Math.abs((now.getTime() - searchDate.getTime()) / 1000 / 60);
    if (deltaNowMinutes > 5) {
      const nowDate = new Date();
      const nowDateF = OJP.DateHelpers.formatDate(nowDate);
      const searchDateF = OJP.DateHelpers.formatDate(searchDate);

      const nowDayF = nowDateF.substring(0, 10);
      const searchDayF = searchDateF.substring(0, 10);
      if (searchDayF !== nowDayF) {
        queryParams.set('day', searchDayF);
      }

      const nowTimeF = OJP.DateHelpers.formatTimeHHMM(nowDate);
      const searchTimeF = OJP.DateHelpers.formatTimeHHMM(searchDate);
      if (nowTimeF !== searchTimeF) {
        queryParams.set('time', searchTimeF);
      }
    }

    if (this.useRealTimeDataType !== 'explanatory') {
      queryParams.append('real_time_data', this.useRealTimeDataType);
    }

    if (this.userTripService.currentAppStage !== DEFAULT_APP_STAGE) {
      const stageS = this.userTripService.currentAppStage.toLowerCase();
      queryParams.append('stage', stageS);
    }

    if (OJP_VERSION === '1.0') {
      queryParams.append('v', '1');
    }

    if (FLAG_USE_2nd_SHAPE_PROVIDER) {
      queryParams.set('shapes', 'yes');
    }
    if (FLAG_NEW_ISSUE_FLOW) {
      queryParams.set('new-issue-flow', 'yes');
    }

    return queryParams;
  }

  private updateURLs(replaceUrl = false) {
    const queryParams = this.computeQueryParams();
    this.updateCurrentURL(this.router, this.route, queryParams, replaceUrl);

    this.permalinkRelativeURL = document.location.pathname.replace('/embed', '') + '?' + queryParams.toString();
    this.updateLinkedURLs(queryParams);
  }

  private updateCurrentURL(router: Router, route: ActivatedRoute, urlSearchParams: URLSearchParams, replaceUrl: boolean) {
    if (this.useMocks) {
      return;
    }

    const queryParams = Object.fromEntries(urlSearchParams.entries());

    router.navigate([], {
      relativeTo: route,
      queryParams: queryParams,
      replaceUrl: replaceUrl,
    });
  }

  private updateLinkedURLs(queryParams: URLSearchParams) {
    const isOJPv2 = OJP_VERSION === '2.0';

    const otherVersionQueryParams = new URLSearchParams(queryParams);
    this.userTripService.updateStageLinkedURL(otherVersionQueryParams, isOJPv2);
    if (isOJPv2) {
      // v1
      otherVersionQueryParams.set('v', '1');
      this.userTripService.otherVersionURLText = 'OJP 1.0';
    } else {
      otherVersionQueryParams.delete('v');
      this.userTripService.otherVersionURLText = 'OJP 2.0';
    }

    this.otherVersionURL = 'board?' + otherVersionQueryParams.toString();

    this.zvvURL = (() => {
      if (this.stopPlace === null) {
        return null;
      }

      const zvvId = DataHelpers.generateZVV_Id(this.stopPlace);

      const dateF = OJP.DateHelpers.formatDate(this.stationBoardService.searchDate);
      const dayF = dateF.substring(0, 10);
      const queryTime = dateF.substring(11, 16);

      const params = new URLSearchParams({
        tab: 'departures',
        date: dayF,
        time: queryTime,
        id: zvvId,
        name: this.stopPlace.computeName(),
      });

      const url = 'https://www.zvv.ch/en/timetable-and-information/timetable.html?' + params.toString();

      return url;
    })();
  }

  private async fetchStopEvents(place: StationBoardSearchPlace | string) {
    const sdk = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
    
    const stopEventRequest = this.computeStopEventRequest(place);

    this.stopEventSearchId += 1;
    const searchId = this.stopEventSearchId;
    this.isSearching = true;
    try {
      const response = await stopEventRequest.fetchResponse(sdk);
      if (searchId !== this.stopEventSearchId) {
        return;
      }

      const stopEventResults = this.parseStopEventRequestResponse(response);
      this.parseStopEvents(stopEventResults);
    } catch (err: any) {
      if (searchId !== this.stopEventSearchId) {
        return;
      }

      console.error('SDK response error:');
      console.log(err);

      this.notificationToast.open('Response XML Error', {
        type: 'error',
        verticalPosition: 'top',
      });
    } finally {
      if (searchId === this.stopEventSearchId) {
        this.isSearching = false;
        this.currentRequestInfo = stopEventRequest.requestInfo;
      }
    }
  }

  private async fetchStopEventFromMocks() {
    const mockURL = 'http://localhost:8080/Work/sbb/ojp-opendata/projects/ojp/openTdataCH--ojp-demo-app-src/_mocks/v2/ser/ser-nj.xml';
    const searchId = this.stopEventSearchId;

    try {
      const response = await fetch(mockURL);
      if (!response.ok) {
        throw new Error(`Station Board mock returned HTTP ${response.status}`);
      }

      const mockText = await response.text();
      if (mockText.trim().length === 0) {
        throw new Error('Station Board mock response is empty');
      }

      if (searchId === this.stopEventSearchId) {
        await this.initFromMockXML(mockText);
      }
    } catch (error) {
      if (searchId !== this.stopEventSearchId) {
        return;
      }

      console.error('Could not load the Station Board mock:', error);
      this.notificationToast.open('Could not load the Station Board mock', {
        type: 'error',
        verticalPosition: 'top',
      });
    }
  }

  private async initFromMockXML(mockText: string) {
    const sdk = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
    const searchId = this.stopEventSearchId;

    const request = sdk.requests.StopEventRequest.initWithResponseMock(mockText);
    const response = await request.fetchResponse(sdk);
    if (searchId !== this.stopEventSearchId) {
      return;
    }

    this.currentRequestInfo = request.requestInfo;

    if (!response.ok) {
      console.log('ERROR - while fetching SER response');
      console.log(request);
      this.notificationToast.open('Response XML Error', {
        type: 'error',
        verticalPosition: 'top',
      });
      this.parseStopEvents([]);
      return;
    }

    const stopEventResults = this.parseStopEventRequestResponse(response);

    if (stopEventResults.length > 0) {
      const place = stopEventResults[0].thisCall.place;
      if (place instanceof StopPlace) {
        this._setSearchPlace(place, true);
      }
    }

    this.parseStopEvents(stopEventResults);
  }

  private parseStopEventRequestResponse(response: AnyStopEventRequestResponse): StopEventResult[] {
    if (!response.ok) {
      return [];
    }

    const isOJPv2 = OJP_VERSION === '2.0';

    const mapPlaces = OJPHelpers.parseAnyPlaceContext(OJP_VERSION, response.value.stopEventResponseContext);
    const mapSituations = OJPHelpers.parseAnySituationsContext(this.sanitizer, OJP_VERSION, response.value.stopEventResponseContext, this.languageService.language);

    const results = response.value.stopEventResult ?? [];
    const stopEventResultsSchema: OJP_Types.StopEventResultSchema[] = (() => {
      if (isOJPv2) {
        return results as OJP_Types.StopEventResultSchema[];
      } else {
        const stopEventResultsOJPv1 = results as OJP_Types.OJPv1_StopEventResultSchema[];

        const stopEventResultsOJPv2: OJP_Types.StopEventResultSchema[] = [];
        stopEventResultsOJPv1.forEach(stopEventResultOJPv1 => {
          const serviceOJPv2 = JourneyService.initWithLegacyStopEventResultSchema(stopEventResultOJPv1);

          const stopEventResult: OJP_Types.StopEventResultSchema = {
            id: stopEventResultOJPv1.id,
            stopEvent: {
              previousCall: stopEventResultOJPv1.stopEvent.previousCall,
              thisCall: stopEventResultOJPv1.stopEvent.thisCall,
              onwardCall: stopEventResultOJPv1.stopEvent.onwardCall,
              service: serviceOJPv2,
              operatingDays: stopEventResultOJPv1.stopEvent.operatingDays,
            },
          };

          stopEventResultsOJPv2.push(stopEventResult);
        });

        return stopEventResultsOJPv2;
      }
    })();

    const stopEventResults: StopEventResult[] = [];
    stopEventResultsSchema.forEach(stopEventResultSchema => {
      const stopEventResult = StopEventResult.initWithStopEventResultSchema(stopEventResultSchema, mapPlaces, mapSituations);
      if (stopEventResult) {
        stopEventResults.push(stopEventResult);
      }
    });

    return stopEventResults;
  }

  private computeStopEventRequest(place: StationBoardSearchPlace | string) {
    const sdk = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
    const stopEventDate = this.computeStopBoardDate();
    let request: OJP.StopEventRequest | OJP.OJPv1_StopEventRequest;
    if (place instanceof PlaceLocation) {
      request = OJP.StopEventRequest.Default();
      request.payload.location.depArrTime = stopEventDate.toISOString();
    } else {
      let stopPlaceRef: string;
      if (typeof place === 'string') {
        stopPlaceRef = place;
      } else {
        stopPlaceRef = place.placeRef.ref;
      }
      request = sdk.requests.StopEventRequest.initWithPlaceRefAndDate(stopPlaceRef, stopEventDate);
    }
    if (request.payload.params) {
      request.payload.params.useRealtimeData = this.useRealTimeDataType;
      if (this.stationBoardType === 'Arrivals') {
        request.payload.params.stopEventType = 'arrival';
      } else {
        request.payload.params.stopEventType = 'departure';
      }
    }

    let searchRadius = this.getSearchRadius();
    if (place instanceof PlaceLocation && searchRadius === null) {
      searchRadius = DEFAULT_SEARCH_RADIUS;
    }
    if (typeof place !== 'string' && searchRadius !== null) {
      // OJP 2.0 only
      if (request instanceof OJP.StopEventRequest) {
        // SER around coords doesnt work with stopPlaceRef - use coords instead
        request.payload.location.placeRef = {
          stopPlaceRef: undefined,
          stopPointRef: undefined,
          geoPosition: place.geoPosition.asGeoPositionSchema(),
          name: {
            text: place.computeName(),
          }
        };
        request.payload.location.individualTransportOption = [{
          itModeAndModeOfOperation: {
            personalMode: 'foot',
            personalModeOfOperation: ['self'],
          },
          maxDistance: searchRadius,
        }];

        const params = request.payload.params ?? null;
        if (params) {
          params.numberOfResults = 100;
        }
      } else {
        request.payload.location.individualTransportOptions = [];
      }
    }

    return request;
  }

  private parseStopEvents(stopEventResults: StopEventResult[]): void {
    const hasResults = stopEventResults.length > 0;
    if (hasResults) {
      this.searchPanel?.close();

      this.updateHeaderText();
    }

    const stationBoardData: StationBoardData = {
      type: this.stationBoardType,
      items: stopEventResults,
    }
    this.stationBoardService.stationBoardDataUpdated.emit(stationBoardData);
  }

  private async _loadStopFromURL(stopPlaceRef: string): Promise<void> {
    const searchAroundStop = !this.isV1 && this.getSearchRadius() !== null;
    let searchId = this.stopEventSearchId;
    if (!searchAroundStop) {
      this.updateCurrentRequestData(stopPlaceRef);
      const search = this.fetchStopEvents(stopPlaceRef);
      searchId = this.stopEventSearchId;
      await search;
    }

    if (searchId !== this.stopEventSearchId) {
      return;
    }
    let stopPlace: StopPlace | null = null;
    try {
      stopPlace = await this.lookupStopPlaceRef(stopPlaceRef);
    } catch (error) {
      console.error('Could not load station board stop:', error);
    }
    if (searchId !== this.stopEventSearchId) {
      return;
    }

    if (stopPlace !== null) {
      this._setSearchPlace(stopPlace, true);
    }
    if (searchAroundStop) {
      await this.fetchStopEvents(stopPlace ?? stopPlaceRef);
    }
  }

  private async lookupStopPlaceRef(stopPlaceRef: string): Promise<StopPlace | null> {
    const ojpSDK = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
    const request = ojpSDK.requests.LocationInformationRequest.initWithPlaceRef(stopPlaceRef, 10);

    const response = await request.fetchResponse(ojpSDK);
    if (!response.ok) {
      console.log('ERROR - LIR - initWithPlaceRef');
      console.log(response);
      return null;
    }

    const places = OJPHelpers.parseAnyPlaceResult(OJP_VERSION, response);
    if (places.length === 0) {
      console.error('ERROR - cant find stopPlaceRef with ID: ' + stopPlaceRef);
      console.log(response);
      return null;
    }

    const stopPlace = StopPlace.initWithPlaceResultSchema(OJP_VERSION, places[0]);
    if (stopPlace === null) {
      console.error('ERROR - cant init StopPlace with ID: ' + stopPlaceRef);
      console.log(response);
    }

    return stopPlace;
  }

  private updateHeaderText() {
    if (this.searchPlace === null) {
      return;
    }

    const stopPlace = this.stopPlace;
    let placeName = this.searchPlace.computeName();
    if (stopPlace !== null) {
      placeName = stopPlace.placeRef.name;
    }
    const headerTextParts = [
      this.stationBoardType,
      placeName,
    ];

    if (this.useRadius && this.radius) {
      headerTextParts.push('+ ' + this.radius.toString() + 'm');
    }

    this.headerText = headerTextParts.join(' ');
  }

  private handleMapClick(feature: GeoJSON.Feature) {
    const featureProperties = feature.properties ?? null;
    if (!featureProperties) {
      return;
    }

    if (feature.geometry.type !== 'Point') {
      console.log('ERROR - handleMapClick - invalid geometry expected');
      console.log(feature);
      return;
    }

    const stopPlaceName = featureProperties['stopPlace.stopPlaceName'] ?? null;
    const stopPlaceRef = featureProperties['stopPlace.stopPlaceRef'] ?? null;
    const coords = feature.geometry.coordinates;

    if (stopPlaceName === null || stopPlaceRef === null) {
      console.log('ERROR - handleMapClick - invalid proprerties');
      console.log(feature);
      return;
    }

    const stopPlace = StopPlace.initWithCoordsRefAndName(coords[0], coords[1], stopPlaceName, stopPlaceName, stopPlaceRef);
    this._selectSearchPlace(stopPlace, false);

    this.searchPanel?.open();
    void this.searchSelectedPlace();
  }

  private resetResultList() {
    const stationBoardData: StationBoardData = {
      type: this.stationBoardType,
      items: [],
    }
    this.stationBoardService.stationBoardDataUpdated.emit(stationBoardData);
  }

  private computeStopBoardDate(): Date {
    const departureDate = this.stationBoardService.searchDate;
    
    const timeParts = this.searchTime.split(':');
    if (timeParts.length === 2) {
      const timeHours = parseInt(timeParts[0]);
      const timeMinutes = parseInt(timeParts[1]);

      departureDate.setHours(timeHours);
      departureDate.setMinutes(timeMinutes);
    }

    return departureDate
  }

  public showRequestXmlPopover() {
    const dialogRef = this.debugXmlPopover.open(DebugXmlPopoverComponent, getDialogConfig());
    dialogRef.afterOpened().subscribe(() => {
      if (this.currentRequestInfo) {
        const popover = dialogRef.componentInstance as DebugXmlPopoverComponent;
        popover.updateRequestData(this.currentRequestInfo);
      }
    });
  }

  public async onChangeStageAPI(ev: any) {
    const newAppStage = ev.value as APP_STAGE;
    this.stationBoardService.stageChanged.emit(newAppStage);

    this.userTripService.currentAppStage = newAppStage;

    if (this.searchPlace instanceof PlaceLocation) {
      this._selectSearchPlace(this.searchPlace, false);
      return;
    }

    const stopPlace = this.stopPlace;
    if (stopPlace !== null) {
      const bbox = GeoPositionBBOX.initFromGeoPosition(stopPlace.geoPosition, 200, 200);
      const bboxData = bbox.asFeatureBBOX();

      const ojpSDK = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
      const request = ojpSDK.requests.LocationInformationRequest.initWithBBOX(bboxData, ['stop'], 300);
      const response = await request.fetchResponse(ojpSDK);
      if (this.stopPlace !== stopPlace || this.userTripService.currentAppStage !== newAppStage) {
        return;
      }

      if (response.ok) {
        const placeResults = OJPHelpers.parseAnyPlaceResult(OJP_VERSION, response);
        const places = placeResults.map(placeResult => {
          const place = PlaceBuilder.initWithPlaceResultSchema(OJP_VERSION, placeResult);
          return place;
        }).filter(Boolean) as AnyPlace[];
        if (places.length > 0) {
          const firstPlace = places[0];
          this.onStopPlaceSelected(firstPlace);
          return;
        }
      }
    } else if (this.searchPlace === null) {
      this.updateExamplePlaces();
    }

    this.updateURLs();
  }

  public async loadCustomXMLPopover() {
    const dialogRef = this.customXmlPopover.open(CustomStopEventXMLPopoverComponent, getDialogConfig());
    dialogRef.afterOpened().subscribe(() => {
      this.notificationToast.dismiss();

      const popover = dialogRef.componentInstance as CustomStopEventXMLPopoverComponent;

      const requestXML: string = (() => {
        const searchPlace = this.searchPlace ?? '8503000';
        const stopEventRequest = this.computeStopEventRequest(searchPlace);

        const isOJPv2 = OJP_VERSION === '2.0';
        const xmlConfig = isOJPv2 ? OJP.DefaultXML_Config : OJP.XML_BuilderConfigOJPv1;
        const defaultRequestXML = stopEventRequest.buildRequestXML(this.languageService.language, REQUESTOR_REF, xmlConfig);

        return defaultRequestXML;
      })();

      popover.customRequestXMLs = requestXML;

      popover.customRequestSaved.subscribe(async requestInfo => {
        dialogRef.close();
        this.currentRequestInfo = requestInfo;

        if (requestInfo.responseXML) {
          await this.handleCustomResponse(requestInfo.responseXML);
        }
      });

      popover.customResponseSaved.subscribe(async (responseXML) => {
        dialogRef.close()
        await this.handleCustomResponse(responseXML);
      });
    });
  }

  private async handleCustomResponse(responseXML: string) {
    const sdk = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
    const request = sdk.requests.StopEventRequest.initWithResponseMock(responseXML);

    this.currentRequestInfo = request.requestInfo;

    this.currentRequestInfo.responseDateTime = new Date();
    this.currentRequestInfo.responseXML = responseXML;
    
    const response = await request.fetchResponse(sdk);
    if (!response.ok) {
      this.notificationToast.open('No StopEvents found', {
        type: 'error',
        verticalPosition: 'top',
      });
      return;
    }

    const stopEventResults = this.parseStopEventRequestResponse(response);

    if (stopEventResults.length > 0) {
      const place = stopEventResults[0].thisCall.place ?? null;
      if (place?.type === 'stop') {
        this.mapService.tryToCenterAndZoomToPlace(place);
      }
    }

    this.parseStopEvents(stopEventResults);
  }

  private updateCurrentRequestData(place: StationBoardSearchPlace | string): void {
    const request = this.computeStopEventRequest(place);
    this.currentRequestInfo = request.requestInfo;
  }

  public loadEmbedHTMLPopover() {
    const dialogRef = this.embedHTMLPopover.open(EmbedStationBoardPopoverComponent, getDialogConfig());

    dialogRef.afterOpened().subscribe(() => {
      const popover = dialogRef.componentInstance as EmbedStationBoardPopoverComponent;
      if (this.stopPlace) {
        popover.updateEmbedHTML(this.stopPlace);
      }
    })
  }

  public resetDateTime() {
    const nowDateTime = new Date();
    nowDateTime.setSeconds(0, 0);

    this.searchDate = nowDateTime;
    this.searchTime = OJP.DateHelpers.formatTimeHHMM(nowDateTime);
    
    this.stationBoardService.searchDate = nowDateTime;

    this.updateURLs();
  }

  public onChangeUseRealTimeData() {
    this.updateURLs();
  }

  private async updateExamplePlaces() {
    const centerGeoPositions = [
      // Bern Bhf,
      new OJP.GeoPosition(7.440391, 46.947603),
      // Zürich,
      new OJP.GeoPosition(8.538189, 47.378463), 
    ];
    const bboxLocations = centerGeoPositions.map(geoPosition => {
      const bbox = GeoPositionBBOX.initFromGeoPosition(geoPosition, 1000, 1000);
      const featureBBOX = bbox.asFeatureBBOX();
      return featureBBOX;
    });

    const sdk = this.userTripService.createOJP_SDK_Instance(this.languageService.language);

    // prevent this in OJP SDK when using LocationInformationRequest.initWithLocationName with OJP 1.0 (or other)
    const requests: (OJP.LocationInformationRequest | OJP.OJPv1_LocationInformationRequest)[] = [
      sdk.requests.LocationInformationRequest.initWithBBOX(bboxLocations[0], ['stop'], 100),
      sdk.requests.LocationInformationRequest.initWithLocationName('Lu', ['stop'], 30),
      sdk.requests.LocationInformationRequest.initWithBBOX(bboxLocations[1], ['stop'], 100),
      sdk.requests.LocationInformationRequest.initWithLocationName('Th', ['stop'], 30),
    ];
    const randomItems = OJPHelpers.shuffleArray(requests);
    
    const request = randomItems[0];
    const response = await request.fetchResponse(sdk);
    if (response.ok === false) {
      return;
    }

    const stopPlaces = OJPHelpers.parseStopPlaces(OJP_VERSION, response);

    // random X stops
    const limitX = 10;
    this.exampleStopPlaces = OJPHelpers.limitArray(stopPlaces, limitX);
  }

  public async onExamplePlaceSelected(stopPlace: StopPlace, event: MouseEvent) {
    this._selectSearchPlace(stopPlace, true);
    await this.fetchStopEvents(stopPlace);
  }
}
