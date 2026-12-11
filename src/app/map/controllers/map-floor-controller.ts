import type mapgl from 'maplibre-gl';

import type { AvailableLevel } from '../../shared/services/map.service';

const FLOOR_GREYOUT_LAYER_ID = 'level_greyout';
const STATION_LAYER_SLOT_ID = 'slot_before_stations';

type FloorLayerMode = '2D' | 'level' | 'underground' | 'greyout';

interface FloorLayer {
  id: string;
  mode: FloorLayerMode;
  visibility: 'visible' | 'none';
  filter: mapgl.FilterSpecification | null;
}

export class MapFloorController {
  private readonly layers: FloorLayer[] = [];
  private readonly floorLayerOrder: { id: string; nextLayerId: string }[] = [];
  private floorLayersRaised = false;

  constructor(private readonly map: mapgl.Map) {
    const styleLayers = map.getStyle().layers;
    for (const layer of styleLayers) {
      const mode = this.getFloorLayerMode(layer);
      if (mode === null) {
        continue;
      }

      let filter: mapgl.FilterSpecification | null = null;
      if ('filter' in layer) {
        filter = layer.filter ?? null;
      }
      this.layers.push({ id: layer.id, mode, visibility: layer.layout?.visibility ?? 'visible', filter });
    }
    this.addGreyoutLayer(styleLayers);
  }

  public selectLevel(level: AvailableLevel): void {
    this.updateFloorLayerOrder(level);

    for (const layer of this.layers) {
      if (level === '2D') {
        this.map.setLayoutProperty(layer.id, 'visibility', layer.visibility);
        if (layer.mode === 'level' || layer.mode === 'underground') {
          this.map.setFilter(layer.id, layer.filter);
        }
        continue;
      }

      if (layer.mode === '2D') {
        this.map.setLayoutProperty(layer.id, 'visibility', 'none');
        continue;
      }

      if (layer.mode === 'greyout') {
        const visibility = level === 0 ? 'none' : 'visible';
        this.map.setLayoutProperty(layer.id, 'visibility', visibility);
        continue;
      }

      if (layer.mode === 'underground' && level >= 0) {
        this.map.setLayoutProperty(layer.id, 'visibility', 'none');
        continue;
      }

      const filter = this.createFloorFilter(layer.filter, level);
      this.map.setFilter(layer.id, filter);
      this.map.setLayoutProperty(layer.id, 'visibility', 'visible');
    }
  }

  private addGreyoutLayer(styleLayers: mapgl.LayerSpecification[]): void {
    if (this.layers.some(layer => layer.mode === 'greyout')) {
      return;
    }

    const stationSlotIndex = styleLayers.findIndex(layer => layer.id === STATION_LAYER_SLOT_ID);
    if (stationSlotIndex === -1) {
      return;
    }

    const floorLayerIds = new Set<string>();
    for (const layer of this.layers) {
      if (layer.mode === 'level' || layer.mode === 'underground') {
        floorLayerIds.add(layer.id);
      }
    }

    for (let index = 0; index < stationSlotIndex; index += 1) {
      const layer = styleLayers[index];
      if (floorLayerIds.has(layer.id)) {
        let nextLayerId = styleLayers[index + 1].id;
        if (nextLayerId === STATION_LAYER_SLOT_ID) {
          nextLayerId = FLOOR_GREYOUT_LAYER_ID;
        }
        this.floorLayerOrder.push({ id: layer.id, nextLayerId });
      }
    }
    if (this.floorLayerOrder.length === 0) {
      return;
    }

    this.map.addLayer({
      id: FLOOR_GREYOUT_LAYER_ID,
      type: 'background',
      minzoom: 13,
      maxzoom: 24,
      layout: { visibility: 'none' },
      metadata: { 'general.floor': 'level_greyout' },
      paint: {
        'background-color': '#dbd7d7',
        'background-opacity': 0.7,
      },
    }, STATION_LAYER_SLOT_ID);
    this.layers.push({ id: FLOOR_GREYOUT_LAYER_ID, mode: 'greyout', visibility: 'none', filter: null });
  }

  private updateFloorLayerOrder(level: AvailableLevel): void {
    let showGreyout = false;
    if (typeof level === 'number') {
      showGreyout = level !== 0;
    }
    if (this.floorLayerOrder.length === 0 || showGreyout === this.floorLayersRaised) {
      return;
    }

    if (showGreyout) {
      // Draw the selected floor above the mask and below the station symbols.
      for (const layer of this.floorLayerOrder) {
        this.map.moveLayer(layer.id, STATION_LAYER_SLOT_ID);
      }
    } else {
      // Restore each layer only after its original successor is back in place.
      for (let index = this.floorLayerOrder.length - 1; index >= 0; index -= 1) {
        const layer = this.floorLayerOrder[index];
        this.map.moveLayer(layer.id, layer.nextLayerId);
      }
    }
    this.floorLayersRaised = showGreyout;
  }

  private getFloorLayerMode(layer: mapgl.LayerSpecification): FloorLayerMode | null {
    const metadata = layer.metadata as Record<string, unknown> | undefined;
    const floor = metadata?.['general.floor'];

    if (floor === 'level') {
      return 'level';
    }
    if (floor === 'level_greyout') {
      return 'greyout';
    }
    if (layer.layout?.visibility === 'none') {
      return null;
    }
    if (layer.id.startsWith('plan_ug_platforms')) {
      // The regular platform layers also cover underground floors once filtered.
      return '2D';
    }
    if (layer.id.startsWith('underground_corridors_lines')) {
      return 'underground';
    }
    if (floor === '2D') {
      if (metadata?.['general.class'] === 'poi' || ['platform_sectors', 'platform_numbers'].includes(layer.id)) {
        return 'level';
      }
      return '2D';
    }
    if (metadata?.['general.class'] === 'station_plan') {
      return 'level';
    }

    return null;
  }

  private createFloorFilter(originalFilter: mapgl.FilterSpecification | null, level: number): mapgl.FilterSpecification {
    const matchesLevel: mapgl.FilterSpecification = ['==', ['case', ['has', 'level'], ['get', 'level'], 0], level];
    if (originalFilter === false) {
      return false;
    }
    if (!Array.isArray(originalFilter)) {
      return matchesLevel;
    }

    let conditions: unknown[] = [originalFilter];
    if (originalFilter[0] === 'all') {
      conditions = originalFilter.slice(1);
    }

    // Keep the original geometry, feature type, and zoom checks for each layer.
    const floorFilter: unknown[] = ['all', matchesLevel];
    for (const condition of conditions) {
      if (!this.isOverviewCondition(condition)) {
        floorFilter.push(condition);
      }
    }
    return floorFilter as mapgl.FilterSpecification;
  }

  private isOverviewCondition(expression: unknown): boolean {
    if (!Array.isArray(expression)) {
      return false;
    }
    if (['get', 'has'].includes(expression[0])) {
      const property = expression[1];
      const isOverviewProperty = ['level', 'hide_2d'].includes(property);
      return isOverviewProperty;
    }

    const isOverviewCondition = expression.some(part => this.isOverviewCondition(part));
    return isOverviewCondition;
  }
}
