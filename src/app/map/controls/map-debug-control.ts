import { Component, EmbeddedViewRef, OnDestroy, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';

import mapgl from "maplibre-gl";

import { MAP_RASTER_LAYERS } from '../../config/constants';

interface MapDebugControlContext {
  initialBasemapOpacity: string;
  setBasemap: (mapType: string) => void;
  setBasemapOpacity: (opacity: number) => void;
}

@Component({
  selector: 'map-debug-control',
  templateUrl: './map-debug-control.html',
})
export class MapDebugControl implements OnDestroy {
  @ViewChild('mapDebugControl', { static: true }) private template!: TemplateRef<MapDebugControlContext>;

  public readonly rasterLayers = MAP_RASTER_LAYERS;
  public isDestroyed = false;

  constructor(private viewContainer: ViewContainerRef) {}

  ngOnDestroy(): void {
    this.isDestroyed = true;
  }

  public createView(context: MapDebugControlContext): EmbeddedViewRef<MapDebugControlContext> {
    const view = this.viewContainer.createEmbeddedView(this.template, context);
    return view;
  }

  public connect(container: HTMLElement, map: mapgl.Map): () => void {
    const debugCenter = container.querySelector('[data-map-debug-center]');
    const debugZoom = container.querySelector('[data-map-debug-zoom]');

    const updateCenter = () => {
      if (debugCenter !== null) {
        const coordinates = map.getCenter().toArray().map(coordinate => coordinate.toFixed(6));
        debugCenter.textContent = coordinates.join(',');
      }
    };
    const updateZoom = () => {
      if (debugZoom !== null) {
        debugZoom.textContent = map.getZoom().toFixed(2);
      }
    };

    map.on('move', updateCenter);
    map.on('zoom', updateZoom);
    updateCenter();
    updateZoom();

    return () => {
      map.off('move', updateCenter);
      map.off('zoom', updateZoom);
    };
  }
}
