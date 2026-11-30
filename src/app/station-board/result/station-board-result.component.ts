import { AfterViewInit, Component, ElementRef, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SbbDialog } from '@sbb-esta/angular/dialog';
import { Subscription } from 'rxjs';

import * as OJP from 'ojp-sdk';

import { StationBoardService } from '../station-board.service';

import { OJPHelpers } from '../../helpers/ojp-helpers';
import { LegStopPointData } from '../../shared/components/service-stops.component';
import { PlaceLocation } from '../../shared/models/place/location';
import { MapService } from '../../shared/services/map.service';
import { TripInfoResultPopoverComponent } from '../../journey/journey-result-row/result-trip-leg/trip-info-result-popover/trip-info-result-popover.component';
import { StationBoardType } from '../types/stop-event';
import { StopEventResult } from '../../shared/models/stop-event-result';
import { StopEventType } from '../../shared/types/_all';
import { SituationContent } from '../../shared/models/situation';
import { StopPointCall, StopPointHelpers } from '../../shared/models/stop-point-call';

interface StationBoardTime {
  stopTime: string
  stopTimeActual: string | null
  stopDelayText: string | null
  
  hasDelay: boolean
  hasDelayDifferentTime: boolean
}

interface StationBoardModel {
  stopEvent: StopEventResult

  serviceLineNumber: string
  serviceIconPath: string
  servicePtMode: string
  serviceInfo: string
  journeyRef: string

  tripNumber: string | null
  tripHeading: string
  tripOperator: string

  mapStationBoardTime: Record<StationBoardType, StationBoardTime>
  
  stopPlatform: string | null
  stopPlatformActual: string | null
  stopCount: number
  expandedStops: { previous: LegStopPointData[] | null; onward: LegStopPointData[] | null } | null

  situations: SituationContent[]

  isCancelled: boolean
  hasDeviation: boolean
  isUnplanned: boolean
}

@Component({
  selector: 'station-board-result',
  styleUrls: ['./station-board-result.component.scss'],
  templateUrl: './station-board-result.component.html',
})
export class StationBoardResultComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('stationBoardWrapper') stationBoardWrapperRef: ElementRef<HTMLDivElement> | undefined;
  @Input() scrollContainer: HTMLElement | null = null;
  public stopEventsData: StationBoardModel[];
  public selectedIDx: number | null;
  public stationBoardType: StationBoardType;
  private resultSubscription: Subscription | null = null;

  constructor(private stationBoardService: StationBoardService, private tripInfoResultPopover: SbbDialog, private sanitizer: DomSanitizer, private mapService: MapService) {
    this.stopEventsData = [];
    this.selectedIDx = null;
    this.stationBoardType = 'Departures';
  }

  ngOnInit(): void {
    this.resultSubscription = this.stationBoardService.stationBoardDataUpdated.subscribe(stationBoardData => {
      this.stationBoardType = stationBoardData.type

      const stopEvents = stationBoardData.items;
      this.stopEventsData = [];
      stopEvents.forEach(stopEvent => {
        const stationBoardModel = this.computeStationBoardModel(stopEvent);
        this.stopEventsData.push(stationBoardModel);
      })

      if (stopEvents.length > 0) {
        this.selectDataRowAtIndex(0);
      } else {
        this.stationBoardService.stationBoardEntrySelected.emit(null);
      }
    })
  }

  ngOnDestroy(): void {
    this.resultSubscription?.unsubscribe();
  }

  ngAfterViewInit(): void {
    this.stationBoardWrapperRef?.nativeElement.addEventListener('click', ev => {
      const itemEl = ev.target as HTMLElement;
      if (itemEl === null) { return; }
      const newIDxS = itemEl.closest('.card-item')?.getAttribute('data-index') ?? null;
      if (newIDxS === null) {
        return;
      }

      const newIDx = parseInt(newIDxS, 10);
      this._selectClickedEntry(newIDx);
    })
  }

  private selectDataRowAtIndex(idx: number) {
    this.selectedIDx = idx;

    const stationBoardEntry = this.stopEventsData[idx];
    this.stationBoardService.stationBoardEntrySelected.emit(stationBoardEntry.stopEvent);
  }

  private _selectClickedEntry(idx: number): void {
    if (this.selectedIDx !== idx) {
      this.selectDataRowAtIndex(idx);
    }

    const stopEvent = this.stopEventsData[idx].stopEvent;
    const place = stopEvent.thisCall.place ?? this.stationBoardService.searchPlaceUpdated.value;
    if (place !== null) {
      this.stationBoardService.panToStopRequested.emit(place.geoPosition.asLngLat());
    }
  }

  public hasDelay(stopEvent: StationBoardModel): boolean {
    const stationBoardTime = stopEvent.mapStationBoardTime[this.stationBoardType];
    if (!stationBoardTime) {
      return false;
    }

    return stationBoardTime.hasDelay;
  }

  public hasDelayDifferentTime(stopEvent: StationBoardModel): boolean {
    const stationBoardTime = stopEvent.mapStationBoardTime[this.stationBoardType];
    if (!stationBoardTime) {
      return false;
    }

    return stationBoardTime.hasDelayDifferentTime;
  }

  public formatStopEventTime(stopEvent: StationBoardModel, key: 'stopTime' | 'stopTimeActual' | 'stopDelayText'): string | null {
    const stationBoardTime = stopEvent.mapStationBoardTime[this.stationBoardType];
    if (stationBoardTime === null) {
      return null;
    }

    const timeF = stationBoardTime[key];
    return timeF;
  }

  public hasSituations(stopEvent: StationBoardModel): boolean {
    return stopEvent.situations.length > 0;
  }

  private computeStopTime(stopTime: Date | null): string | null {
    if (stopTime === null) {
      return null
    }

    const stopTimeText = OJP.DateHelpers.formatTimeHHMM(stopTime);
    
    return stopTimeText;
  }

  private computeDelayTime(stopPoint: StopPointCall, forBoardType: StationBoardType): string | null {
    const isArrival = forBoardType === 'Arrivals';

    const stopEventType: StopEventType = isArrival ? 'arrival' : 'departure';
    const delayMinutes = StopPointHelpers.computeDelayMinutes(stopEventType, stopPoint);
    if (delayMinutes === null) {
      return null;
    }

    if (delayMinutes === 0) {
      return 'ON TIME';
    }

    const delayTextParts: string[] = []
    delayTextParts.push(' ')
    delayTextParts.push(delayMinutes > 0 ? '+' : '')
    delayTextParts.push('' + delayMinutes)
    delayTextParts.push("'");

    const delayText = delayTextParts.join('');
    return delayText;
  }

  private computeStopTimeData(stopPoint: StopPointCall, forBoardType: StationBoardType): StationBoardTime | null {
    const isArrival = forBoardType === 'Arrivals';
    const stopPointTime = isArrival ? stopPoint.arrival : stopPoint.departure;

    if (stopPointTime === null) {
      return null;
    }

    if (stopPointTime.timetable === null) {
      return null;
    }

    const delayMinutes = this.computeDelayTime(stopPoint, forBoardType);
    const hasDelay = delayMinutes !== null;
    
    const timetableTimeF = OJP.DateHelpers.formatTimeHHMM(stopPointTime.timetable);
    const estimatedTimeF = stopPointTime.realtime ? OJP.DateHelpers.formatTimeHHMM(stopPointTime.realtime) : 'n/a';
    const hasDelayDifferentTime = stopPointTime.realtime ? (timetableTimeF !== estimatedTimeF) : false;

    const stopTime = this.computeStopTime(stopPointTime.timetable);
    if (stopTime === null) {
      return null;
    }

    const stopTimeData: StationBoardTime = {
      stopTime: stopTime,
      stopTimeActual: this.computeStopTime(stopPointTime.realtime ?? null),
      stopDelayText: this.computeDelayTime(stopPoint, forBoardType),

      hasDelay: hasDelay,
      hasDelayDifferentTime: hasDelayDifferentTime,
    }

    return stopTimeData;
  }

  private computeStationBoardModel(stopEvent: StopEventResult): StationBoardModel {
    const servicePtMode = stopEvent.service.mode.ptMode ?? 'N/A';

    const arrivalTime = this.computeStopTimeData(stopEvent.thisCall, 'Arrivals');
    const departureTime = this.computeStopTimeData(stopEvent.thisCall, 'Departures');

    const stopPlatformActual = stopEvent.thisCall.platform.timetable === stopEvent.thisCall.platform.realtime ? null : stopEvent.thisCall.platform.realtime;

    const isCancelled = stopEvent.service.cancelled === true;
    const hasDeviation = stopEvent.service.deviation === true;
    const isUnplanned = stopEvent.service.unplanned === true;

    const service = stopEvent.service;
    const serviceIconFilename = OJPHelpers.computeIconFilenameForService(service);

    const model = <StationBoardModel>{
      stopEvent: stopEvent,
      serviceLineNumber: stopEvent.service.publishedServiceName.text ?? 'n/a',
      serviceIconPath: 'assets/pictograms/' + serviceIconFilename + '.png',
      servicePtMode: servicePtMode,
      serviceInfo: service.formatServiceName(),
      journeyRef: stopEvent.service.journeyRef,
      
      tripNumber: stopEvent.service.trainNumber, 
      tripHeading: stopEvent.service.destinationText?.text ?? 'n/a', 
      tripOperator: stopEvent.service.operatorRef,
      mapStationBoardTime: {
        Arrivals: arrivalTime,
        Departures: departureTime,
      },
      stopPlatform: stopEvent.thisCall.platform.timetable,
      stopPlatformActual: stopPlatformActual,
      stopCount: stopEvent.prevCalls.length + stopEvent.nextCalls.length,
      expandedStops: null,
      
      situations: stopEvent.situationsContent,

      isCancelled: isCancelled,
      hasDeviation: hasDeviation,
      isUnplanned: isUnplanned,
    }

    return model;
  }

  public toggleStops(idx: number): void {
    const stopEntry = this.stopEventsData[idx];
    if (stopEntry.expandedStops !== null) {
      stopEntry.expandedStops = null;
      return;
    }

    const expandedStops = {
      previous: this._computeStopPointsData(stopEntry.stopEvent.prevCalls),
      onward: this._computeStopPointsData(stopEntry.stopEvent.nextCalls),
    };
    stopEntry.expandedStops = expandedStops;

    this._selectClickedEntry(idx);

    if (expandedStops.previous !== null) {
      window.requestAnimationFrame(() => {
        if (this.stopEventsData[idx] === stopEntry && stopEntry.expandedStops === expandedStops) {
          this._scrollToPreviousStop(idx);
        }
      });
    }
  }

  private _scrollToPreviousStop(idx: number): void {
    const previousStop = this.stationBoardWrapperRef?.nativeElement.querySelector(
      '#station-board-previous-stops-' + idx + ' tbody tr:last-child',
    );
    if (!previousStop?.isConnected) {
      return;
    }

    if (this.scrollContainer === null) {
      previousStop.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'nearest' });
      return;
    }

    const stopTop = previousStop.getBoundingClientRect().top;
    const containerTop = this.scrollContainer.getBoundingClientRect().top;
    const scrollTop = this.scrollContainer.scrollTop + stopTop - containerTop;
    this.scrollContainer.scrollTo({ top: scrollTop, behavior: 'smooth' });
  }

  private _computeStopPointsData(stopCalls: StopPointCall[]): LegStopPointData[] | null {
    if (stopCalls.length === 0) {
      return null;
    }

    const stopPointsData = stopCalls.map(stopCall => {
      const stopPointData = <LegStopPointData>{
        locationText: stopCall.place?.computeName() ?? stopCall.stopPointName,
      };
      StopPointHelpers.updateLocationDataWithTime(stopPointData, stopCall);
      stopPointData.platformAssistanceIconPath = StopPointHelpers.computePlatformAssistanceIconPath(stopCall.vehicleAccessType);
      stopPointData.platformAssistanceTooltip = StopPointHelpers.computePlatformAssistanceTooltip(stopCall.vehicleAccessType);
      return stopPointData;
    });

    return stopPointsData;
  }

  public zoomToStop(stopPoint: LegStopPointData): void {
    const geoPosition = stopPoint.geoPosition;
    if (geoPosition === null) {
      return;
    }

    const location = new PlaceLocation(geoPosition.longitude, geoPosition.latitude);
    this.mapService.tryToCenterAndZoomToPlace(location);
  }

  public loadTripInfoResultPopover(journeyRef: string) {
    const dialogRef = this.tripInfoResultPopover.open(TripInfoResultPopoverComponent, {
      position: { top: '20px' },
      // width: '50vw',
      // height: '90vh',
    });
    dialogRef.afterOpened().subscribe(() => {
      const popover = dialogRef.componentInstance as TripInfoResultPopoverComponent;
      popover.fetchJourneyRef(journeyRef, this.stationBoardService.searchDate);
    });
  }
}
