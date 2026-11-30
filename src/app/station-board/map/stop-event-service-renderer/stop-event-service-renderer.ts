import * as GeoJSON from 'geojson'
import mapgl from "maplibre-gl";

import * as OJP from 'ojp-sdk';
import { nearestPointOnLine } from '@turf/nearest-point-on-line';

import serviceTrackLineLayerJSON from './map-layers-def/service-track-line.json'
import serviceTrackStopLayerJSON from './map-layers-def/service-track-stop.json'
import { TripInfoResult } from '../../../shared/models/trip-info-result';
import { StopEventResult } from '../../../shared/models/stop-event-result';
import { StopPointCall } from '../../../shared/models/stop-point-call';

type LinePointType = 'prev' | 'next';
type RouteSections = Record<LinePointType, GeoJSON.Position[][]>;
type RendererOptions = {
    sourceID?: string;
    routeColor?: string;
    lineColor?: string;
    previousLineOpacity?: number;
    lineCasing?: { color: string; width: number };
};

export class StopEventServiceRenderer {
    private map: mapgl.Map
    private sourceID: string;
    private layerIDs: string[];
    public geojsonFeatures: GeoJSON.Feature[]

    constructor(map: mapgl.Map, options: RendererOptions = {}) {
        this.map = map
        this.sourceID = options.sourceID ?? 'stop-event-service-data';
        this.layerIDs = [];
        this.geojsonFeatures = [];
        
        this.addMapLayers(map, options);
    }

    private addMapLayers(map: mapgl.Map, options: RendererOptions) {
        const source: mapgl.GeoJSONSourceSpecification = {
            type: 'geojson',
            data: <GeoJSON.FeatureCollection> {
                type: 'FeatureCollection',
                features: []
            }
        };
        map.addSource(this.sourceID, source);

        const serviceTrackLineLayer = Object.assign({}, serviceTrackLineLayerJSON) as mapgl.LineLayerSpecification;
        serviceTrackLineLayer.paint = Object.assign({}, serviceTrackLineLayerJSON.paint) as mapgl.LineLayerSpecification['paint'];
        serviceTrackLineLayer.source = this.sourceID;
        if (this.sourceID !== 'stop-event-service-data') {
            serviceTrackLineLayer.id = this.sourceID + '-line';
        }
        if (serviceTrackLineLayer.paint) {
            const lineColor = options.lineColor ?? options.routeColor;
            if (lineColor !== undefined) {
                serviceTrackLineLayer.paint['line-color'] = lineColor;
            }
            if (options.previousLineOpacity !== undefined) {
                serviceTrackLineLayer.paint['line-opacity'] = [
                    'case',
                    ['==', ['get', 'line-type'], 'prev'],
                    options.previousLineOpacity,
                    1,
                ];
            }
        }
        if (options.lineCasing) {
            const casingLayer = Object.assign({}, serviceTrackLineLayer, {
                id: serviceTrackLineLayer.id + '-casing',
                paint: {
                    'line-color': options.lineCasing.color,
                    'line-width': options.lineCasing.width,
                },
            });
            map.addLayer(casingLayer);
            this.layerIDs.push(casingLayer.id);
        }
        map.addLayer(serviceTrackLineLayer);
        this.layerIDs.push(serviceTrackLineLayer.id);

        const serviceTrackStopLayer = Object.assign({}, serviceTrackStopLayerJSON) as mapgl.CircleLayerSpecification;
        serviceTrackStopLayer.paint = Object.assign({}, serviceTrackStopLayerJSON.paint) as mapgl.CircleLayerSpecification['paint'];
        serviceTrackStopLayer.source = this.sourceID;
        if (this.sourceID !== 'stop-event-service-data') {
            serviceTrackStopLayer.id = this.sourceID + '-stop';
        }
        if (options.routeColor !== undefined && serviceTrackStopLayer.paint) {
            serviceTrackStopLayer.paint['circle-color'] = options.routeColor;
        }
        map.addLayer(serviceTrackStopLayer);
        this.layerIDs.push(serviceTrackStopLayer.id);
    }

    public setVisible(visible: boolean) {
        let visibility: 'visible' | 'none' = 'none';
        if (visible) {
            visibility = 'visible';
        }

        this.layerIDs.forEach(layerID => {
            this.map.setLayoutProperty(layerID, 'visibility', visibility);
        });
    }

    public drawStopEvent(stopEvent: StopEventResult) {
        const prevStopPositions = this._getStopPositions(stopEvent.prevCalls);
        const nextStopPositions = this._getStopPositions(stopEvent.nextCalls);
        const currentCoordinates = stopEvent.thisCall.place?.geoPosition.asLngLat() ?? null;
        this.drawStopPositions(prevStopPositions, nextStopPositions, currentCoordinates);
    }

    public drawTripInfoResult(tripResult: TripInfoResult, stopEvent: StopEventResult | null = null) {
        const trackSections: GeoJSON.Position[][] = [];
        for (const section of tripResult.trackSectionsGeoPositions) {
            if (section.length >= 2) {
                const coordinates = section.map(position => position.asLngLat());
                trackSections.push(coordinates);
            }
        }

        if (stopEvent !== null && trackSections.length > 0) {
            const selectedCall = stopEvent.thisCall;
            let stopPosition = selectedCall.place?.geoPosition ?? null;
            if (stopPosition === null) {
                const matchingCall = tripResult.calls.find(call => {
                    return call.stopPointRef === selectedCall.stopPointRef
                        && (selectedCall.order === null || call.order === selectedCall.order);
                });
                stopPosition = matchingCall?.place?.geoPosition ?? null;
            }

            if (stopPosition !== null) {
                const projectedStop = this._splitTrackAtStop(trackSections, stopPosition.asLngLat());
                if (projectedStop !== null) {
                    const prevStopPositions = this._getStopPositions(stopEvent.prevCalls);
                    const nextStopPositions = this._getStopPositions(stopEvent.nextCalls);
                    this.drawStopPositions(prevStopPositions, nextStopPositions, projectedStop.coordinates, projectedStop.route);
                    return;
                }
            }
        }

        const nextStopPositions = this._getStopPositions(tripResult.calls);
        let detailedRoute: RouteSections | null = null;
        if (trackSections.length > 0) {
            detailedRoute = { prev: [], next: trackSections };
        }
        this.drawStopPositions([], nextStopPositions, null, detailedRoute);
    }

    private _getStopPositions(calls: StopPointCall[]): OJP.GeoPosition[] {
        const positions: OJP.GeoPosition[] = [];
        for (const call of calls) {
            if (call.place !== null) {
                positions.push(call.place.geoPosition);
            }
        }
        return positions;
    }

    private _splitTrackAtStop(trackSections: GeoJSON.Position[][], stopCoordinates: GeoJSON.Position) {
        const track: GeoJSON.MultiLineString = { type: 'MultiLineString', coordinates: trackSections };
        const projection = nearestPointOnLine(track, stopCoordinates);
        const { lineStringIndex, segmentIndex } = projection.properties;
        if (lineStringIndex < 0) {
            return null;
        }

        const coordinates = projection.geometry.coordinates;
        const section = trackSections[lineStringIndex];
        const previousCoordinates = section.slice(0, segmentIndex + 1);
        const onwardCoordinates = section.slice(segmentIndex + 1);
        const lastPrevious = previousCoordinates[previousCoordinates.length - 1];
        // Turf can return the index of a vertex when the projection lands exactly on it.
        if (lastPrevious[0] !== coordinates[0] || lastPrevious[1] !== coordinates[1]) {
            previousCoordinates.push(coordinates);
        }
        onwardCoordinates.unshift(coordinates);

        const route: RouteSections = {
            prev: trackSections.slice(0, lineStringIndex),
            next: trackSections.slice(lineStringIndex + 1),
        };
        if (previousCoordinates.length >= 2) {
            route.prev.push(previousCoordinates);
        }
        if (onwardCoordinates.length >= 2) {
            route.next.unshift(onwardCoordinates);
        }

        return { coordinates, route };
    }

    private drawStopPositions(prevStopPositions: OJP.GeoPosition[], nextStopPositions: OJP.GeoPosition[], currentCoordinates: GeoJSON.Position | null, detailedRoute: RouteSections | null = null) {
        this.geojsonFeatures = [];
        const lineFeaturePoints: Record<LinePointType, GeoJSON.Position[]> = {
            prev: [],
            next: [],
        };
        const pointFeatures: Record<LinePointType, GeoJSON.Feature[]> = {
            prev: [],
            next: [],
        };

        const linePointTypes: LinePointType[] = ['prev', 'next'];
        linePointTypes.forEach(linePointType => {
            const is_previous = linePointType === 'prev';
            const stopPositions = is_previous ? prevStopPositions : nextStopPositions;

            stopPositions.forEach((stopPosition, idx) => {
                const stopCoordinates = stopPosition.asLngLat();
                
                if (detailedRoute === null) {
                    lineFeaturePoints[linePointType].push(stopCoordinates);
                }

                const isFirst = idx === 0;
                const isLast = idx === stopPositions.length - 1;

                const featureProperties: GeoJSON.GeoJsonProperties = {
                    'point-type': linePointType,
                };
                if (is_previous) {
                    featureProperties['point-size'] = isFirst ? 'large' : 'normal';
                } else {
                    featureProperties['point-size'] = isLast ? 'large' : 'normal';
                }

                const feature: GeoJSON.Feature<GeoJSON.Point> = {
                    type: 'Feature',
                    properties: featureProperties,
                    geometry: {
                        type: 'Point',
                        coordinates: stopCoordinates,
                    }
                };

                pointFeatures[linePointType].push(feature);
            });
        });

        if (currentCoordinates !== null && detailedRoute === null) {
            lineFeaturePoints.prev.push(currentCoordinates);
            lineFeaturePoints.next.unshift(currentCoordinates);
        }

        
        linePointTypes.forEach(segmentType => {
            let lineSections: GeoJSON.Position[][] = [];
            if (detailedRoute !== null) {
                lineSections = detailedRoute[segmentType];
            } else {
                const points = lineFeaturePoints[segmentType];
                if (points.length >= 2) {
                    lineSections.push(points);
                }
            }

            if (lineSections.length === 0) {
                return;
            }

            for (const coordinates of lineSections) {
                const lineFeature: GeoJSON.Feature<GeoJSON.LineString> = {
                    type: 'Feature',
                    properties: {
                        'line-type': segmentType,
                    },
                    geometry: {
                        type: 'LineString',
                        coordinates: coordinates,
                    },
                };
                this.geojsonFeatures.push(lineFeature);
            }

            this.geojsonFeatures = this.geojsonFeatures.concat(pointFeatures[segmentType]);
        });

        if (currentCoordinates !== null) {
            this.geojsonFeatures.push({
                type: 'Feature',
                properties: {
                    'point-type': 'next',
                    'point-size': 'large',
                },
                geometry: {
                    type: 'Point',
                    coordinates: currentCoordinates,
                },
            });
        }

        const geojson = <GeoJSON.FeatureCollection>{
            type: 'FeatureCollection',
            features: this.geojsonFeatures
        }

        this.udateStopEventSource(geojson);
    }

    public resetStopEventLayers() {
        this.geojsonFeatures = [];

        const emptyGeoJSON = <GeoJSON.FeatureCollection> {
            type: 'FeatureCollection',
            features: []
        };
        this.udateStopEventSource(emptyGeoJSON);
    }

    private udateStopEventSource(geojson: GeoJSON.FeatureCollection) {
        const source = this.map.getSource(this.sourceID) as mapgl.GeoJSONSource;
        if (source === null) {
            console.error('ERROR - cant find the source ' + this.sourceID);
            console.log(this.map.getStyle());
            return;
        }

        source.setData(geojson);
    }
}
