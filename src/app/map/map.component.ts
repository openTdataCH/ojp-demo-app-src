import { Component, OnInit, AfterViewInit, ViewChild } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';

import mapgl from 'maplibre-gl'

import { IMapBoundsData, MapService } from '../shared/services/map.service';
import { UserTripService } from '../shared/services/user-trip.service';

import { TripRenderController } from './controllers/trip-render-controller';
import { MapAvailableLevelsControl } from './controls/map-available-levels-control';
import { MapDebugControl } from './controls/map-debug-control';
import { MapLayersLegendControl } from './controls/map-layers-legend-control';
import { LanguageService } from '../shared/services/language.service';
import { PlaceLocation } from '../shared/models/place/location';
import { AnyPlace } from '../shared/models/place/place-builder';
import { JourneyPointType } from '../shared/types/_all';

@Component({
  selector: 'app-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss']
})
export class MapComponent implements OnInit, AfterViewInit {
  @ViewChild(MapAvailableLevelsControl, { static: true }) private mapAvailableLevelsControl!: MapAvailableLevelsControl;
  @ViewChild(MapDebugControl, { static: true }) private mapDebugControl!: MapDebugControl;
  @ViewChild(MapLayersLegendControl, { static: true }) private mapLayersLegendControl!: MapLayersLegendControl;

  public mapLoadingPromise: Promise<mapgl.Map> | null;

  private fromMarker: mapgl.Marker;
  private toMarker: mapgl.Marker;
  private viaMarkers: mapgl.Marker[];

  private popupContextMenu: mapgl.Popup;

  private tripRenderController: TripRenderController | null;

  private destroyed$ = new Subject<void>();

  constructor(
    private userTripService: UserTripService,
    private languageService: LanguageService,
    private mapService: MapService,
  ) {
    // Dummy initialize the markers, re-init them in the loop below
    this.fromMarker = new mapgl.Marker();
    this.toMarker = new mapgl.Marker();

    const endpointTypes: JourneyPointType[] = ['From', 'To'];
    endpointTypes.forEach(endpointType => {
      var markerDIV = document.createElement('div');
      markerDIV.className = 'marker-journey-endpoint marker-journey-endpoint-' + endpointType;

      const marker = new mapgl.Marker({
        element: markerDIV,
        draggable: true,
        anchor: 'bottom'
      });

      marker.on('dragend', async ev => {
        await this.handleMarkerDrag(marker, endpointType);
      })

      if (endpointType === 'From') {
        this.fromMarker = marker;
      }
      if (endpointType === 'To') {
        this.toMarker = marker;
      }
    })

    this.viaMarkers = [];

    this.mapLoadingPromise = null;

    this.popupContextMenu = new mapgl.Popup({
      focusAfterOpen: false,
    });

    this.tripRenderController = null;
  }

  ngOnInit() {
    this.userTripService.locationsUpdated.subscribe(nothing => {
      this.updateMarkers();
    });

    this.userTripService.mapActiveTripSelected.subscribe(tripData => {
      this.mapLoadingPromise?.then(map => {
        this.tripRenderController?.renderTrip(tripData?.legsData ?? []);
      });
    });

    this.mapService.newMapBoundsRequested.subscribe(mapData => {
      this.mapLoadingPromise?.then(map => {
        const queryParams = new URLSearchParams(document.location.search);
        if (queryParams.get('use_mocks') === 'yes') {
          mapData.disableEase = true;
        }

        this.mapService.zoomToBounds(map, mapData);
      });
    });

    this.mapService.newMapCenterAndZoomRequested.subscribe(mapData => {
      this.mapLoadingPromise?.then(map => {
        this.mapService.zoomToLocation(map, mapData);
      });
    });

    this.initMap();
  }

  ngAfterViewInit(): void {
    this.mapLoadingPromise?.then(map => {
      map.resize();

      this.userTripService.initialLocationsChanges$.pipe(takeUntil(this.destroyed$)).subscribe(change => {
        if (change === null) {
          return;
        }

        this.updateMarkers();
        this.updateMapBounds();
      });
    });
  }

  ngOnDestroy(): void {
    this.destroyed$.next();
    this.destroyed$.complete();
  }

  private initMap() {
    const map = this.mapService.createMap('map_canvas');

    this.mapLoadingPromise = new Promise<mapgl.Map>((resolve, reject) => {
      map.on('load', ev => {
        resolve(map);
        this.onMapLoad(map);
      });
    });
  }

  private updateMarkers() {
    const endpointTypes: JourneyPointType[] = ['From', 'To'];
    endpointTypes.forEach(endpointType => {
      const isFrom = endpointType === 'From';
      const tripLocationPoint = isFrom ? this.userTripService.fromTripPlace : this.userTripService.toTripPlace;
      if (tripLocationPoint === null) {
        return;
      }

      const marker = isFrom ? this.fromMarker : this.toMarker;
      const place = tripLocationPoint.place;
      this.updateMarkerLocation(marker, place);
    });

    if (this.userTripService.isViaEnabled) {
      this.userTripService.viaTripLocations.forEach((viaTripLocation, markerIDx) => {
        let marker = this.viaMarkers[markerIDx] ?? null;
        const place = viaTripLocation.place;

        if (marker === null) {
          marker = this.createViaMarker(place, markerIDx);
          this.viaMarkers.push(marker);
        }

        this.updateMarkerLocation(marker, place);
      });
    } else {
      this.viaMarkers.forEach(marker => {
        marker.remove();
      });

      this.viaMarkers = [];
    }
  }

  private async handleMarkerDrag(marker: mapgl.Marker, endpointType: JourneyPointType) {
    const lngLat = marker.getLngLat();

    let place: AnyPlace = new PlaceLocation(lngLat.lng, lngLat.lat);

    this.mapLoadingPromise?.then(async map => {
      const sdk = this.userTripService.createOJP_SDK_Instance(this.languageService.language);
      const nearbyPlaces = await this.mapService.findNearbyPlaces(map, lngLat, sdk);
      if (nearbyPlaces.length > 0) {
        place = nearbyPlaces[0];
      }

      this.userTripService.updateTripEndpoint(place, endpointType, 'MapDragend');  
    });
  }

  private onMapLoad(map: mapgl.Map) {
    this.mapService.addControls(map, this.mapDebugControl, this.mapLayersLegendControl, this.mapAvailableLevelsControl);

    map.on('contextmenu', (ev: mapgl.MapMouseEvent) => {
      this.showPickupPopup(map, ev.lngLat);
    });

    map.on('styleimagemissing', async ev => {
      const image_url = './assets/map-style-icons/' + ev.id + '.png';
      try {
        const image = await map.loadImage(image_url);
        if (!map.hasImage(ev.id)) {
          map.addImage(ev.id, image.data);
        }
      } catch (error) {
        console.error('styleimagemissing: cant find image for ' + ev.id);
        console.error(error);
      }
    });

    this.mapService.addRasterLayers(map);

    this.tripRenderController = new TripRenderController(map);
  }

  private showPickupPopup(map: mapgl.Map, lngLat: mapgl.LngLat) {
    let popupHTML = (document.getElementById('map-endpoint-coords-picker-popup') as HTMLElement).innerHTML;
    const pointLatLngS = `${lngLat.lat.toFixed(6)},${lngLat.lng.toFixed(6)}`;
    popupHTML = popupHTML.replace('[PICKER_COORDS]', pointLatLngS);

    const popupContainer = document.createElement('div');
    popupContainer.innerHTML = popupHTML;

    const departuresLink = popupContainer.querySelector<HTMLAnchorElement>('[data-departures-link]');
    if (departuresLink !== null) {
      const coordinates = lngLat.wrap();
      const place = new PlaceLocation(coordinates.lng, coordinates.lat);
      departuresLink.href = this.userTripService.computeStationBoardDeparturesURL(place);
    }

    popupContainer.addEventListener('click', ev => {
      const btnEl = ev.target as HTMLButtonElement;
      const endpointType = btnEl.getAttribute('data-endpoint-type') as JourneyPointType;
      if (endpointType === null) {
        return;
      }

      const place = new PlaceLocation(lngLat.lng, lngLat.lat);
      this.userTripService.updateTripEndpoint(place, endpointType, 'MapPopupClick');

      this.popupContextMenu.remove();
    });

    this.popupContextMenu.setLngLat(lngLat)
      .setDOMContent(popupContainer)
      .addTo(map);
  }

  private updateMarkerLocation(marker: mapgl.Marker, place: AnyPlace | null) {
    if (place === null) {
      marker.remove();
      return;
    }

    const isNotOnMap = marker.getLngLat() === undefined;
    if (isNotOnMap) {
      this.mapLoadingPromise?.then(map => {
        marker.addTo(map);
      });
    }

    marker.setLngLat(place.geoPosition.asLngLat());
  }

  private createViaMarker(place: AnyPlace, markerIDx: number): mapgl.Marker {
    const markerDIV = document.createElement('div');
    markerDIV.className = 'marker-journey-endpoint marker-journey-endpoint-Via';

    let isDraggable = false;
    if (place.type === 'location') {
      isDraggable = true;
    }

    const marker = new mapgl.Marker({
      element: markerDIV,
      anchor: 'bottom',
      draggable: isDraggable,
    });

    marker.on('dragend', async ev => {
      await this.handleMarkerDrag(marker, 'Via');
    });

    return marker;
  }

  private updateMapBounds() {
    const bbox = this.userTripService.computeBBOX();

    if (!bbox.isValid()) {
      console.log('Invalid bbox - cant zoom');
      return;
    }

    const queryParams = new URLSearchParams(document.location.search);
    const shouldZoomToBounds = queryParams.has('from') || queryParams.has('to');
    if (shouldZoomToBounds) {
      const bounds = new mapgl.LngLatBounds(bbox.asFeatureBBOX());
      const mapData: IMapBoundsData = {
        bounds: bounds,
        disableEase: true,
      };
      
      this.mapService.newMapBoundsRequested.emit(mapData);
    }
  }
}
