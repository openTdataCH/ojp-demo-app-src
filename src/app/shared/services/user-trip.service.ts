import { EventEmitter, Injectable } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';

import * as OJP_Types from 'ojp-shared-types';
import * as OJP from 'ojp-sdk';

import { APP_CONFIG } from '../../config/app-config';
import { APP_STAGE, DEFAULT_APP_STAGE, REQUESTOR_REF, TRIP_REQUEST_DEFAULT_NUMBER_OF_RESULTS, OJP_VERSION, EMPTY_HTTPConfig, FLAG_NEW_ISSUE_FLOW, FLAG_USE_2nd_SHAPE_PROVIDER } from '../../config/constants';

import { LanguageService } from './language.service';

import { TripData } from '../types/trip';
import { AnyPlace, PlaceBuilder, sortPlaces } from '../models/place/place-builder';
import { PlaceLocation } from '../models/place/location';
import { GeoPositionBBOX } from '../models/geo/geoposition-bbox';
import { OJPHelpers } from '../../helpers/ojp-helpers';
import { AnyLocationInformationRequestResponse, JourneyPointType, ModeOfTransportType, TripModeType, TripRequestBoardingType } from '../types/_all';
import { IndividualTransportMode } from '../types/transport-mode';
import { TripPlace } from '../models/trip-place';
import { StopPlace } from '../models/place/stop-place';
import { Trip } from '../models/trip/trip';
import { DataHelpers } from 'src/app/helpers/data-helpers';

type LocationUpdateSource = 'SearchForm' | 'MapDragend' | 'MapPopupClick';

@Injectable( {providedIn: 'root'} )
export class UserTripService {
  private queryParams: URLSearchParams

  public fromTripPlace: TripPlace | null;
  public toTripPlace: TripPlace | null;
  public viaTripLocations: TripPlace[];
  public isViaEnabled: boolean;

  public isAdditionalRestrictionsEnabled: boolean;
  
  public numberOfResults: number | null;
  public numberOfResultsBefore: number | null;
  public numberOfResultsAfter: number | null;
  public publicTransportModesFilter: ModeOfTransportType[];
  public railSubmodesFilter: OJP_Types.RailSubmodeEnum[];
  public useRealTimeDataType: OJP_Types.UseRealtimeDataEnum;
  public trOptimisationMethod: OJP_Types.OptimisationMethodEnum | null;
  public useBikeTransport: boolean | null;
  public isAccessibleJourneysEnabled: boolean | null;
  public walkSpeedDeviation: number | null;

  public currentBoardingType: TripRequestBoardingType;

  public tripModeType: TripModeType;
  public tripTransportMode: IndividualTransportMode;

  public currentTrips: Trip[];
  public departureDate: Date;
  public currentAppStage: APP_STAGE;

  public permalinkRelativeURL: string | null;
  
  public otherVersionURL: string | null;
  public otherVersionURLText: string | null;
  public sbbURL: string | null;
  public blsURL: string | null;
  public zvvURL: string | null;
  
  public embedQueryParams = new URLSearchParams();

  public searchFormAfterDefaultsInited = new EventEmitter<void>();
  
  // TODO - migrate to use this.userTripService.locationChanges
  public locationsUpdated = new EventEmitter<void>();
  
  public tripsDataUpdated = new EventEmitter<TripData[]>();
  
  public tripFaresUpdated = new EventEmitter<OJP_Types.FareResultSchema[]>();
  public currentTripRequestInfo: OJP.RequestInfo | null;
  
  public mapActiveTripSelected = new EventEmitter<TripData | null>();
  public tripRequestFinished = new EventEmitter<OJP.RequestInfo>();

  public searchParamsReset = new EventEmitter<void>();

  public stageChanged = new EventEmitter<APP_STAGE>();

  private readonly _initialLocationsChanges = new BehaviorSubject<boolean | null>(null);
  readonly initialLocationsChanges$: Observable<boolean | null> = this._initialLocationsChanges.asObservable();

  constructor(private languageService: LanguageService) {
    this.currentTripRequestInfo = null;
    this.queryParams = new URLSearchParams(document.location.search);

    this.fromTripPlace = null;
    this.toTripPlace = null;
    this.viaTripLocations = [];
    
    this.numberOfResults = TRIP_REQUEST_DEFAULT_NUMBER_OF_RESULTS;
    this.numberOfResultsBefore = null;
    this.numberOfResultsAfter = null;
    this.publicTransportModesFilter = [];
    this.railSubmodesFilter = [];
    this.useRealTimeDataType = 'explanatory';
    this.trOptimisationMethod = null;
    this.useBikeTransport = null;
    this.isAccessibleJourneysEnabled = null;
    this.walkSpeedDeviation = null;
    
    this.isViaEnabled = false;
    this.isAdditionalRestrictionsEnabled = false;

    this.currentBoardingType = 'Dep';

    this.tripModeType = 'monomodal';
    this.tripTransportMode = 'public_transport';

    this.currentTrips = [];
    
    this.departureDate = this.computeInitialDate();
    this.currentAppStage = DEFAULT_APP_STAGE;

    this.permalinkRelativeURL = null;
    this.otherVersionURL = null;
    this.otherVersionURLText = null;
    
    this.sbbURL = null;
    this.blsURL = null;
    this.zvvURL = null;
  }

  public async initDefaults(language: OJP.Language): Promise<void> {
    const isOJPv2 = OJP_VERSION === '2.0';

    const appStage = OJPHelpers.computeAppStage();

    setTimeout(() => {
      // HACK 
      // without the setTimeout , the parent src/app/journey/journey-search/journey-search.component.html template 
      // gives following errors core.mjs:9157 ERROR RuntimeError: NG0100: ExpressionChangedAfterItHasBeenCheckedError: 
      // Expression has changed after it was checked. Previous value: 'PROD'. Current value: 'INT'. 
      // Find more at https://angular.io/errors/NG0100
      this.currentAppStage = appStage;
    });

    this.updateAppStage(appStage);

    const defaultLocationsPlaceRef = {
      "Bern": "ch:1:sloid:7000",
      "Geneva": "8501008",
      "Gurten": "8507099",
      "St. Gallen": "8506302",
      "Uetliberg": "8503057",
      "Zurich": "ch:1:sloid:3000",
      "_DemandLegFrom": "46.674360,6.460966",
      "_DemandLegTo": "46.310963,7.977509",
    }

    const fromPlaceName = 'Bern';
    const toPlaceName = 'Zurich';
    const fromPlaceRef = this.queryParams.get('from') ?? defaultLocationsPlaceRef[fromPlaceName];
    const toPlaceRef = this.queryParams.get('to') ?? defaultLocationsPlaceRef[toPlaceName];

    const ojpSDK = this.createOJP_SDK_Instance(language);

    const endpointTypes: JourneyPointType[] = ['From', 'To'];
    for (const endpointType of endpointTypes) {
      const isFrom = endpointType === 'From';

      let stopPlaceRef = isFrom ? fromPlaceRef : toPlaceRef;
      
      // OJP-SI cant handle StopRefs
      if (appStage === 'OJP-SI') {
        stopPlaceRef = isFrom ? fromPlaceName : toPlaceName;
      }
      
      let place: AnyPlace | null = null;

      const coordsPlace = PlaceLocation.initFromLiteralCoords(stopPlaceRef);
      if (coordsPlace) {
        place = coordsPlace;
      } else {
        let request = ojpSDK.requests.LocationInformationRequest.initWithPlaceRef(stopPlaceRef, 10);
        // Check if is location name instead of stopId / sloid
        if (typeof stopPlaceRef === 'string' && /^[A-Z]/.test(stopPlaceRef)) {
          request = ojpSDK.requests.LocationInformationRequest.initWithLocationName(stopPlaceRef, ['stop'], 10);
        }
        const response = await request.fetchResponse(ojpSDK);

        place = this.parsePlace(response);
      }

      if (!place) {
        continue;
      }

      if (isFrom) {
        this.fromTripPlace = TripPlace.initWithPlace(place);
      } else {
        this.toTripPlace = TripPlace.initWithPlace(place);
      }
    };

    this.viaTripLocations = [];

    const viaPartsS = this.queryParams.get('via') ?? null;
    const viaParts: string[] = (() => {
      if (viaPartsS === null) {
        return [];
      }
      const parts = viaPartsS.split(';');
      return parts;
    })();

    const defaultViaDwellTime = '0';

    const viaDwellTimes: number[] = (() => {
      const parts = new Array(viaParts.length).fill(defaultViaDwellTime);
      
      const viaDwellTimePartsS = this.queryParams.get('via_dwell_time') ?? null;
      const viaDwellTimeParts = viaDwellTimePartsS === null ? [] : viaDwellTimePartsS.split(';');

      for (const [index, viaDwellValue] of viaDwellTimeParts.entries()) {
        if (index in viaParts) {
          parts[index] = parseInt(viaDwellValue, 10);
        }
      }
      return parts;
    })();

    for (const [index, viaKey] of viaParts.entries()) {
      let place: AnyPlace | null = null;

      const coordsPlace = PlaceLocation.initFromLiteralCoords(viaKey);
      if (coordsPlace) {
        place = coordsPlace;
      } else {
        const request = ojpSDK.requests.LocationInformationRequest.initWithPlaceRef(viaKey, 10);
        const response = await request.fetchResponse(ojpSDK);
        place = this.parsePlace(response);
      }

      if (!place) {
        continue;
      }

      this.isViaEnabled = true;
      
      const viaTripLocation = TripPlace.initWithPlace(place);

      const dwellTime = viaDwellTimes[index] ?? defaultViaDwellTime;
      viaTripLocation.dwellTimeMinutes = dwellTime;

      this.viaTripLocations.push(viaTripLocation);
    };
    
    this.tripModeType = 'monomodal';
    const tripModeTypesS = this.queryParams.get('mode_types') ?? null;
    if (tripModeTypesS !== null) {
      this.tripModeType = tripModeTypesS.split(';')[0] as TripModeType;
    }

    this.tripTransportMode = 'public_transport';
    const tripTransportModesS = this.queryParams.get('transport_modes') ?? null;
    if (tripTransportModesS !== null) {
      this.tripTransportMode = tripTransportModesS.split(';')[0] as IndividualTransportMode;

      // handle v=1|2 cases when OJPv1 has different modes than OJPv2
      if (isOJPv2 && (this.tripTransportMode === 'self-drive-car')) {
        this.tripTransportMode = 'car';
      }
      if (!isOJPv2 && (this.tripTransportMode === 'car')) {
        this.tripTransportMode = 'self-drive-car';
      }
    }

    this.publicTransportModesFilter = (() => {
      const modes: ModeOfTransportType[] = [];

      const publicTransportModesS = this.queryParams.get('public_transport_modes') ?? null;
      if (publicTransportModesS === null) {
        return modes;
      }

      const userPublicTransportModes = publicTransportModesS.split(',').map(el => el.toLowerCase().trim());
      userPublicTransportModes.forEach(userPublicTransportMode => {
        if (userPublicTransportMode === 'bus') {
          modes.push('bus');
        }
        if (['ship', 'water'].includes(userPublicTransportMode)) {
          modes.push('water');
        }
        if (['rail', 'train'].includes(userPublicTransportMode)) {
          modes.push('rail');
        }
      });
      
      return modes;
    })();

    this.railSubmodesFilter = (() => {
      const railSubmodesS = this.queryParams.get('rail_submodes') ?? null;
      if (railSubmodesS === null) {
        return [];
      }

      const userRailSubmodes = railSubmodesS.split(',').map(el => el.toLowerCase().trim()) as OJP_Types.RailSubmodeEnum[];
      return userRailSubmodes;
    })();
    
    this.useRealTimeDataType = (() => {
      const userRealRealTimeDataTypeS = this.queryParams.get('real_time_data') ?? null;
      if (userRealRealTimeDataTypeS === 'full') {
        return 'full';
      }
      if (userRealRealTimeDataTypeS === 'none') {
        return 'none';
      }

      return 'explanatory';
    })();

    this.locationsUpdated.emit();
    this.updateURLs();

    this.isAdditionalRestrictionsEnabled = ['yes', 'true', '1'].includes(this.queryParams.get('advanced') ?? 'n/a');

    this.currentBoardingType = (() => {
      const userArrivalValue = this.queryParams.get('arrival') ?? 'n/a';

      if (['yes', 'true', '1'].includes(userArrivalValue)) {
        return 'Arr';
      }
      if (['yes', 'true', '1'].includes(userArrivalValue)) {
        return 'Arr';
      }

      return 'Dep';
    })();

    const userOptimisationMethod = this.queryParams.get('optimisation_method');
    if (userOptimisationMethod) {
      this.trOptimisationMethod = userOptimisationMethod as OJP_Types.OptimisationMethodEnum;
    }

    this.useBikeTransport = ['yes', 'true', '1'].includes(this.queryParams.get('bike_transport') ?? 'n/a');
    this.isAccessibleJourneysEnabled = ['yes', 'true', '1'].includes(this.queryParams.get('is_accesible') ?? 'n/a');

    this._initialLocationsChanges.next(true);
  }

  private parsePlace(response: AnyLocationInformationRequestResponse): AnyPlace | null {
    if (!response.ok) {
      console.log('ERROR - fetchPlace.LIR - issue');
      console.log(response);
      return null;
    }

    const placeResults = OJPHelpers.parseAnyPlaceResult(OJP_VERSION, response);
    if (placeResults.length === 0) {
      return null;
    }

    const place = PlaceBuilder.initWithPlaceResultSchema(OJP_VERSION, placeResults[0]);
    return place;
  }

  public async refetchEndpointsByName(language: OJP.Language) {
    const ojpSDK = this.createOJP_SDK_Instance(language);

    const endpointTypes: JourneyPointType[] = ['From', 'To'];
    for (const endpointType of endpointTypes) {
      const isFrom = endpointType === 'From';

      const tripLocation = isFrom ? this.fromTripPlace : this.toTripPlace;
      if (tripLocation === null) {
        continue;
      }

      const tripPlaceLocation = tripLocation.place;

      // Search nearby locations, in a bbox of 200x200m
      const bbox = GeoPositionBBOX.initFromGeoPosition(tripPlaceLocation.geoPosition, 200, 200);
      const bboxData = bbox.asFeatureBBOX();
      const request = ojpSDK.requests.LocationInformationRequest.initWithBBOX(bboxData, ['stop'], 300);

      const response = await request.fetchResponse(ojpSDK);

      if (!response.ok) {
          console.log('ERROR - failed to bbox lookup locations for "' + bboxData.join(', ') + '"');
          console.log(response);
          continue;
      }

      const placeResults = OJPHelpers.parseAnyPlaceResult(OJP_VERSION, response);

      const places = placeResults.map(placeResult => {
        const place = PlaceBuilder.initWithPlaceResultSchema(OJP_VERSION, placeResult);
        return place;
      }).filter(Boolean) as AnyPlace[];
      
      if (places.length === 0) {
        continue;
      }

      const sortedPlaces = sortPlaces(places, tripPlaceLocation);
      const nearbyPlace = sortedPlaces[0];
      if (isFrom) {
        this.fromTripPlace = TripPlace.initWithPlace(nearbyPlace);
      } else {
        this.toTripPlace = TripPlace.initWithPlace(nearbyPlace);
      }
    };

    this.updateURLs();
    this.locationsUpdated.emit();
  }

  public switchEndpoints() {
    const locationAux = Object.assign({}, this.fromTripPlace);
    this.fromTripPlace = Object.assign({}, this.toTripPlace);
    this.toTripPlace = Object.assign({}, locationAux);

    this.locationsUpdated.emit();
    this.mapActiveTripSelected.emit(null);

    this.searchParamsReset.emit();
    this.updateURLs();
  }

  public updateVia() {
    this.isViaEnabled = !this.isViaEnabled;
    if (!this.isViaEnabled) {
      this.viaTripLocations = [];
    }

    this.locationsUpdated.emit();
    this.mapActiveTripSelected.emit(null);

    this.searchParamsReset.emit();
    this.updateURLs();
  }

  updateTripEndpoint(place: AnyPlace | null, endpointType: JourneyPointType, updateSource: LocationUpdateSource) {
    if (endpointType === 'From') {
      if (place === null) {
        this.fromTripPlace = null;
      } else if (this.fromTripPlace) {
        this.fromTripPlace = this.patchTripPlace(this.fromTripPlace, place);
      } else {
        this.fromTripPlace = TripPlace.initWithPlace(place);
      }
    }
    if (endpointType === 'To') {
      if (place === null) {
        this.toTripPlace = null;
      } else if (this.toTripPlace) {
        this.toTripPlace = this.patchTripPlace(this.toTripPlace, place);
      } else {
        this.toTripPlace = TripPlace.initWithPlace(place);
      }
    }

    if (endpointType === 'Via') {
      if (place === null) {
        this.viaTripLocations = [];
      } else {
        const viaTripLocation = TripPlace.initWithPlace(place);
        if (this.viaTripLocations.length > 0) {
          viaTripLocation.dwellTimeMinutes = this.viaTripLocations[0].dwellTimeMinutes;
        }

        this.viaTripLocations = [viaTripLocation];
        this.isViaEnabled = true;
      }
    }

    this.locationsUpdated.emit();
    this.mapActiveTripSelected.emit(null);

    this.searchParamsReset.emit();
    this.updateURLs();
  }

  private patchTripPlace(tripPlace: TripPlace, place: AnyPlace) {
    const customTransportMode = tripPlace.customTransportMode ?? null;
    const minDistance = tripPlace.minDistance ?? null;
    const maxDistance = tripPlace.maxDistance ?? null;
    const minDuration = tripPlace.minDuration ?? null;
    const maxDuration = tripPlace.maxDuration ?? null;

    const newTripPlace = TripPlace.initWithPlace(place);
    newTripPlace.customTransportMode = customTransportMode;
    newTripPlace.minDistance = minDistance;
    newTripPlace.maxDistance = maxDistance;
    newTripPlace.minDuration = minDuration;
    newTripPlace.maxDuration = maxDuration;

    return newTripPlace;
  }

  updateViaPoint(place: AnyPlace, viaIDx: number) {
    this.viaTripLocations[viaIDx].place = place;

    this.locationsUpdated.emit();
    this.mapActiveTripSelected.emit(null);

    this.searchParamsReset.emit();
    this.updateURLs();
  }

  updateTrips(trips: Trip[]) {
    const tripsData = OJPHelpers.convertTripsToTripData(trips);
    this.tripsDataUpdated.emit(tripsData);

    this.currentTrips = trips;
    
    // for BLS, ZVV urls we need current trip in case we cant build these from coords-coords queries
    this.updateURLs();
  }

  private updateFares(fareResults: OJP_Types.FareResultSchema[]) {
    this.tripFaresUpdated.emit(fareResults);
  }

  public updateCurrentURL(router: Router, route: ActivatedRoute) {
    const queryParams = Object.fromEntries(this.computeQueryParams().entries());

    router.navigate([], {
      relativeTo: route,
      queryParams: queryParams,
    });
  }

  private computeQueryParams(): URLSearchParams {
    const queryParams = new URLSearchParams();
    queryParams.set('lang', this.languageService.language);

    const endpointTypes: JourneyPointType[] = ['From', 'To'];
    endpointTypes.forEach(endpointType => {
      const tripLocationPoint = endpointType === 'From' ? this.fromTripPlace : this.toTripPlace;
      const place = tripLocationPoint?.place ?? null;
      if (place === null) {
        return;
      }

      const queryParamKey = endpointType.toLowerCase();

      const stopPlaceRef: string | null = (() => {
        if (place.type === 'stop') {
          const stopPlace = place as StopPlace;
          return stopPlace.placeRef.ref;
        }

        return null;
      })();

      if (stopPlaceRef) {
        queryParams.append(queryParamKey, stopPlaceRef);
      } else {
        const placeCoordsWithName = place.geoPosition.asLatLngString(true);
        queryParams.append(queryParamKey, placeCoordsWithName);
      }
    });

    if (this.isViaEnabled) {
      const viaParamParts: string[] = [];
      const viaDwellTimeParts: string[] = [];
      this.viaTripLocations.forEach(viaTripLocation => {
        const place = viaTripLocation.place;
        if (place.type === 'stop') {
          const stopPlace = place as StopPlace;
          viaParamParts.push(stopPlace.placeRef.ref);
        } else {
          const geoPositionLngLatS = place.geoPosition.asLatLngString(true);
          viaParamParts.push(geoPositionLngLatS);
        }

        viaDwellTimeParts.push(viaTripLocation.dwellTimeMinutes?.toString() ?? '0');
      });
      if (viaParamParts.length > 0) {
        queryParams.append('via', viaParamParts.join(';'));
        queryParams.append('via_dwell_time', viaDwellTimeParts.join(';'));
      }
    }
    
    if (this.tripModeType !== 'monomodal') {
      queryParams.append('mode_types', this.tripModeType);
    }
    
    if (this.tripTransportMode !== 'public_transport') {
      queryParams.append('transport_modes', this.tripTransportMode);
    }

    if (this.publicTransportModesFilter.length > 0) {
      queryParams.append('public_transport_modes', this.publicTransportModesFilter.join(','));
    }

    if (this.currentBoardingType === 'Arr') {
      queryParams.append('arr', 'yes');
    }

    const now = new Date();
    const deltaNowMinutes = Math.abs((now.getTime() - this.departureDate.getTime()) / 1000 / 60);
    if (deltaNowMinutes > 5) {
      const dateTimeS = OJP.DateHelpers.formatDate(this.departureDate);
      
      const dayF = dateTimeS.substring(0, 10);
      queryParams.append('day', dayF);

      const hmF = dateTimeS.substring(11, 16);
      queryParams.append('time', hmF);
    }

    if (this.currentAppStage !== DEFAULT_APP_STAGE) {
      const stageS = this.currentAppStage.toLowerCase();
      queryParams.append('stage', stageS)
    }

    if (this.isAdditionalRestrictionsEnabled) {
      queryParams.append('advanced', 'yes');

      if (this.fromTripPlace?.minDistance !== null) {
        queryParams.append('min_distance', String(this.fromTripPlace?.minDistance));
      }
      if (this.fromTripPlace?.maxDistance !== null) {
        queryParams.append('max_distance', String(this.fromTripPlace?.maxDistance));
      }
      if (this.fromTripPlace?.minDuration !== null) {
        queryParams.append('min_duration', String(this.fromTripPlace?.minDuration));
      }
      if (this.fromTripPlace?.maxDuration !== null) {
        queryParams.append('max_duration', String(this.fromTripPlace?.maxDuration));
      }

      if (this.numberOfResults !== null) {
        queryParams.append('number_results', String((this.numberOfResults)));
      }
      if (this.numberOfResultsBefore !== null) {
        queryParams.append('number_results_before', String((this.numberOfResultsBefore)));
      }
      if (this.numberOfResultsAfter !== null) {
        queryParams.append('number_results_after', String((this.numberOfResultsAfter)));
      }

      if (this.useBikeTransport) {
        queryParams.append('bike_transport', 'yes');
      }

      if (this.isAccessibleJourneysEnabled) {
        queryParams.append('is_accesible', 'yes');
      }

      if (this.useRealTimeDataType !== 'explanatory') {
        queryParams.append('real_time_data', this.useRealTimeDataType);
      }

      if (this.railSubmodesFilter.length > 0) {
        queryParams.append('rail_submodes', this.railSubmodesFilter.join(','));
      }

      if (this.trOptimisationMethod) {
        queryParams.append('optimisation_method', this.trOptimisationMethod);
      }

      if ((this.walkSpeedDeviation !== null) && (this.walkSpeedDeviation !== 100)) {
        queryParams.append('walk_speed_deviation', this.walkSpeedDeviation.toString());
      }
    }

    if (OJP_VERSION === '1.0') {
      queryParams.append('v', '1');
    }

    if (FLAG_USE_2nd_SHAPE_PROVIDER) {
      queryParams.append('shapes', 'yes');
    }
    if (FLAG_NEW_ISSUE_FLOW) {
      queryParams.append('new-issue-flow', 'yes');
    }

    return queryParams;
  }

  public updateURLs() {
    const queryParams = this.computeQueryParams();

    const permalinkQueryParams = new URLSearchParams(queryParams);
    const currentQueryParams = new URLSearchParams(document.location.search);
    const userVersion = currentQueryParams.get('v');
    if (userVersion) {
      permalinkQueryParams.append('v', userVersion);
    }
    this.permalinkRelativeURL = document.location.pathname.replace('/embed', '') + '?' + permalinkQueryParams.toString();
    
    this.updateLinkedURLs(queryParams);

    const embedQueryParams = new URLSearchParams();
    const keepKeys = ['from', 'to', 'lang'];
    keepKeys.forEach(key => {
      const value = queryParams.get(key);
      if (value !== null) {
        embedQueryParams.append(key, value);
      }
    });

    this.embedQueryParams = embedQueryParams;
  }

  private updateLinkedURLs(queryParams: URLSearchParams) {
    const isOJPv2 = OJP_VERSION === '2.0';

    const otherVersionQueryParams = new URLSearchParams(queryParams);
    this.updateStageLinkedURL(otherVersionQueryParams, isOJPv2);
    if (isOJPv2) {
      // v1
      otherVersionQueryParams.set('v', '1');
      this.otherVersionURLText = 'OJP 1.0';
    } else {
      // v2
      otherVersionQueryParams.delete('v');
      this.otherVersionURLText = 'OJP 2.0';
    }
    this.otherVersionURL = 'search?' + otherVersionQueryParams.toString();

    const dateF = OJP.DateHelpers.formatDate(this.departureDate);

    // TU linked urls need stop places from from/to
    // => build an array of stop places in this order
    //  - fromTripPlace if 'stop'
    //  - take all trip legs endpoints that are 'stop'
    //  - toTripPlace if 'stop'
    const currentTripStopPlaces: StopPlace[] = (() => {
      const stopPlaces: StopPlace[] = [];

      if (this.fromTripPlace?.place.type === 'stop') {
        // first is the FROM StoPlace if present
        stopPlaces.push(this.fromTripPlace.place as StopPlace);
      }

      if (this.currentTrips.length > 0) {
        const firstTrip = this.currentTrips[0];
        firstTrip.legs.forEach(leg => {
          if ((leg.fromPlace !== null) && (leg.fromPlace.type === 'stop')) {
            const stopPlace = leg.fromPlace as StopPlace;
            stopPlaces.push(stopPlace);
          }
          if ((leg.toPlace !== null) && (leg.toPlace.type === 'stop')) {
            const stopPlace = leg.toPlace as StopPlace;
            stopPlaces.push(stopPlace);
          }
        });
      }

      if (this.toTripPlace?.place.type === 'stop') {
        // last is the TO StoPlace if present
        stopPlaces.push(this.toTripPlace.place as StopPlace);
      }

      return stopPlaces;
    })();

    this.sbbURL = (() => {
      if (currentTripStopPlaces.length < 2) {
        return null;
      }

      const stopsData: string[] = [];      
      const endpointTypes: JourneyPointType[] = ['From', 'To'];
      endpointTypes.forEach(endpointType => {
        const isFrom = endpointType === 'From';
        const stopPlace = isFrom ? currentTripStopPlaces[0] : currentTripStopPlaces[currentTripStopPlaces.length - 1];
        
        const stopPlaceRef = DataHelpers.convertStopPointToStopPlace(stopPlace.placeRef.ref);

        const stopPart = stopPlace.computeName() + ' (OJP Demo)' + '_I' + stopPlaceRef;
        stopsData.push(stopPart);
      });

      const dayF = dateF.substring(0, 10);

      const queryTime = dateF.substring(11, 16).replace(':', '_');
      const queryMoment = this.currentBoardingType === 'Dep' ? 'dep' : 'arr';

      const params = new URLSearchParams({
        stops: stopsData.join('~'),
        day: dayF,
        moment: queryMoment,
        time: queryTime,
        ref: 'OJP_DemoApp',
      });

      // https://www.sbb.ch/de?stops=FOOBART+Nene_I8592588~Thun,+Arena+Thun_I8594535&day=2026-03-13&moment=dep&time=23_08
      const url = 'https://www.sbb.ch/' + this.languageService.language + '?' + params.toString();

      return url;
    })();

    this.blsURL = (() => {
      // 14.03.2026
      const queryDate = dateF.substring(8, 10) + '.' + dateF.substring(5, 7) + '.' + dateF.substring(0, 4);
      const queryTime = dateF.substring(11, 16);

      const queryDatetimeType = this.currentBoardingType === 'Dep' ? 'departure' : 'arrival';

      const params = new URLSearchParams({
        date: queryDate,
        time: queryTime,
        datetimeType: queryDatetimeType,
        selectCluster: '0',
        timeSel: '1',
      });

      if (currentTripStopPlaces.length >= 2) {
        const endpointTypes: JourneyPointType[] = ['From', 'To'];
        endpointTypes.forEach(endpointType => {
          const isFrom = endpointType === 'From';
          const stopPlace = isFrom ? currentTripStopPlaces[0] : currentTripStopPlaces[currentTripStopPlaces.length - 1];
          const stopPlaceRef = DataHelpers.convertStopPointToStopPlace(stopPlace.placeRef.ref);
          if (isFrom) {
            params.set('S', stopPlaceRef);
          } else {
            params.set('Z', stopPlaceRef);
          }
        });
      }

      if ((params.get('S') === null) || (params.get('Z') === null)) {
        return null;
      }

      const url = 'https://www.bls.ch/en/fahren/fahrplan#/?' + params.toString();

      return url;
    })();

    this.zvvURL = (() => {
      const dayF = dateF.substring(0, 10);
      const queryTime = dateF.substring(11, 16);

      const params = new URLSearchParams({
        tab: 'connections',
        date: dayF,
        time: queryTime,
      });

      const endpointTypes: JourneyPointType[] = ['From', 'To'];
      endpointTypes.forEach(endpointType => {
        const isFrom = endpointType === 'From';
        const endpointPlace = isFrom ? this.fromTripPlace?.place : this.toTripPlace?.place;
        if (endpointPlace === undefined) {
          return;
        }

        if (endpointPlace.type === 'stop') {
          const stopPlace = endpointPlace as StopPlace;
          const zvvId = DataHelpers.generateZVV_Id(stopPlace);
          
          const queryParamPrefix = endpointType.toLowerCase();
          params.set(queryParamPrefix + 'id', zvvId);
          params.set(queryParamPrefix + 'lat', endpointPlace.geoPosition.latitude.toString());
          params.set(queryParamPrefix + 'lon', endpointPlace.geoPosition.longitude.toString());
          params.set(queryParamPrefix + 'name', endpointPlace.computeName());
        }

        if (endpointPlace.type === 'location') {
          const locationPlace = endpointPlace as PlaceLocation;
          const queryParamPrefix = endpointType.toLowerCase();
          params.set(queryParamPrefix + 'lat', locationPlace.geoPosition.latitude.toString());
          params.set(queryParamPrefix + 'lon', locationPlace.geoPosition.longitude.toString());
          params.set(queryParamPrefix + 'name', locationPlace.computeName());
        }
      });

      if ((params.get('fromlat') === null) || (params.get('tolat') === null)) {
        return null;
      }

      const url = 'https://www.zvv.ch/en/timetable-and-information/timetable.html?' + params.toString();
      
      return url;
    })();
  }

  public computeStationBoardDeparturesURL(place: StopPlace | PlaceLocation): string {
    const queryParams = new URLSearchParams({ lang: this.languageService.language });

    if (this.currentAppStage !== DEFAULT_APP_STAGE) {
      queryParams.set('stage', this.currentAppStage.toLowerCase());
    }
    if (FLAG_USE_2nd_SHAPE_PROVIDER) {
      queryParams.set('shapes', 'yes');
    }
    if (FLAG_NEW_ISSUE_FLOW) {
      queryParams.set('new-issue-flow', 'yes');
    }

    if (place instanceof StopPlace) {
      let stopRef = place.placeRef.ref;
      if (place.parentRef !== null) {
        stopRef = place.parentRef;
      }
      queryParams.set('stop_id', stopRef);
      if (OJP_VERSION === '1.0') {
        queryParams.set('v', '1');
      }
    } else {
      queryParams.set('lat', place.geoPosition.latitude.toFixed(6));
      queryParams.set('lon', place.geoPosition.longitude.toFixed(6));
      if (OJP_VERSION === '1.0') {
        this.updateStageLinkedURL(queryParams, false);
      }
    }

    const url = './board?' + queryParams.toString();
    return url;
  }

  public updateStageLinkedURL(queryParams: URLSearchParams, isOJPv2: boolean) {
    const newStage: APP_STAGE | null = (() => {
      if (isOJPv2) {
        // target beta is OJPv1
        if (this.currentAppStage === 'V2-INT') {
          return 'INT';
        }
        if (this.currentAppStage === 'V2-TEST') {
          return 'TEST';
        }
      } else {
        // target beta is OJPv2
        if (this.currentAppStage === 'INT') {
          return 'V2-INT';
        }
        if (this.currentAppStage === 'TEST') {
          return 'V2-TEST';
        }
      }
      
      return null;
    })();

    if (newStage === null) {
      queryParams.delete('stage');
    } else {
      queryParams.set('stage', newStage);
    }

    return queryParams;
  }

  public computeBBOX(): GeoPositionBBOX {
    const tripPlaces: TripPlace[] = [];
    if (this.fromTripPlace) {
      tripPlaces.push(this.fromTripPlace);
    }
    this.viaTripLocations.forEach(viaTripLocation => {
      tripPlaces.push(viaTripLocation);
    });
    if (this.toTripPlace) {
      tripPlaces.push(this.toTripPlace);
    }

    const bbox = new GeoPositionBBOX([]);
    tripPlaces.forEach(tripPlace => {
      bbox.extend(tripPlace.place.geoPosition);
    });

    return bbox;
  }

  private computeInitialDate(): Date {
    const defaultDate = new Date();
    defaultDate.setSeconds(0, 0);

    const userDateTimeS: string | null = (() => {
      const userDay = this.queryParams.get('day');
      const userTime = this.queryParams.get('time');
      if (userDay && userTime) {
        // 2026-03-19 12:21:00
        const userDateTimeF = userDay + ' ' + userTime + ':00';
        return userDateTimeF;
      }

      // following string dates are matched
      // 2025-08-01 10:00
      // 2025-08-01 10:00:00
      // 2025-08-01
      // 2025-09-17T11:15:00
      // 29.Dec.2025 10:00
      const userLegacyDateTime = this.queryParams.get('trip_datetime');
      if (userLegacyDateTime) {
        return userLegacyDateTime;
      }

      return null;
    })();

    if (userDateTimeS === null) {
      return defaultDate;
    }

    const dateTS = Date.parse(userDateTimeS);
    if (isNaN(dateTS)) {
      console.error('CANT parse custom date string: ' + userDateTimeS + ', using current datetime instead');
      return defaultDate;
    }

    const tripDateTime = new Date(dateTS);
    tripDateTime.setSeconds(0, 0);

    return tripDateTime;
  }

  public getStageConfig(forStage: APP_STAGE = this.currentAppStage): OJP.HTTPConfig {
    const stageConfig = APP_CONFIG.stages[forStage] ?? null;

    if (stageConfig === null) {
      console.error('ERROR - cant find stage' + forStage + ' using PROD');
      return EMPTY_HTTPConfig;
    }

    stageConfig.url = stageConfig.url.replace('[REQUESTOR_REF]', REQUESTOR_REF);

    return stageConfig;
  }

  public updateAppStage(newStage: APP_STAGE) {
    this.currentAppStage = newStage;
    this.stageChanged.emit(newStage);
    this.updateURLs();
  }

  public updateDepartureDateTime(newDateTime: Date) {
    this.departureDate = newDateTime;
    this.updateURLs();
  }

  public updateTripMode() {
    this.updateURLs();
  }

  private computeTripPlacesToUpdate(): TripPlace[] {
    const tripPlacesToUpdate: TripPlace[] = [];

    const endpointTypes: JourneyPointType[] = ['From', 'To'];
    endpointTypes.forEach(endpointType => {
      const isFrom = endpointType === 'From';
      const tripPlace = isFrom ? this.fromTripPlace : this.toTripPlace;
      if (tripPlace === null) {
        return;
      }

      // discard FROM for mode_at_end
      if ((this.tripModeType === 'mode_at_end') && isFrom) {
        return;
      }

      // discard TO for mode_at_start
      if ((this.tripModeType === 'mode_at_start') && !isFrom) {
        return;
      }

      tripPlacesToUpdate.push(tripPlace);
    });

    return tripPlacesToUpdate;
  }

  public updateTripLocationRestrictions(minDuration: number | null, maxDuration: number | null, minDistance: number | null, maxDistance: number | null) {
    const tripLocationsToUpdate = this.computeTripPlacesToUpdate();

    tripLocationsToUpdate.forEach(tripLocation => {
      tripLocation.minDuration = minDuration;
      tripLocation.maxDuration = maxDuration;
      tripLocation.minDistance = minDistance;
      tripLocation.maxDistance = maxDistance;
    });
  }

  public updateTripLocationCustomMode() {
    const tripLocationsToUpdate = this.computeTripPlacesToUpdate();

    tripLocationsToUpdate.forEach(tripLocation => {
      if (this.tripTransportMode === 'public_transport') {
        tripLocation.customTransportMode = null;
      } else {
        tripLocation.customTransportMode = this.tripTransportMode;
      }
    });
  }

  public updateParamsFromTrip(trip: Trip) {
    const hasLegs = trip.legs.length > 0;
    if (!hasLegs) {
      return;
    }

    const firstLeg = trip.legs[0];
    if (firstLeg.fromPlace) {
      this.fromTripPlace = TripPlace.initWithPlace(firstLeg.fromPlace);
    }

    const lastLeg = trip.legs[trip.legs.length - 1];
    if (lastLeg.toPlace) {
      this.toTripPlace = TripPlace.initWithPlace(lastLeg.toPlace);
    }

    this.viaTripLocations = [];
    
    this.tripModeType = 'monomodal';
    this.tripTransportMode = 'public_transport';

    this.locationsUpdated.emit();
    this.updateURLs();
  }

  public async fetchFares(language: OJP.Language) {
    if (this.currentTrips.length === 0) {
      return;
    }

    // fetch fares only for the public transport
    if (!( (this.tripModeType === 'monomodal') && (this.tripTransportMode === 'public_transport') )) {
      return;
    }

    const trips = this.currentTrips;
    const fareResults = await this.fetchFaresForTrips(language, trips);
    this.updateFares(fareResults);
  }

  public async fetchFaresForTrips(language: OJP.Language, trips: Trip[]): Promise<OJP_Types.FareResultSchema[]> {
    const fareHttpConfig = this.getStageConfig('NOVA-INT');
    const ojpSDK = OJP.SDK.v1(REQUESTOR_REF, fareHttpConfig, language);
    
    const ojpV1Trips = trips.map(trip => trip.asLegacyOJP_Schema());
    const fareRequest = ojpSDK.requests.FareRequest.initWithOJPv1Trips(ojpV1Trips);

    try {
      const response = await fareRequest.fetchResponse(ojpSDK);
      if (!response.ok) {
        console.log('ERROR: fetchFareRequestResponse');
        console.log(response);
        
        return [];
      }

      return response.value.fareResult;
    } catch (error) {
      console.error('Fetch Fare Error: ', error);
      return [];
    }
  }

  public hasPublicTransport(): boolean {
    return this.tripTransportMode === 'public_transport';
  }

  public createOJP_SDK_Instance(language: OJP.Language): OJP.AnySDK {
    const isOJPv2 = OJP_VERSION === '2.0';

    const appStage = this.currentAppStage;
    const stageConfig = this.getStageConfig(appStage);
    if (stageConfig.authToken === null) {
      console.error('WARNING: authorization not set for stage=' + appStage);
      console.log(stageConfig);
    }

    if (isOJPv2) {
      const sdk = OJP.SDK.create(REQUESTOR_REF, stageConfig, language);
      return sdk;
    } else {
      const sdk = OJP.SDK.v1(REQUESTOR_REF, stageConfig, language);
      return sdk;
    }
  }
}
