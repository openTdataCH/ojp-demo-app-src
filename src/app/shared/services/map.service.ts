import { EmbeddedViewRef, Injectable, EventEmitter } from '@angular/core'

import mapgl from 'maplibre-gl';
import type { AnySDK } from 'ojp-sdk';

import { MapHelpers } from '../../map/helpers/map.helpers'
import type { MapDebugControl } from '../../map/controls/map-debug-control';
import type { MapLayersLegendControl } from '../../map/controls/map-layers-legend-control';
import { TripGeoController } from '../controllers/trip-geo-controller';
import { MAP_HIDDEN_BASE_LAYER_IDS, MAP_RASTER_LAYERS, OJP_VERSION } from '../../config/constants';
import { OJPHelpers } from '../../helpers/ojp-helpers';
import { PlaceLocation } from '../models/place/location';
import { AnyPlace, PlaceBuilder, sortPlaces } from '../models/place/place-builder';
import { Trip } from '../models/trip/trip';
import { APP_CONFIG } from '../../config/app-config';

export interface IMapBoundsData {
  bounds: mapgl.LngLatBounds
  onlyIfOutside?: boolean | null
  padding?: mapgl.PaddingOptions | null
  disableEase?: boolean | null
}

export interface IMapLocationZoomData {
  lnglat: mapgl.LngLatLike
  zoom: number
}

@Injectable( {providedIn: 'root'} )
export class MapService {
  public newMapBoundsRequested = new EventEmitter<IMapBoundsData>();
  public newMapCenterAndZoomRequested = new EventEmitter<IMapLocationZoomData>();

  public initialMapCenter: mapgl.LngLat | null
  public initialMapZoom: number | null

  constructor() {
    this.initialMapCenter = null;
    this.initialMapZoom = null;
  }

  public createMap(elementID: string): mapgl.Map {
    const mapBounds = new mapgl.LngLatBounds([[5.9559,45.818], [10.4921,47.8084]]);

    const geopsAPIKey = APP_CONFIG['stages']['SHAPE_PROVIDER'].authToken ?? '';
    const mapStyleURL = `https://maps.geops.io/styles/basemap_bright/style.json?key=${encodeURIComponent(geopsAPIKey)}`;

    const map = new mapgl.Map({
      container: elementID,
      style: mapStyleURL,
      bounds: mapBounds,
      attributionControl: {
        compact: true,
        customAttribution: [
          '<a href="https://geops.io" target="_blank">© Maps by geOps</a>',
        ]
      },
    });

    map.once('style.load', () => {
      this.hideBaseLayers(map);
      this.addBlankBackgroundLayer(map);
    });

    if (this.initialMapCenter) {
      map.setCenter(this.initialMapCenter);
      if (this.initialMapZoom) {
        map.setZoom(this.initialMapZoom);
      }
    } else {
      map.fitBounds(mapBounds, {
        padding: 50,
        duration: 0,
      });
    }

    return map;
  }

  private addBlankBackgroundLayer(map: mapgl.Map) {
    map.addLayer({
      id: 'blank-white-background',
      type: 'background',
      paint: {
        'background-color': '#FFFFFF',
        'background-opacity': 0.75,
      },
      layout: {
        visibility: 'none',
      },
    });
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

  public tryToCenterAndZoomToPlace(place: AnyPlace, zoomValue: number = 16.0) {
    this.newMapCenterAndZoomRequested.emit({
      lnglat: place.geoPosition.asLngLat(),
      zoom: zoomValue,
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
    const newBounds = mapData.bounds;

    const minDistanceM = 20
    const hasSmallBBOX = newBounds.getSouthWest().distanceTo(newBounds.getNorthEast()) < minDistanceM
    if (hasSmallBBOX) {
      map.jumpTo({
        center: newBounds.getCenter(),
        zoom: 16
      });

      return;
    }

    const padding = mapData.padding ?? {
      left: 50,
      top: 170,
      right: 50,
      bottom: 100,
    };
    
    const onlyIfOutside = mapData.onlyIfOutside ?? false;
    const mapBounds = map.getBounds();
    if (onlyIfOutside && mapBounds) {

      const isInside = MapHelpers.areBoundsInsideOtherBounds(newBounds, mapBounds);
      if (isInside) {
        return;
      }
    }

    const easingOptions: mapgl.FitBoundsOptions = {
      padding: padding,
    };

    if (mapData.disableEase) {
      easingOptions.duration = 0;
    }

    map.fitBounds(newBounds, easingOptions);
  }

  public zoomToLocation(map: mapgl.Map, mapData: IMapLocationZoomData) {
    map.flyTo({
      center: mapData.lnglat,
      zoom: mapData.zoom
    });
  }

  public addControls(
    map: mapgl.Map,
    debugControl: MapDebugControl,
    layersLegendControl: MapLayersLegendControl,
  ) {
    if (debugControl.isDestroyed || layersLegendControl.isDestroyed) {
      return;
    }

    const navigationControl = new mapgl.NavigationControl({
      showCompass: false,
      visualizePitch: false
    });
    map.addControl(navigationControl, 'bottom-right');

    const scaleControl = new mapgl.ScaleControl({
        maxWidth: 200,
        unit: 'metric'
    });
    map.addControl(scaleControl);

    const debugView = debugControl.createView((mapType, visible) => {
      this.setBasemap(map, mapType, visible);
    });
    this.addTemplateControl(map, debugView, 'top-left', container => {
      return debugControl.connect(container, map);
    });

    this.addTemplateControl(map, layersLegendControl.createView(), 'top-right', container => {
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
      map.addLayer(layer, rasterLayerDef.beforeLayerId);
    });
  }

  private setBasemap(map: mapgl.Map, mapType: string, visible: boolean): void {
    let blankBackgroundVisibility: 'visible' | 'none' = 'none';
    if (!visible) {
      blankBackgroundVisibility = 'visible';
    }
    map.setLayoutProperty('blank-white-background', 'visibility', blankBackgroundVisibility);

    MAP_RASTER_LAYERS.forEach(rasterLayerDef => {
      if (map.getLayer(rasterLayerDef.id) === undefined) {
        console.error(
          `Unable to change raster layer "${rasterLayerDef.id}": ` +
          'the layer does not exist in the current map style.',
        );
        return;
      }

      let rasterVisibility: 'visible' | 'none' = 'none';
      if (visible) {
        if (rasterLayerDef.id === mapType) {
          rasterVisibility = 'visible';
        }
      }
      map.setLayoutProperty(rasterLayerDef.id, 'visibility', rasterVisibility);
    });
  }
}
