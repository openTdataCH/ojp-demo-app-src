import { Component, OnInit, ViewChild } from '@angular/core';

import mapgl from 'maplibre-gl'

import { FLAG_USE_2nd_SHAPE_PROVIDER } from '../../config/constants';
import { MapService } from '../../shared/services/map.service';
import { TripInfoService } from '../trip-info.service';

import { StopEventServiceRenderer as JourneyServiceRenderer } from '../../station-board/map/stop-event-service-renderer/stop-event-service-renderer';
import { MapHelpers } from '../../map/helpers/map.helpers';
import { MapAvailableLevelsControl } from '../../map/controls/map-available-levels-control';
import { MapDebugControl } from '../../map/controls/map-debug-control';
import { MapLayersLegendControl } from '../../map/controls/map-layers-legend-control';
import { GeoPositionBBOX } from '../../shared/models/geo/geoposition-bbox';

@Component({
  selector: 'trip-info-map',
  templateUrl: './trip-info-map.component.html',
  styleUrls: ['./trip-info-map.component.scss']
})
export class TripInfoMapComponent implements OnInit {
  @ViewChild(MapAvailableLevelsControl, { static: true }) private mapAvailableLevelsControl!: MapAvailableLevelsControl;
  @ViewChild(MapDebugControl, { static: true }) private mapDebugControl!: MapDebugControl;
  @ViewChild(MapLayersLegendControl, { static: true }) private mapLayersLegendControl!: MapLayersLegendControl;

  public readonly showLinkProjectionControls = FLAG_USE_2nd_SHAPE_PROVIDER;
  public mapLoadingPromise: Promise<mapgl.Map> | null;
  private journeyServiceRenderer: JourneyServiceRenderer | null
  private externalJourneyServiceRenderer: JourneyServiceRenderer | null;

  constructor(
    private mapService: MapService,
    public tripInfoService: TripInfoService,
  ) {
    this.mapLoadingPromise = null;
    this.journeyServiceRenderer = null;
    this.externalJourneyServiceRenderer = null;
  }

  ngOnInit(): void {
    this.initMap()

    this.mapService.newMapCenterAndZoomRequested.subscribe(mapData => {
      this.mapLoadingPromise?.then(map => {
        this.mapService.zoomToLocation(map, mapData);
      });
    })

    this.tripInfoService.tripInfoResultUpdated.subscribe(tripInfoResult => {
      this.mapLoadingPromise?.then(map => {
        if (tripInfoResult === null) {
          this.journeyServiceRenderer?.resetStopEventLayers();
          this.externalJourneyServiceRenderer?.resetStopEventLayers();
        } else {
          this.journeyServiceRenderer?.drawTripInfoResult(tripInfoResult);
          this.zoomToJourneyService(map);
        }
      });
    })

    this.tripInfoService.externalTripInfoResultUpdated.subscribe(tripInfoResult => {
      this.mapLoadingPromise?.then(map => {
        if (tripInfoResult === null) {
          this.externalJourneyServiceRenderer?.resetStopEventLayers();
        } else {
          this.externalJourneyServiceRenderer?.drawTripInfoResult(tripInfoResult);
        }
      });
    });

    this.mapService.newMapBoundsRequested.subscribe(mapData => {
      this.mapLoadingPromise?.then(map => {
        this.mapService.zoomToBounds(map, mapData);
      });
    })

    this.tripInfoService.locationSelected.subscribe(locationData => {
      const geoPosition = locationData.geoPosition ?? null;
      if (geoPosition === null) {
        return;
      }

      this.mapLoadingPromise?.then(map => {
        this.mapService.zoomToLocation(map, {
          lnglat: geoPosition.asLngLat(),
          zoom: 16,
          animate: false,
        })
      });
    })
  }
  
  private initMap() {
    const map = this.mapService.createMap('map_canvas_trip_info');
    
    this.mapLoadingPromise = new Promise<mapgl.Map>(resolve => {
      map.once('style.load', () => {
        this.onMapStyleReady(map);
        resolve(map);
      });
    });
  }

  private zoomToJourneyService(map: mapgl.Map) {
    const geojsonFeatures = this.journeyServiceRenderer?.geojsonFeatures ?? [];
    if (geojsonFeatures.length < 2) {
      return;
    }

    const bbox = GeoPositionBBOX.initFromGeoJSONFeatures(geojsonFeatures);
    if (!bbox.isValid()) {
      console.error('Invalid BBOX for features');
      console.log(geojsonFeatures);
      return;
    }

    const bounds = new mapgl.LngLatBounds(bbox.asFeatureBBOX());
    this.mapService.zoomToBounds(map, {
      bounds,
      disableEase: true,
    });
  }

  private onMapStyleReady(map: mapgl.Map) {
    this.mapService.addControls(map, this.mapDebugControl, this.mapLayersLegendControl, this.mapAvailableLevelsControl);

    this.addMapListeners(map);

    this.mapService.addRasterLayers(map);

    this.journeyServiceRenderer = new JourneyServiceRenderer(map);
    this.externalJourneyServiceRenderer = new JourneyServiceRenderer(map, {
      sourceID: 'external-trip-info-data',
      routeColor: '#E87500',
    });
    this.updateLinkProjectionVisibility();
  }

  public onDefaultLinkProjectionChanged(visible: boolean): void {
    this.tripInfoService.defaultLinkProjectionVisible = visible;
    this.updateLinkProjectionVisibility();
  }

  public onExternalLinkProjectionChanged(visible: boolean): void {
    this.tripInfoService.externalLinkProjectionVisible = visible;
    this.updateLinkProjectionVisibility();
  }

  private updateLinkProjectionVisibility() {
    this.journeyServiceRenderer?.setVisible(this.tripInfoService.defaultLinkProjectionVisible);
    this.externalJourneyServiceRenderer?.setVisible(this.tripInfoService.externalLinkProjectionVisible);
  }

  private addMapListeners(map: mapgl.Map) {
    map.on('styleimagemissing', async ev => {
      const image_url = './assets/map-style-icons/' + ev.id + '.png';
      try {
        const image = await map.loadImage(image_url);
        if (!map.hasImage(ev.id)) {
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
        
        console.log(nearbyFeature);
      }
    });
  }
}
