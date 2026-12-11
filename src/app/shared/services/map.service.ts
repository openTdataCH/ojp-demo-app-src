import { EmbeddedViewRef, Injectable, EventEmitter } from '@angular/core'

import mapgl from 'maplibre-gl';
import type { AnySDK } from 'ojp-sdk';

import { MapHelpers } from '../../map/helpers/map.helpers'
import type { MapAvailableLevelsControl } from '../../map/controls/map-available-levels-control';
import type { MapDebugControl } from '../../map/controls/map-debug-control';
import type { MapLayersLegendControl } from '../../map/controls/map-layers-legend-control';
import { TripGeoController } from '../controllers/trip-geo-controller';
import { MAP_HIDDEN_BASE_LAYER_IDS, MAP_RASTER_LAYERS, OJP_VERSION } from '../../config/constants';
import { OJPHelpers } from '../../helpers/ojp-helpers';
import { PlaceLocation } from '../models/place/location';
import { AnyPlace, PlaceBuilder, sortPlaces } from '../models/place/place-builder';
import { Trip } from '../models/trip/trip';
import { APP_CONFIG } from '../../config/app-config';

const MAP_DIM_OVERLAY_ID = 'blank-white-background';
const BASEMAP_OPACITY_SESSION_KEY = 'ojp.basemapOpacity';
const BASEMAP_CHANGED_EVENT = 'basemapchange';
const AVAILABLE_LEVELS_URL = 'https://walking.geops.io/availableLevels';
const AVAILABLE_LEVELS_ZOOM_THRESHOLD = 15;

export type AvailableLevel = number | '2D';

interface AvailableLevelsResponse {
  properties: {
    availableLevels: AvailableLevel[];
  };
}

export interface IMapBoundsData {
  bounds: mapgl.LngLatBounds
  onlyIfOutside?: boolean | null
  padding?: mapgl.PaddingOptions | null
  disableEase?: boolean | null
}

export interface IMapLocationZoomData {
  lnglat: mapgl.LngLatLike
  zoom: number
  animate?: boolean
}

@Injectable( {providedIn: 'root'} )
export class MapService {
  public newMapBoundsRequested = new EventEmitter<IMapBoundsData>();
  public newMapCenterAndZoomRequested = new EventEmitter<IMapLocationZoomData>();
  public availableLevelsChanged = new EventEmitter<{ map: mapgl.Map; levels: AvailableLevel[] }>();

  public initialMapCenter: mapgl.LngLat | null
  public initialMapZoom: number | null

  private basemapOpacity: number;

  constructor() {
    this.initialMapCenter = null;
    this.initialMapZoom = null;
    this.basemapOpacity = this.readBasemapOpacity();
  }

  public createMap(elementID: string): mapgl.Map {
    const mapBounds = new mapgl.LngLatBounds([[5.9559,45.818], [10.4921,47.8084]]);

    const geopsAPIKey = APP_CONFIG['stages']['SHAPE_PROVIDER'].authToken ?? '';
    const mapStyleURL = `https://maps.geops.io/styles/basemap_bright/style.json?key=${encodeURIComponent(geopsAPIKey)}`;

    const map = new mapgl.Map({
      container: elementID,
      style: mapStyleURL,
      bounds: mapBounds,
      maxPitch: 0,
      dragRotate: false,
      touchPitch: false,
      attributionControl: {
        compact: true,
        customAttribution: [
          '<a href="https://geops.io" target="_blank">© Maps by geOps</a>',
        ]
      },
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();

    map.once('style.load', () => {
      if (map.getBearing() !== 0) {
        map.setBearing(0);
      }
      this.hideBaseLayers(map);
      this.addBlankBackgroundLayer(map);
    });

    if (this.initialMapCenter) {
      map.setCenter(this.initialMapCenter);
      if (this.initialMapZoom) {
        map.setZoom(this.initialMapZoom);
      }
    } else {
      this.zoomToBounds(map, {
        bounds: mapBounds,
        padding: { top: 50, right: 50, bottom: 50, left: 50 },
        disableEase: true,
      });
    }

    this.addAvailableLevelsHandler(map);
    return map;
  }

  private addAvailableLevelsHandler(map: mapgl.Map): void {
    let supportsFloorLevels = true;
    let loadedBbox: string | null = null;
    let pendingRequest: { bbox: string; controller: AbortController } | null = null;

    const cancelPendingRequest = () => {
      if (pendingRequest !== null) {
        pendingRequest.controller.abort();
        pendingRequest = null;
      }
    };

    const clearAvailableLevels = () => {
      cancelPendingRequest();
      if (loadedBbox !== null) {
        loadedBbox = null;
        this.availableLevelsChanged.emit({ map, levels: [] });
      }
    };

    map.on(BASEMAP_CHANGED_EVENT, (event: { supportsFloorLevels: boolean }) => {
      supportsFloorLevels = event.supportsFloorLevels;
      if (!supportsFloorLevels) {
        clearAvailableLevels();
      }
    });
    map.on('movestart', cancelPendingRequest);
    map.once('remove', cancelPendingRequest);
    map.on('idle', async () => {
      if (!supportsFloorLevels) {
        return;
      }
      if (map.getZoom() <= AVAILABLE_LEVELS_ZOOM_THRESHOLD) {
        clearAvailableLevels();
        return;
      }

      const bounds = map.getBounds();
      const southWest = `${bounds.getSouth().toFixed(5)},${bounds.getWest().toFixed(5)}`;
      const northEast = `${bounds.getNorth().toFixed(5)},${bounds.getEast().toFixed(5)}`;
      const bbox = `${southWest}|${northEast}`;
      if (bbox === pendingRequest?.bbox) {
        return;
      }

      cancelPendingRequest();
      if (bbox === loadedBbox) {
        return;
      }

      const controller = new AbortController();
      pendingRequest = { bbox, controller };

      try {
        const response = await fetch(`${AVAILABLE_LEVELS_URL}?bbox=${bbox}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data: AvailableLevelsResponse = await response.json();
        if (controller.signal.aborted) {
          return;
        }

        const levels = data.properties?.availableLevels;
        if (!Array.isArray(levels)) {
          throw new Error('Missing availableLevels in the response');
        }
        loadedBbox = bbox;
        this.availableLevelsChanged.emit({ map, levels });
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.warn('Could not load available map levels.', error);
      } finally {
        if (pendingRequest?.controller === controller) {
          pendingRequest = null;
        }
      }
    });
  }

  private addBlankBackgroundLayer(map: mapgl.Map) {
    map.addLayer({
      id: MAP_DIM_OVERLAY_ID,
      type: 'background',
      paint: {
        'background-color': '#FFFFFF',
        'background-opacity': 1 - this.basemapOpacity,
      },
    });
    map.setPaintProperty(MAP_DIM_OVERLAY_ID, 'background-opacity-transition', { duration: 0 });
  }

  private readBasemapOpacity(): number {
    try {
      const storedOpacity = window.sessionStorage.getItem(BASEMAP_OPACITY_SESSION_KEY);
      if (storedOpacity !== null) {
        const opacity = Number(storedOpacity);
        if (opacity >= 0 && opacity <= 1) {
          return opacity;
        }
      }
    } catch {
      // Session storage can be unavailable in embedded pages.
    }

    return 1;
  }

  private hideBaseLayers(map: mapgl.Map) {
    MAP_HIDDEN_BASE_LAYER_IDS.forEach(layerID => {
      if (map.getLayer(layerID) === undefined) {
        console.error(`Unable to hide base layer "${layerID}": layer does not exist in the current map style.`);
        return;
      }

      map.setLayoutProperty(layerID, 'visibility', 'none');
    });
  }

  public tryToCenterAndZoomToPlace(place: AnyPlace, zoomValue: number = 16.0, options?: { animate: boolean }) {
    this.newMapCenterAndZoomRequested.emit({
      lnglat: place.geoPosition.asLngLat(),
      zoom: zoomValue,
      animate: options?.animate,
    });
  }

  public async findNearbyPlaces(map: mapgl.Map, lngLat: mapgl.LngLat, sdk: AnySDK): Promise<AnyPlace[]> {
    const bbox = MapHelpers.bboxFromLngLatWidthPx(map, lngLat, 20, 20);
    MapHelpers.highlightBBOXOnMap(bbox, map);

    const request = sdk.requests.LocationInformationRequest.initWithBBOX(bbox, ['stop'], 300);
    const response = await request.fetchResponse(sdk);
    if (!response.ok) {
      return [];
    }

    const placeResults = OJPHelpers.parseAnyPlaceResult(OJP_VERSION, response);
    const places: AnyPlace[] = [];
    for (const placeResult of placeResults) {
      const place = PlaceBuilder.initWithPlaceResultSchema(OJP_VERSION, placeResult);
      if (place !== null) {
        places.push(place);
      }
    }

    const centerPlace = new PlaceLocation(lngLat.lng, lngLat.lat);
    const sortedPlaces = sortPlaces(places, centerPlace);
    return sortedPlaces;
  }

  public zoomToTrip(trip: Trip) {
    const tripController = new TripGeoController(trip);

    const bbox = tripController.computeBBOX();
    if (bbox.isValid() === false) {
      return;
    }

    const bounds = new mapgl.LngLatBounds(bbox.asFeatureBBOX())
    const mapData = {
      bounds: bounds
    }
    
    this.newMapBoundsRequested.emit(mapData);
  }

  public zoomToBounds(map: mapgl.Map, mapData: IMapBoundsData) {
    const bounds = mapData.bounds;
    const margins = mapData.padding ?? {
      top: 50,
      right: 24,
      bottom: 24,
      left: 24,
    };
    const padding = this.getFitBoundsPadding(map, margins);

    if (mapData.onlyIfOutside) {
      if (this.areBoundsInsideFitArea(map, bounds, padding)) {
        return;
      }
    }

    const options: mapgl.FitBoundsOptions = { padding };
    const minDistanceM = 20;
    const hasSmallBBOX = bounds.getSouthWest().distanceTo(bounds.getNorthEast()) < minDistanceM;
    if (hasSmallBBOX) {
      options.maxZoom = 16;
      options.bearing = map.getBearing();
      options.duration = 0;
    } else if (mapData.disableEase) {
      options.duration = 0;
    }

    options.animate = false;

    map.fitBounds(bounds, options);
  }

  private getFitBoundsPadding(map: mapgl.Map, margins: mapgl.PaddingOptions): mapgl.PaddingOptions {
    const canvas = map.getCanvas().getBoundingClientRect();
    const container = map.getContainer();
    const padding = Object.assign({}, margins);

    const topLeft = this.getControlBounds(container, 'top-left');
    if (topLeft !== null) {
      padding.top += Math.max(0, Math.ceil(topLeft.bottom - canvas.top));
    }

    const bottomPositions: mapgl.ControlPosition[] = ['bottom-left', 'bottom-right'];
    for (const position of bottomPositions) {
      const controls = this.getControlBounds(container, position);
      if (controls !== null) {
        const bottomInset = Math.ceil(canvas.bottom - controls.top) + margins.bottom;
        padding.bottom = Math.max(padding.bottom, bottomInset);
      }
    }

    const topRight = this.getControlBounds(container, 'top-right');
    if (topRight !== null) {
      const topInset = Math.ceil(topRight.bottom - canvas.top) + margins.top;
      if (topInset > padding.top) {
        const rightInset = Math.ceil(canvas.right - topRight.left) + margins.right;
        if (padding.left + rightInset < canvas.width) {
          padding.right = Math.max(padding.right, rightInset);
        } else {
          padding.top = topInset;
        }
      }
    }

    if (padding.left + padding.right < canvas.width && padding.top + padding.bottom < canvas.height) {
      return padding;
    }

    // A small canvas may have no usable rectangle between the controls.
    const horizontalMargin = Math.floor(canvas.width / 4);
    const verticalMargin = Math.floor(canvas.height / 4);
    const fallbackPadding = {
      top: Math.min(margins.top, verticalMargin),
      right: Math.min(margins.right, horizontalMargin),
      bottom: Math.min(margins.bottom, verticalMargin),
      left: Math.min(margins.left, horizontalMargin),
    };
    return fallbackPadding;
  }

  private getControlBounds(container: HTMLElement, position: mapgl.ControlPosition): DOMRect | null {
    const controls = container.querySelector('.maplibregl-ctrl-' + position);
    if (controls === null) {
      return null;
    }

    const bounds = controls.getBoundingClientRect();
    if (bounds.width === 0 || bounds.height === 0) {
      return null;
    }

    return bounds;
  }

  private areBoundsInsideFitArea(map: mapgl.Map, bounds: mapgl.LngLatBounds, padding: mapgl.PaddingOptions): boolean {
    const canvas = map.getCanvas();
    const right = canvas.clientWidth - padding.right;
    const bottom = canvas.clientHeight - padding.bottom;
    const corners = [bounds.getNorthWest(), bounds.getNorthEast(), bounds.getSouthEast(), bounds.getSouthWest()];
    for (const corner of corners) {
      const point = map.project(corner);
      if (point.x < padding.left || point.x > right || point.y < padding.top || point.y > bottom) {
        return false;
      }
    }

    return true;
  }

  public zoomToLocation(map: mapgl.Map, mapData: IMapLocationZoomData) {
    map.flyTo({
      center: mapData.lnglat,
      zoom: mapData.zoom,
      animate: mapData.animate,
    });
  }

  public addControls(
    map: mapgl.Map,
    debugControl: MapDebugControl,
    layersLegendControl: MapLayersLegendControl,
    availableLevelsControl: MapAvailableLevelsControl,
  ) {
    if (debugControl.isDestroyed || layersLegendControl.isDestroyed) {
      return;
    }

    const navigationControl = new mapgl.NavigationControl({
      showCompass: false,
      visualizePitch: false
    });
    map.addControl(navigationControl, 'bottom-right');
    if (!availableLevelsControl.isDestroyed) {
      this.addTemplateControl(map, availableLevelsControl.createView(map), 'bottom-right');
    }

    const scaleControl = new mapgl.ScaleControl({
        maxWidth: 200,
        unit: 'metric'
    });
    map.addControl(scaleControl);

    const debugView = debugControl.createView({
      initialBasemapOpacity: this.basemapOpacity.toString(),
      setBasemap: mapType => {
        this.setBasemap(map, mapType);
      },
      setBasemapOpacity: opacity => {
        this.basemapOpacity = opacity;
        map.setPaintProperty(MAP_DIM_OVERLAY_ID, 'background-opacity', 1 - opacity);

        try {
          window.sessionStorage.setItem(BASEMAP_OPACITY_SESSION_KEY, opacity.toString());
        } catch {
          // The map still uses the in-memory setting when storage is unavailable.
        }
      },
    });
    this.addTemplateControl(map, debugView, 'top-left', container => {
      return debugControl.connect(container, map);
    });

    const legendView = layersLegendControl.createView(map.getContainer().clientWidth);
    this.addTemplateControl(map, legendView, 'top-right', container => {
      return layersLegendControl.connect(container, map);
    });
  }

  public addTemplateControl<Context>(
    map: mapgl.Map,
    view: EmbeddedViewRef<Context>,
    position: mapgl.ControlPosition,
    connect?: (container: HTMLElement) => () => void,
  ): void {
    view.detectChanges();
    const container = view.rootNodes[0] as HTMLElement;
    const disconnect = connect?.(container);
    let removingControl = false;
    const control: mapgl.IControl = {
      onAdd: () => container,
      onRemove: () => {
        removingControl = true;
        if (!view.destroyed) {
          view.destroy();
        }
      },
    };
    view.onDestroy(() => {
      disconnect?.();
      container.remove();
      // Angular can destroy the view before MapLibre removes the control.
      if (!removingControl && map.hasControl(control)) {
        map.removeControl(control);
      }
    });
    map.addControl(control, position);
  }

  public addRasterLayers(map: mapgl.Map) {
    MAP_RASTER_LAYERS.forEach(rasterLayerDef => {
      if (rasterLayerDef.beforeLayerId && map.getLayer(rasterLayerDef.beforeLayerId) === undefined) {
        console.error(
          `Unable to add raster layer "${rasterLayerDef.id}": insertion layer ` +
          `"${rasterLayerDef.beforeLayerId}" does not exist in the current map style.`,
        );
        return;
      }

      const mapSource: mapgl.RasterSourceSpecification = {
        type: 'raster',
        tiles: rasterLayerDef.tileURLs,
        tileSize: 256,
        minzoom: rasterLayerDef.minZoom,
        maxzoom: rasterLayerDef.maxZoom,
      };
      map.addSource(rasterLayerDef.id, mapSource);

      const layer: mapgl.RasterLayerSpecification = {
        id: rasterLayerDef.id,
        source: rasterLayerDef.id,
        type: 'raster',
        paint: {
          'raster-opacity': rasterLayerDef.rasterOpacity,
        },
        layout: {
          visibility: 'none',
        },
      };
      const beforeLayerId = rasterLayerDef.beforeLayerId ?? MAP_DIM_OVERLAY_ID;
      map.addLayer(layer, beforeLayerId);
    });
  }

  private setBasemap(map: mapgl.Map, mapType: string): void {
    let supportsFloorLevels = true;
    MAP_RASTER_LAYERS.forEach(rasterLayerDef => {
      if (map.getLayer(rasterLayerDef.id) === undefined) {
        console.error(
          `Unable to change raster layer "${rasterLayerDef.id}": ` +
          'the layer does not exist in the current map style.',
        );
        return;
      }

      let rasterVisibility: 'visible' | 'none' = 'none';
      if (rasterLayerDef.id === mapType) {
        rasterVisibility = 'visible';
        supportsFloorLevels = false;
      }
      map.setLayoutProperty(rasterLayerDef.id, 'visibility', rasterVisibility);
    });
    map.fire(BASEMAP_CHANGED_EVENT, { supportsFloorLevels });
  }
}
