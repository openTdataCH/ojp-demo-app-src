import { EventEmitter, Injectable } from "@angular/core";

import * as OJP from "ojp-sdk";

import { LegStopPointData } from "../shared/components/service-stops.component";
import { TripInfoResult } from "../shared/models/trip-info-result";
import { APP_STAGE } from "../config/constants";

interface TripInfoRequestOptions {
  useExternalCoordinates?: boolean;
  operatingDayRef?: string;
}

@Injectable( {providedIn: 'root'} )
export class TripInfoService {
  // store visibility heckbox state
  public defaultLinkProjectionVisible = true;
  public externalLinkProjectionVisible = false;
  
  // broadcast visibility checkbox changes
  public linkProjectionVisibilityUpdated = new EventEmitter<void>();
  
  // broadcast TripInfoResult result / null 
  public tripInfoResultUpdated = new EventEmitter<TripInfoResult | null>();
  public externalTripInfoResultUpdated = new EventEmitter<TripInfoResult | null>();
  
  public locationSelected = new EventEmitter<LegStopPointData>();
  public stageChanged = new EventEmitter<APP_STAGE>();

  public buildRequest(sdk: OJP.AnySDK, journeyRef: string, journeyDateTime: Date, options: TripInfoRequestOptions = {}) {
    const request = sdk.requests.TripInfoRequest.initWithJourneyRef(journeyRef, journeyDateTime);
    if (options.operatingDayRef) {
      request.payload.operatingDayRef = options.operatingDayRef;
    }
    request.enableTrackProjection();

    if (request.payload.params) {
      const extension = request.payload.params.extension ?? {};
      if (options.useExternalCoordinates) {
        extension.useExternalCoordinates = true;
      } else {
        extension.useExternalCoordinates = undefined;
      }
      request.payload.params.extension = extension;
    }

    return request;
  }
}
