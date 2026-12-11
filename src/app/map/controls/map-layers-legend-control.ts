import { Component, EmbeddedViewRef, Input, OnDestroy, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { SbbDialog } from "@sbb-esta/angular/dialog";

import mapgl from "maplibre-gl";

import { UserTripService } from "../../shared/services/user-trip.service";
import { LanguageService } from "../../shared/services/language.service";

import { DebugXmlPopoverComponent } from "../../search-form/debug-xml-popover/debug-xml-popover.component";
import { AppMapLayer } from "../app-map-layer/app-map-layer";
import { AppMapLayerFactory } from "../app-map-layer/app-map-layer/app-map-layer-factory";

import { AppMapLayerOptions, DEBUG_LEVEL, MAP_APP_MAP_LAYERS, MAP_LEGEND_LAYERS } from "../../config/constants";
import { getDialogConfig } from "../../config/dialog-config";
import { isSmallScreen } from '../../helpers/screen-helpers';
import { RestrictionPoiOSMTag } from "../../shared/models/place/poi";

interface MapLayersLegendControlContext {
  expandedByDefault: boolean;
}

interface LayerData {
  inputEls: HTMLInputElement[] | null
  xmlInfoEl: HTMLSpanElement | null
  layer: AppMapLayer
}

@Component({
  selector: 'map-layers-legend-control',
  templateUrl: './map-layers-legend-control.html',
})
export class MapLayersLegendControl implements OnDestroy {
  @Input() showCurrentTripControls = false;
  @Input() currentServiceControls: TemplateRef<unknown> | null = null;
  @ViewChild('mapLayersLegendControl', { static: true }) private template!: TemplateRef<MapLayersLegendControlContext>;

  public readonly mapLayerDefinitions = MAP_APP_MAP_LAYERS;
  public readonly ojpLayers = MAP_LEGEND_LAYERS.ojp.filter(layer => {
    if (DEBUG_LEVEL === 'DEBUG') {
      return true;
    }

    return !layer.debugOnly;
  });
  public readonly sharedMobilityLayers = MAP_LEGEND_LAYERS.sharedMobility;
  public readonly otherPois = MAP_LEGEND_LAYERS.otherPois;
  public isDestroyed = false;
  private layersData: LayerData[] = [];

  // TODO - move me in MapLayersController
  private prevMapBoundsHash: string = '';

  constructor(
    private viewContainer: ViewContainerRef,
    private debugXmlPopover: SbbDialog,
    private userTripService: UserTripService,
    private languageService: LanguageService,
  ) {}

  ngOnDestroy(): void {
    this.isDestroyed = true;
  }

  public createView(mapWidth: number): EmbeddedViewRef<MapLayersLegendControlContext> {
    const expandedByDefault = !isSmallScreen(mapWidth);
    const view = this.viewContainer.createEmbeddedView(this.template, { expandedByDefault });
    return view;
  }

  public connect(container: HTMLElement, map: mapgl.Map): () => void {
    this.addLayers(container, map);
    this.addPOICompositeLayers(container, map);
    this.addCurrentTripLayers(container, map);

    const onZoom = () => {
      this.onZoomChanged(map);
    };
    const onIdle = () => {
      this.handleMapIdleEvents(map);
    };
    const onClick = (event: mapgl.MapMouseEvent) => {
      this.handleMapClickEvents(event);
    };
    map.on('zoom', onZoom);
    map.on('idle', onIdle);
    map.on('click', onClick);
    this.onZoomChanged(map);

    return () => {
      map.off('zoom', onZoom);
      map.off('idle', onIdle);
      map.off('click', onClick);
    };
  }

  private addCurrentTripLayers(container: HTMLElement, map: mapgl.Map) {
    const legLabelsInput = container.querySelector('.map-style-layer-checkbox') as HTMLInputElement | null;
    if (legLabelsInput === null) {
      return;
    }

    legLabelsInput.addEventListener('change', () => {
      const layerID = legLabelsInput.dataset['mapLayerId'];
      if (!layerID) {
        console.error('Unable to toggle map style layer: data-map-layer-id is missing.');
        return;
      }

      if (map.getLayer(layerID) === undefined) {
        console.error(`Unable to toggle map style layer: layer "${layerID}" does not exist.`);
        return;
      }

      map.setLayoutProperty(layerID, 'visibility', legLabelsInput.checked ? 'visible' : 'none');
    });
  }

  private addLayers(container: HTMLElement, map: mapgl.Map) {
    container.querySelectorAll('.map-layer-data').forEach(divEl => {
      const layerKey = divEl.getAttribute('data-map-layer-key');
      if (layerKey === null) {
        return
      }

      const inputEl = divEl.querySelector('.map-layer-checkbox') as HTMLInputElement

      if (inputEl === null) {
        return
      }

      const layerXmlInfoEl = divEl.querySelector('.layer-xml-info') as HTMLInputElement

      const appMapLayerOptions = MAP_APP_MAP_LAYERS[layerKey] ?? null;
      if (appMapLayerOptions === null) {
        console.error('ERROR - MapLayersLegendControl - cant find layerKey ' + layerKey + ' in APP_CONFIG');
        inputEl.disabled = true;

        const errorBlockHTML = '<span class="badge bg-danger text-white">ERROR</span>';
        divEl.insertAdjacentHTML('beforeend', errorBlockHTML);

        if (layerXmlInfoEl) {
          layerXmlInfoEl.classList.add('d-none');
        }
        
        return;
      }

      const appMapLayer = AppMapLayerFactory.init(this.languageService.language, layerKey, map, appMapLayerOptions, this.userTripService);
      appMapLayer.isEnabled = inputEl.checked;

      if (layerXmlInfoEl) {
        this.addLayerInfoClickHandler(layerXmlInfoEl, appMapLayer);
      }

      inputEl.addEventListener('change', ev => {
        appMapLayer.isEnabled = inputEl.checked;
        
        if (inputEl.checked) {
          appMapLayer.refreshFeatures();
        } else {
          appMapLayer.removeAllFeatures();
        }
      });

      const layerData: LayerData = {
        inputEls: [inputEl],
        xmlInfoEl: layerXmlInfoEl,
        layer: appMapLayer,
      };
      this.layersData.push(layerData);
    });
  }

  private addLayerInfoClickHandler(el: HTMLElement, appMapLayer: AppMapLayer) {
    el.addEventListener('click', () => {
      const lastOJPRequest = appMapLayer.lastOJPRequest;
      if (lastOJPRequest === null) {
        return;
      }

      const dialogRef = this.debugXmlPopover.open(DebugXmlPopoverComponent, getDialogConfig());
      dialogRef.afterOpened().subscribe(() => {
        const popover = dialogRef.componentInstance as DebugXmlPopoverComponent;
        popover.updateRequestData(lastOJPRequest.requestInfo);
      });
    });
  }

  private addPOICompositeLayers(container: HTMLElement, map: mapgl.Map) {
    container.querySelectorAll('.map-composite-pois').forEach(el => {
      const wrapperEl = el as HTMLElement;
      this.addPOICompositeLayer(wrapperEl, map);
    });
  }

  private addPOICompositeLayer(wrapperEl: HTMLElement, map: mapgl.Map) {
    const layerKey = this.otherPois.layerKey;
    const appMapLayerOptions: AppMapLayerOptions = JSON.parse(JSON.stringify(MAP_APP_MAP_LAYERS[layerKey]));

    const poiOSMTags: RestrictionPoiOSMTag[] = [];
    const inputEls: HTMLInputElement[] = [];
    wrapperEl.querySelectorAll('.map-layer-poi').forEach(el => {
      const inputEl = el as HTMLInputElement;
      
      const poiOSMTag = inputEl.getAttribute('data-osm-tag') as RestrictionPoiOSMTag;
      if (poiOSMTag === null) {
        return;
      }

      inputEls.push(inputEl);

      if (inputEl.checked) {
        poiOSMTags.push(poiOSMTag);
      }

      inputEl.addEventListener('change', ev => {
        const poiOSMTags: RestrictionPoiOSMTag[] = [];
        inputEls.forEach(inputEl => {
          const poiOSMTag = inputEl.getAttribute('data-osm-tag') as RestrictionPoiOSMTag;
          if (inputEl.checked && poiOSMTag) {
            poiOSMTags.push(poiOSMTag);
          }
        });

        if (appMapLayer.restrictionPOI) {
          appMapLayer.restrictionPOI.tags = poiOSMTags
        }
        appMapLayer.isEnabled = poiOSMTags.length > 0;
        appMapLayer.refreshFeatures();

        if (layerData.xmlInfoEl) {
          if (appMapLayer.isEnabled)  {
            layerData.xmlInfoEl.classList.remove('d-none');
          } else {
            layerData.xmlInfoEl.classList.add('d-none');
          }
        }
      });
    });

    appMapLayerOptions.LIR_POI_Type = {
      poiType: 'poi',
      tags: poiOSMTags,
    }
    const appMapLayer = AppMapLayerFactory.init(this.languageService.language, layerKey, map, appMapLayerOptions, this.userTripService);
    appMapLayer.isEnabled = poiOSMTags.length > 0;

    const layerXmlInfoEl = wrapperEl.querySelector('.layer-xml-info') as HTMLInputElement;
    this.addLayerInfoClickHandler(layerXmlInfoEl, appMapLayer);

    const layerData: LayerData = {
      layer: appMapLayer,
      inputEls: inputEls,
      xmlInfoEl: layerXmlInfoEl,
    };
    this.layersData.push(layerData);
  }

  private handleMapIdleEvents(map: mapgl.Map) {
    const mapBounds = map.getBounds();
    if (mapBounds === null) {
      return;
    }

    const currentMapBoundsHash = mapBounds.toString();
    const hasSameBounds = this.prevMapBoundsHash === currentMapBoundsHash;
    if (hasSameBounds) {
      return;
    }
    this.prevMapBoundsHash = currentMapBoundsHash;

    this.layersData.forEach(layerData => {
      layerData.layer.refreshFeatures();
    });
  }

  private onZoomChanged(map: mapgl.Map) {
    this.layersData.forEach(layerData => {
      const layerMinZoomLevel = layerData.layer.minZoom;
      const shouldDisableLayer = map.getZoom() < layerMinZoomLevel;

      layerData.inputEls?.forEach(inputEl => {
        inputEl.disabled = shouldDisableLayer
      })

      if (layerData.xmlInfoEl) {
        if (shouldDisableLayer) {
          layerData.xmlInfoEl.classList.add('d-none');
        } else {
          layerData.xmlInfoEl.classList.remove('d-none');
        }
      }
    });
  }

  private handleMapClickEvents(ev: mapgl.MapMouseEvent) {
    let foundClickResponder = false;
    this.layersData.forEach(layerData => {
      if (foundClickResponder) {
        return;
      }

      const layerHasClickResponder = layerData.layer.handleMapClick(ev);
      if (layerHasClickResponder) {
        foundClickResponder = true
      }
    })
  }
}
