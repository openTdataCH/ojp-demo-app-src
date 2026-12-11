import { Component, EmbeddedViewRef, OnDestroy, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';

import type mapgl from 'maplibre-gl';

import { MapService } from '../../shared/services/map.service';
import type { AvailableLevel } from '../../shared/services/map.service';
import { MapFloorController } from '../controllers/map-floor-controller';

interface MapAvailableLevelsControlContext {
  levels: AvailableLevel[];
  selectedLevel: AvailableLevel;
  selectLevel: (level: AvailableLevel) => void;
}

@Component({
  selector: 'map-available-levels-control',
  templateUrl: './map-available-levels-control.html',
  styleUrls: ['./map-available-levels-control.scss'],
})
export class MapAvailableLevelsControl implements OnDestroy {
  @ViewChild('mapAvailableLevelsControl', { static: true }) private template!: TemplateRef<MapAvailableLevelsControlContext>;

  public isDestroyed = false;

  constructor(private viewContainer: ViewContainerRef, private mapService: MapService) {}

  ngOnDestroy(): void {
    this.isDestroyed = true;
  }

  public createView(map: mapgl.Map): EmbeddedViewRef<MapAvailableLevelsControlContext> {
    const floorController = new MapFloorController(map);
    const context: MapAvailableLevelsControlContext = {
      levels: [],
      selectedLevel: '2D',
      selectLevel: level => {
        if (context.selectedLevel === level) {
          return;
        }
        floorController.selectLevel(level);
        context.selectedLevel = level;
      },
    };
    const view = this.viewContainer.createEmbeddedView(this.template, context);
    const subscription = this.mapService.availableLevelsChanged.subscribe(update => {
      if (update.map === map) {
        const levels = update.levels.slice();
        if (levels.length === 1) {
          if (levels[0] === 0) {
            levels.pop();
          }
        }
        if (levels.length > 0) {
          if (!levels.includes('2D')) {
            levels.push('2D');
          }
        }
        levels.sort((first, second) => {
          // Display 2D between the upper floors and ground floor.
          let firstPosition = first;
          if (firstPosition === '2D') {
            firstPosition = 0.5;
          }
          let secondPosition = second;
          if (secondPosition === '2D') {
            secondPosition = 0.5;
          }
          const order = secondPosition - firstPosition;
          return order;
        });
        context.levels = levels;
        if (!levels.includes(context.selectedLevel)) {
          context.selectLevel('2D');
        }
        view.detectChanges();
      }
    });

    view.onDestroy(() => subscription.unsubscribe());
    return view;
  }
}
