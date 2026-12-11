import { EventEmitter, Injectable } from "@angular/core";
import { BehaviorSubject } from "rxjs";

import mapgl from "maplibre-gl";

import { StationBoardType } from "./types/stop-event";
import { StopEventResult } from "../shared/models/stop-event-result";
import { APP_STAGE } from "../config/constants";
import { PlaceLocation } from "../shared/models/place/location";
import { StopPlace } from "../shared/models/place/stop-place";

export type StationBoardSearchPlace = StopPlace | PlaceLocation;

export type StationBoardData = {
    type: StationBoardType,
    items: StopEventResult[],
};

@Injectable( {providedIn: 'root'} )
export class StationBoardService {
    public searchPlaceUpdated = new BehaviorSubject<StationBoardSearchPlace | null>(null);
    public searchPlaceCenterRequested = new EventEmitter<StationBoardSearchPlace>();
    public searchRadiusUpdated = new BehaviorSubject<number | null>(null);
    public searchRadiusDragEnded = new EventEmitter<void>();
    public stationBoardDataUpdated = new EventEmitter<StationBoardData>();
    public stationBoardEntrySelected = new EventEmitter<StopEventResult | null>();
    public panToStopRequested = new EventEmitter<mapgl.LngLatLike>();
    public stationOnMapClicked = new EventEmitter<mapgl.MapGeoJSONFeature>();
    public searchMarkerDropped = new EventEmitter<StationBoardSearchPlace>();
    public stageChanged = new EventEmitter<APP_STAGE>();

    public searchDate = new Date();

    constructor() {}
}
