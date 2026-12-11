import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { combineLatest, Subscription } from 'rxjs';

import * as GeoJSON from 'geojson';
import mapgl from 'maplibre-gl'

import { FLAG_USE_2nd_SHAPE_PROVIDER, OJP_VERSION } from '../../config/constants';
import { MapService } from '../../shared/services/map.service';
import { UserTripService } from '../../shared/services/user-trip.service';
import { StationBoardSearchPlace, StationBoardService } from '../station-board.service';
import { TripInfoService } from '../../trip-info/trip-info.service';

import { StopEventServiceRenderer } from './stop-event-service-renderer/stop-event-service-renderer';
import { MapHelpers } from '../../map/helpers/map.helpers';
import { MapAvailableLevelsControl } from '../../map/controls/map-available-levels-control';
import { MapDebugControl } from '../../map/controls/map-debug-control';
import { MapLayersLegendControl } from '../../map/controls/map-layers-legend-control';
import { LanguageService } from '../../shared/services/language.service';
import { StopEventResult } from '../../shared/models/stop-event-result';
import { TripInfoResult } from '../../shared/models/trip-info-result';
import { PlaceLocation } from '../../shared/models/place/location';
import { StopPlace } from '../../shared/models/place/stop-place';

@Component({
  selector: 'station-board-map',
  templateUrl: './station-board-map.component.html',
  styleUrls: ['./station-board-map.component.scss']
})
export class StationBoardMapComponent implements OnInit, OnDestroy {
  @ViewChild(MapAvailableLevelsControl, { static: true }) private mapAvailableLevelsControl!: MapAvailableLevelsControl;
  @ViewChild(MapDebugControl, { static: true }) private mapDebugControl!: MapDebugControl;
  @ViewChild(MapLayersLegendControl, { static: true }) private mapLayersLegendControl!: MapLayersLegendControl;

  public readonly serviceRouteColor = '#0F766E';
  public mapLoadingPromise: Promise<mapgl.Map> | null;
  private map: mapgl.Map | null = null;
  private stopEventServiceRenderer: StopEventServiceRenderer | null
  
  private searchMarker: mapgl.Marker | null;
  private searchMarkerDragId = 0;
  
  private mapSubscriptions = new Subscription();
  private entrySelectionId = 0;
  
  private radiusHandle: mapgl.Marker | null = null;
  private radiusHandleBearing: number = Math.PI / 2;
  private isRadiusHandleDragging: boolean = false;

  constructor(
    private userTripService: UserTripService,
    private mapService: MapService,
    private stationBoardService: StationBoardService,
    private tripInfoService: TripInfoService,
    private languageService: LanguageService,
    private sanitizer: DomSanitizer,
  ) {
    this.mapLoadingPromise = null;
    this.stopEventServiceRenderer = null;
    this.searchMarker = null;
  }

  ngOnDestroy(): void {
    this.mapSubscriptions.unsubscribe();
    this.entrySelectionId += 1;
    this.searchMarkerDragId += 1;
    this.searchMarker?.remove();
    this.radiusHandle?.remove();
    this.map?.remove();
    this.map = null;
    this.mapLoadingPromise = null;
    this.stopEventServiceRenderer = null;
    this.searchMarker = null;
    this.radiusHandle = null;
  }

  ngOnInit(): void {
    this.initMap()

    const mapCenterAndZoomRequested = this.mapService.newMapCenterAndZoomRequested.subscribe(mapData => {
      if (this.map !== null) {
        this.map.jumpTo({
          center: mapData.lnglat,
          zoom: mapData.zoom,
        });
      }
    });
    this.mapSubscriptions.add(mapCenterAndZoomRequested);

    const searchPlaceCenterRequested = this.stationBoardService.searchPlaceCenterRequested.subscribe(searchPlace => {
      if (this.map !== null) {
        this._centerOnSearchPlace(this.map, searchPlace);
      }
    });
    this.mapSubscriptions.add(searchPlaceCenterRequested);

    const entrySelected = this.stationBoardService.stationBoardEntrySelected.subscribe(stopEvent => {
      this.entrySelectionId += 1;
      const selectionId = this.entrySelectionId;
      this.mapLoadingPromise?.then(() => {
        void this.updateMapForEntry(stopEvent, selectionId);
      });
    });
    this.mapSubscriptions.add(entrySelected);

    const panToStopRequested = this.stationBoardService.panToStopRequested.subscribe(lngLat => {
      const selectionId = this.entrySelectionId;
      this.mapLoadingPromise?.then(map => {
        if (selectionId !== this.entrySelectionId) {
          return;
        }

        const point = map.project(lngLat);
        const canvas = map.getCanvas();
        const isInView = point.x >= 0 && point.x <= canvas.clientWidth
          && point.y >= 0 && point.y <= canvas.clientHeight;
        if (!isInView) {
          map.panTo(lngLat);
        }
      });
    });
    this.mapSubscriptions.add(panToStopRequested);
  }
  
  private initMap() {
    const map = this.mapService.createMap('map_canvas_station_board');
    this.map = map;

    this.mapLoadingPromise = new Promise<mapgl.Map>(resolve => {
      // The style can accept layers before the initial basemap tiles finish loading.
      map.once('style.load', () => {
        this.onMapStyleReady(map);
        resolve(map);
      });
    });
  }

  private onMapStyleReady(map: mapgl.Map) {
    if (this.mapSubscriptions.closed) {
      return;
    }

    this.mapService.addControls(map, this.mapDebugControl, this.mapLayersLegendControl, this.mapAvailableLevelsControl);

    this.addMapListeners(map);

    this.mapService.addRasterLayers(map);

    this.stopEventServiceRenderer = new StopEventServiceRenderer(map, {
      lineColor: this.serviceRouteColor,
      previousLineOpacity: 0.5,
      lineCasing: { color: '#FFFFFF', width: 6 },
    });
    this.addRadiusLayers(map);
    const searchPlaceUpdated = this.stationBoardService.searchPlaceUpdated.subscribe(searchPlace => {
      this.updateSearchMarker(map, searchPlace);
    });
    this.mapSubscriptions.add(searchPlaceUpdated);

    const radiusCircleUpdated = combineLatest([
      this.stationBoardService.searchPlaceUpdated,
      this.stationBoardService.searchRadiusUpdated,
    ]).subscribe(([searchPlace, radius]) => {
      this.updateRadiusCircle(map, searchPlace, radius);
    });
    this.mapSubscriptions.add(radiusCircleUpdated);

    const initialPlace = this.stationBoardService.searchPlaceUpdated.value;
    if (initialPlace instanceof PlaceLocation) {
      this._centerOnSearchPlace(map, initialPlace);
    }
  }

  private _centerOnSearchPlace(map: mapgl.Map, searchPlace: StationBoardSearchPlace): void {
    const center = searchPlace.geoPosition.asLngLat();
    const radius = this.stationBoardService.searchRadiusUpdated.value;
    if (radius === null) {
      map.jumpTo({ center, zoom: 16 });
      return;
    }

    const bounds = new mapgl.LngLatBounds();
    const coordinates = this._getRadiusCircleCoordinates(center, radius);
    for (const coordinate of coordinates) {
      bounds.extend(coordinate);
    }
    this.mapService.zoomToBounds(map, { bounds, disableEase: true });
  }

  public setServiceRouteVisible(visible: boolean): void {
    this.stopEventServiceRenderer?.setVisible(visible);
  }

  private addRadiusLayers(map: mapgl.Map): void {
    map.addSource('station-board-radius', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.addLayer({
      id: 'station-board-radius-fill',
      type: 'fill',
      source: 'station-board-radius',
      paint: {
        'fill-color': '#0066cc',
        'fill-opacity': 0.12,
      },
    });

    map.addLayer({
      id: 'station-board-radius-outline',
      type: 'line',
      source: 'station-board-radius',
      paint: {
        'line-color': '#0066cc',
        'line-width': 2,
      },
    });
  }

  private updateRadiusCircle(map: mapgl.Map, searchPlace: StationBoardSearchPlace | null, radius: number | null): void {
    const data: GeoJSON.FeatureCollection<GeoJSON.Polygon> = {
      type: 'FeatureCollection',
      features: [],
    };

    if (searchPlace !== null && radius !== null) {
      const center = searchPlace.geoPosition.asLngLat();
      const coordinates = this._getRadiusCircleCoordinates(center, radius);
      data.features.push({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [coordinates],
        },
      });
    }

    const source = map.getSource('station-board-radius') as mapgl.GeoJSONSource;
    source.setData(data);
    this._updateRadiusHandle(map, searchPlace, radius);
  }

  private _getRadiusCircleCoordinates(center: [number, number], radius: number): [number, number][] {
    const earthRadius = 6371000;
    const angularRadius = radius / earthRadius;
    const centerLatitude = center[1] * Math.PI / 180;
    const centerLongitude = center[0] * Math.PI / 180;
    const coordinates: [number, number][] = [];
    const pointCount = 64;

    for (let index = 0; index < pointCount; index += 1) {
      const bearing = index * 2 * Math.PI / pointCount;
      const latitude = Math.asin(
        Math.sin(centerLatitude) * Math.cos(angularRadius)
        + Math.cos(centerLatitude) * Math.sin(angularRadius) * Math.cos(bearing)
      );
      const longitude = centerLongitude + Math.atan2(
        Math.sin(bearing) * Math.sin(angularRadius) * Math.cos(centerLatitude),
        Math.cos(angularRadius) - Math.sin(centerLatitude) * Math.sin(latitude)
      );

      coordinates.push([longitude * 180 / Math.PI, latitude * 180 / Math.PI]);
    }

    coordinates.push(coordinates[0]);
    return coordinates;
  }

  private _updateRadiusHandle(map: mapgl.Map, searchPlace: StationBoardSearchPlace | null, radius: number | null): void {
    if (searchPlace === null || radius === null) {
      this.radiusHandle?.remove();
      this.radiusHandle = null;
      this.isRadiusHandleDragging = false;
      return;
    }

    if (this.radiusHandle === null) {
      const handleElement = document.createElement('div');
      handleElement.title = 'Drag to adjust radius';
      handleElement.style.width = '16px';
      handleElement.style.height = '16px';
      handleElement.style.borderRadius = '50%';
      handleElement.style.backgroundColor = '#ffffff';
      handleElement.style.border = '2px solid #0066cc';
      handleElement.style.cursor = 'grab';
      handleElement.addEventListener('click', event => {
        event.stopPropagation();
      });

      this.radiusHandle = new mapgl.Marker({ element: handleElement, draggable: true });
      this.radiusHandle.on('dragstart', () => {
        this.isRadiusHandleDragging = true;
      });
      this.radiusHandle.on('drag', () => {
        this._updateRadiusFromHandle();
      });
      this.radiusHandle.on('dragend', () => {
        this.isRadiusHandleDragging = false;
        this._updateRadiusFromHandle(true);
      });
    }

    if (this.isRadiusHandleDragging) {
      return;
    }

    const angularRadius = radius / 6371000;
    const centerLatitude = searchPlace.geoPosition.latitude * Math.PI / 180;
    const centerLongitude = searchPlace.geoPosition.longitude * Math.PI / 180;
    const latitude = Math.asin(
      Math.sin(centerLatitude) * Math.cos(angularRadius)
      + Math.cos(centerLatitude) * Math.sin(angularRadius) * Math.cos(this.radiusHandleBearing)
    );
    const longitude = centerLongitude + Math.atan2(
      Math.sin(this.radiusHandleBearing) * Math.sin(angularRadius) * Math.cos(centerLatitude),
      Math.cos(angularRadius) - Math.sin(centerLatitude) * Math.sin(latitude)
    );
    this.radiusHandle.setLngLat([longitude * 180 / Math.PI, latitude * 180 / Math.PI]);
    this.radiusHandle.addTo(map);
  }

  private _updateRadiusFromHandle(dragEnded = false): void {
    const searchPlace = this.stationBoardService.searchPlaceUpdated.value;
    if (searchPlace === null || this.radiusHandle === null) {
      return;
    }

    const handlePosition = this.radiusHandle.getLngLat();
    const centerLatitude = searchPlace.geoPosition.latitude * Math.PI / 180;
    const handleLatitude = handlePosition.lat * Math.PI / 180;
    const longitudeDifference = (handlePosition.lng - searchPlace.geoPosition.longitude) * Math.PI / 180;
    this.radiusHandleBearing = Math.atan2(
      Math.sin(longitudeDifference) * Math.cos(handleLatitude),
      Math.cos(centerLatitude) * Math.sin(handleLatitude)
      - Math.sin(centerLatitude) * Math.cos(handleLatitude) * Math.cos(longitudeDifference)
    );

    const center = new mapgl.LngLat(searchPlace.geoPosition.longitude, searchPlace.geoPosition.latitude);
    const radius = Math.max(1, Math.round(center.distanceTo(handlePosition)));
    this.stationBoardService.searchRadiusUpdated.next(radius);
    if (dragEnded) {
      this.stationBoardService.searchRadiusDragEnded.emit();
    }
  }

  private updateSearchMarker(map: mapgl.Map, searchPlace: StationBoardSearchPlace | null): void {
    this.searchMarkerDragId += 1;
    if (searchPlace === null) {
      this.searchMarker?.remove();
      this.searchMarker = null;
      return;
    }

    const lngLat = searchPlace.geoPosition.asLngLat();
    if (this.searchMarker !== null) {
      this.searchMarker.setLngLat(lngLat);
      return;
    }

    const markerElement = document.createElement('div');
    markerElement.className = 'marker-journey-endpoint marker-journey-endpoint-Via';
    markerElement.style.cursor = 'grab';

    const marker = new mapgl.Marker({
      element: markerElement,
      anchor: 'bottom',
      draggable: true,
    });
    marker.on('dragstart', () => {
      this.searchMarkerDragId += 1;
    });
    marker.on('dragend', () => {
      void this.handleSearchMarkerDrop(map, marker);
    });

    marker.setLngLat(lngLat);
    marker.addTo(map);
    this.searchMarker = marker;
  }

  private async handleSearchMarkerDrop(map: mapgl.Map, marker: mapgl.Marker): Promise<void> {
    const dragId = this.searchMarkerDragId;
    const lngLat = marker.getLngLat().wrap();
    let nearbyStop: StopPlace | undefined;
    try {
      const sdk = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
      const nearbyPlaces = await this.mapService.findNearbyPlaces(map, lngLat, sdk);
      nearbyStop = nearbyPlaces.find((place): place is StopPlace => {
        return place instanceof StopPlace;
      });
    } catch (error) {
      console.error('Could not find a stop near the station marker:', error);
    }

    if (dragId !== this.searchMarkerDragId) {
      return;
    }

    if (nearbyStop === undefined && OJP_VERSION === '1.0') {
      const selectedPlace = this.stationBoardService.searchPlaceUpdated.value;
      if (selectedPlace !== null) {
        marker.setLngLat(selectedPlace.geoPosition.asLngLat());
      }
      return;
    }

    const searchPlace = nearbyStop ?? new PlaceLocation(lngLat.lng, lngLat.lat);
    this.stationBoardService.searchMarkerDropped.emit(searchPlace);
  }

  private async updateMapForEntry(stopEvent: StopEventResult | null, selectionId: number): Promise<void> {
    const renderer = this.stopEventServiceRenderer;
    if (renderer === null || selectionId !== this.entrySelectionId) {
      return;
    }

    if (stopEvent === null) {
      renderer.resetStopEventLayers();
      return;
    }

    renderer.drawStopEvent(stopEvent);

    const journeyRef = stopEvent.service.journeyRef;
    if (!journeyRef?.trim()) {
      return;
    }

    try {
      const language = this.languageService.language;
      const sdk = this.userTripService.createOJP_SDK_Instance(language);
      const request = this.tripInfoService.buildRequest(sdk, journeyRef, this.stationBoardService.searchDate, {
        useExternalCoordinates: FLAG_USE_2nd_SHAPE_PROVIDER,
        operatingDayRef: stopEvent.service.operatingDayRef,
      });

      const response = await request.fetchResponse(sdk);
      if (selectionId !== this.entrySelectionId) {
        return;
      }

      const tripInfoResult = TripInfoResult.initWithTripInfoResponse(this.sanitizer, OJP_VERSION, response, language);
      if (tripInfoResult === null) {
        return;
      }

      const hasTrackProjection = tripInfoResult.trackSectionsGeoPositions.some(section => {
        return section.length >= 2;
      });
      if (hasTrackProjection) {
        renderer.drawTripInfoResult(tripInfoResult, stopEvent);
      }
    } catch (error) {
      console.error('Could not load the station board journey geometry:', error);
    }
  }

  private addMapListeners(map: mapgl.Map) {
    const requestedStyleImages = new Set<string>();
    map.on('styleimagemissing', async ev => {
      if (requestedStyleImages.has(ev.id)) {
        return;
      }
      requestedStyleImages.add(ev.id);

      const image_url = './assets/map-style-icons/' + ev.id + '.png';
      try {
        const image = await map.loadImage(image_url);
        if (!this.mapSubscriptions.closed && !map.hasImage(ev.id)) {
          map.addImage(ev.id, image.data);
        }
      } catch (error) {
        console.error(error);
      }
    });

    map.on('click', ev => {
      const nearbyFeatures = MapHelpers.queryNearbyFeaturesByLayerIDs(map, ev.lngLat, ['stops-circle', 'stops-label']);
      if (nearbyFeatures.length > 0) {
        const nearbyFeature = nearbyFeatures[0];
        this.stationBoardService.stationOnMapClicked.emit(nearbyFeature.feature);
      }
    });
  }
}
