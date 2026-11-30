import * as GeoJSON from 'geojson';
import mapgl from "maplibre-gl";

import * as OJP_Types from 'ojp-shared-types';
import * as OJP from 'ojp-sdk';

import { AppMapLayerOptions, DEBUG_LEVEL, MAP_APP_MAP_LAYERS, OJP_VERSION } from '../../config/constants'

import { UserTripService } from "../../shared/services/user-trip.service";
import { MapHelpers } from "../helpers/map.helpers";
import { MAP_LAYERS_DEFINITIONS } from "./map-layers-def";
import { AnyPlace, PlaceBuilder } from '../../shared/models/place/place-builder';
import { Poi, POI_Restriction } from '../../shared/models/place/poi';
import { OJPHelpers } from '../../helpers/ojp-helpers';
import { AnyLocationInformationRequest, JourneyPointType } from '../../shared/types/_all';

export class AppMapLayer {
    private language: OJP.Language;
    private layerKey: string;

    private map: mapgl.Map;
    private mapRemoved = false;
    private restrictionType: OJP_Types.PlaceTypeEnum;
    public restrictionPOI: POI_Restriction | null;
    public minZoom: number;

    private features: GeoJSON.Feature[];
    private mapSourceID: string;
    private userTripService: UserTripService;

    public isEnabled: boolean;
    public lastOJPRequest: AnyLocationInformationRequest | null;

    protected mapCurrentPlaces: Record<string, AnyPlace>;

    constructor(language: OJP.Language, layerKey: string, map: mapgl.Map, appMapLayerOptions: AppMapLayerOptions, userTripService: UserTripService) {
        this.language = language;
        this.layerKey = layerKey;

        this.map = map;
        map.once('remove', () => {
            this.mapRemoved = true;
        });
        this.restrictionType = appMapLayerOptions.LIR_Restriction_Type;
        
        if (appMapLayerOptions.LIR_POI_Type) {
            this.restrictionPOI = appMapLayerOptions.LIR_POI_Type
        } else {
            this.restrictionPOI = null
        }
        
        this.minZoom = appMapLayerOptions.minZoom;
        this.features = [];
        this.mapSourceID = layerKey + '-map-src';
        this.userTripService = userTripService;

        this.isEnabled = false;
        this.lastOJPRequest = null;

        this.addMapSourceAndLayers();

        this.mapCurrentPlaces = {};
    }

    private addMapSourceAndLayers() {
        this.map.addSource(this.mapSourceID, <mapgl.GeoJSONSourceSpecification>{
            type: 'geojson',
            data: <GeoJSON.FeatureCollection>{
                'type': 'FeatureCollection',
                'features': []
            }
        });

        if (!(this.layerKey in MAP_APP_MAP_LAYERS)) {
            console.error('ERROR - AppMapLayer.addMapSourceAndLayers no layers defined for ' + this.layerKey);
            return;
        }

        const layerConfig = MAP_APP_MAP_LAYERS[this.layerKey];
        const layerIDs = layerConfig.layer_ids ?? [this.layerKey];
        layerIDs.forEach(layerID => {
            if (!(layerID in MAP_LAYERS_DEFINITIONS)) {
                console.error('ERROR - AppMapLayer.addMapSourceAndLayers no layer def for ' + layerID);
                return;
            }
            
            const layerJSON = MAP_LAYERS_DEFINITIONS[layerID];
            const layer = {
                ...JSON.parse(JSON.stringify(layerJSON)),
                id: layerID,
                source: this.mapSourceID,
            } as mapgl.LayerSpecification;

            this.map.addLayer(layer as mapgl.LayerSpecification);
        });
    }

    private shouldLoadNewFeatures(): boolean {
        if (!this.isEnabled) {
            return false;
        }

        if (this.map.getZoom() < this.minZoom) {
            return false
        }
    
        return true
    }

    public async refreshFeatures() {
        if (!this.shouldLoadNewFeatures()) {
            this.removeAllFeatures();
            return;
        }

        const isOJPv2 = OJP_VERSION === '2.0';

        const featuresLimit = 5000;

        const mapBounds = this.map.getBounds();
        if (mapBounds === null) {
            return;
        }

        const requestBounds = MapHelpers.expandBoundsToGrid(mapBounds);
        const bboxData = [
            requestBounds.getWest(),
            requestBounds.getSouth(),
            requestBounds.getEast(),
            requestBounds.getNorth(),
        ];

        const restrictionTypes: OJP_Types.PlaceTypeEnum[] = (() => {
            if (isOJPv2) {
                if (this.restrictionType === 'stop') {
                    return ['stop'];
                } else {
                    // in OJP2 - POI queries are done with <PersonalMode>, see below
                    return [];
                }
            } else {
                return [this.restrictionType];
            }
        })();

        const ojpSDK = this.userTripService.createOJP_SDK_Instance(this.language);
        const request = ojpSDK.requests.LocationInformationRequest.initWithBBOX(bboxData, restrictionTypes, featuresLimit);

        if (request.payload.restrictions) {
            if (this.restrictionType === 'poi') {
                if (isOJPv2) {
                    // in OJP2 - POI queries are done with <PersonalMode>
                    const personalMode: OJP_Types.PersonalModesEnum | null = (() => {
                        const poiRestrictionTags = this.restrictionPOI?.tags ?? [];

                        if (poiRestrictionTags.includes('car_sharing')) {
                            return 'car';
                        }
                        if (poiRestrictionTags.includes('bicycle_rental')) {
                            return 'bicycle';
                        }
                        if (poiRestrictionTags.includes('escooter_rental')) {
                            return 'scooter';
                        }

                        return null;
                    })();

                    if (personalMode !== null) {
                        request.payload.restrictions.modes = {
                            ptMode: [],
                            personalMode: [personalMode],
                        };
                    }
                } else {
                    const poiTags = this.restrictionPOI?.tags ?? [];
                    if (poiTags.length > 0) {
                        request.payload.restrictions.pointOfInterestFilter = {
                            pointOfInterestCategory: [
                                {
                                    osmTag: [],
                                    pointOfInterestClassification: [],
                                }
                            ],
                        };

                        const isSharedMobility = this.restrictionPOI?.poiType === 'shared_mobility';
                        const poiOsmTagKey = isSharedMobility ? 'amenity' : 'POI';

                        const firstCategoryFilter = request.payload.restrictions.pointOfInterestFilter.pointOfInterestCategory[0];

                        poiTags.forEach(poiTagValue => {
                            firstCategoryFilter.osmTag.push({
                                tag: poiOsmTagKey,
                                value: poiTagValue,
                            })
                        });
                    }
                }
            }
        }
        
        const response = await request.fetchResponse(ojpSDK);
        if (this.mapRemoved) {
            return;
        }

        this.lastOJPRequest = request;

        const layerConfig = MAP_APP_MAP_LAYERS[this.layerKey];

        if (!response.ok) {
            console.log('ERROR - failed to bbox lookup locations for "' + bboxData.join(', ') + '"');
            console.log(response);
            return;
        }

        this.mapCurrentPlaces = {};
        const placesDiscarded: AnyPlace[] = [];
        const mapFeatures: Record<string, GeoJSON.Feature> = {};

        const placeResults = OJPHelpers.parseAnyPlaceResult(OJP_VERSION, response);

        placeResults.forEach((placeResult, idx) => {
            const place = PlaceBuilder.initWithPlaceResultSchema(OJP_VERSION, placeResult);
            if (place === null) {
                return;
            }

            const isSharedMobility = this.restrictionType === 'poi' && this.restrictionPOI?.poiType === 'shared_mobility';
            if (isSharedMobility) {
                const layerPoiType = layerConfig.LIR_POI_Type ?? null;
                if (layerPoiType === null) {
                    placesDiscarded.push(place);
                    return;
                }

                if (place.type === 'poi') {
                    const poi = place as Poi;
                    if (!layerPoiType.tags.includes(poi.category)) {
                        placesDiscarded.push(place);
                        return;
                    }
                }
            }

            const locationKey = place.geoPosition.asLatLngString();
            if (!(locationKey in mapFeatures)) {
                const feature: GeoJSON.Feature = {
                    type: 'Feature',
                    properties: {
                        // TODO - rename locations_idx to places_idx
                        locations_idx: [],
                    },
                    geometry: {
                        type: 'Point',
                        coordinates: place.geoPosition.asLngLat(),
                    }
                };

                mapFeatures[locationKey] = feature;
            }

            const feature = mapFeatures[locationKey] ?? null;
            if (feature === null || feature.properties === null) {
                return;
            }

            const locationsIdx: number[] = feature.properties['locations_idx'];
            locationsIdx.push(idx);

            this.mapCurrentPlaces[idx] = place;
        });

        if (DEBUG_LEVEL === 'DEBUG') {
            if (placesDiscarded.length > 0) {
                console.log('AppMapLayer.refreshFeatures -- discarded locations');
                console.log(placesDiscarded);
                console.log('layer config');
                console.log(layerConfig);
            }
        }

        const features = Object.values(mapFeatures);
        features.forEach(feature => {
            if (feature.properties === null) {
                return;
            }

            const locations_idx = feature.properties['locations_idx'] as number[];
            const featurePlaces: AnyPlace[] = [];
            locations_idx.forEach(idx => {
                const place = this.mapCurrentPlaces[idx] ?? null;
                if (place) {
                    featurePlaces.push(place);
                }
            })

            feature.properties['locations_idx'] = locations_idx.join(',');

            this.annotateFeatureFromLocations(feature, featurePlaces);
        });

        this.setSourceFeatures(features);
    }

    public removeAllFeatures() {
        const hasNoFeatures = this.features.length === 0;
        if (hasNoFeatures) {
            return;
        }
    
        this.setSourceFeatures([]);
    }

    private setSourceFeatures(features: GeoJSON.Feature[]) {
        this.features = features;
    
        const source = this.map.getSource(this.mapSourceID) as mapgl.GeoJSONSource;
        const featureCollection: GeoJSON.FeatureCollection = {
            'type': 'FeatureCollection',
            'features': features
        };
        
        source.setData(featureCollection);
    }

    protected annotateFeatureFromLocations(feature: GeoJSON.Feature, places: AnyPlace[]) {
        // extend / override
    }

    public handleMapClick(ev: mapgl.MapMouseEvent): boolean {
        if (!this.shouldLoadNewFeatures()) {
            return false;
        }

        const layersDataConfig = MAP_APP_MAP_LAYERS[this.layerKey];

        let clickLayerIDs = layersDataConfig.click_layer_ids ?? [];
        if (clickLayerIDs.length === 0) {
            return false;
        }
        if (clickLayerIDs === 'SAME_AS_LAYER_IDS') {
            clickLayerIDs = layersDataConfig.layer_ids ?? [this.layerKey];
        }

        const nearbyFeatures = MapHelpers.queryNearbyFeaturesByLayerIDs(this.map, ev.lngLat, clickLayerIDs);
        if (nearbyFeatures.length === 0) {
            return false;
        }
        const nearbyFeature = nearbyFeatures[0];
        if (nearbyFeature.feature.properties === null) {
            return false;
        }

        let locationsIdxS: string = nearbyFeature.feature.properties['locations_idx'] ?? '';
        locationsIdxS = locationsIdxS.trim();
        if (locationsIdxS === '') {
            return false;
        }

        // Use a map because the mapbox nearbyFeatures might be duplicated
        const mapPlaces: Record<number, AnyPlace> = [];
        
        const locationsIdx = locationsIdxS.split(',');
        locationsIdx.forEach(idxS => {
            const idx = parseInt(idxS, 10);
            const location = this.mapCurrentPlaces[idx] ?? null;
            if (location && !(idx in mapPlaces)) {
                mapPlaces[idx] = location;
            }
        });

        const locations = Object.values(mapPlaces);
        if (locations.length === 0) {
            return false;
        }

        this.showPopup(locations);
        return true;
    }

    private showPopup(places: AnyPlace[]) {
        const place = places[0];
        const locationLngLat = place.geoPosition.asLngLat();
    
        const popupHTML = this.computePopupHTML(places);
        if (popupHTML === null) {
            return;
        }
    
        const popupContainer = document.createElement('div');
        popupContainer.innerHTML = popupHTML;
    
        const popup = new mapgl.Popup({
            focusAfterOpen: false,
            maxWidth: '400px'
        });
    
        popupContainer.addEventListener('click', ev => {
            const btnEl = ev.target as HTMLButtonElement;
            const endpointType = btnEl.getAttribute('data-endpoint-type') as JourneyPointType;
            if (endpointType === null) {
                return;
            }

            this.userTripService.updateTripEndpoint(place, endpointType, 'MapPopupClick');
    
            popup.remove();
        });
    
        popup.setLngLat(locationLngLat)
            .setDOMContent(popupContainer)
            .addTo(this.map);
    }

    protected computePopupHTML(places: AnyPlace[]): string | null {
        if (places.length === 0) {
            return null;
        }

        const firstPlace = places[0];

        const popupWrapperDIV = document.getElementById('map-endpoint-picker-popup') as HTMLElement;
        if (popupWrapperDIV === null) {
            return null;
        }

        let popupHTML = popupWrapperDIV.innerHTML;
        popupHTML = popupHTML.replace('[GEO_RESTRICTION_TYPE]', this.restrictionType);
    
        const featureProperties = firstPlace.computeGeoJSON_Properties();
        
        const tableTRs: string[] = [];
        for (let key in featureProperties) {
            let value = featureProperties[key];
            if (typeof value === 'string') {
                const valueS = new String(value)
                if (valueS.startsWith('http')) {
                    value = '<a href="' + valueS + '" target="_blank">' + valueS + '</a>';
                }
            }
            
            const tableTR = '<tr><td>' + key + '</td><td>' + value + '</td></tr>';
            tableTRs.push(tableTR);
        }
    
        const tableHTML = '<table class="table">' + tableTRs.join('') + '</table>';
        popupHTML = popupHTML.replace('[GEOJSON_PROPERTIES_TABLE]', tableHTML);
    
        return popupHTML;
    }
}
