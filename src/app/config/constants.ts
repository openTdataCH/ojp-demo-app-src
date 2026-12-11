import { RasterLayerType } from '../shared/types/_all';

import * as OJP_Types from 'ojp-shared-types';
import * as OJP from 'ojp-sdk';

import { POI_Restriction, RestrictionPoiOSMTag } from '../shared/models/place/poi';

type DEBUG_LEVEL_Type = 'DEBUG' | 'PROD'
export const DEBUG_LEVEL: DEBUG_LEVEL_Type = (() => {
  const isBrowser = typeof window !== 'undefined' && typeof window.document !== 'undefined';
  if (!isBrowser) {
      return 'PROD';
  }

  if (window.location.hostname.includes('github.io')) {
      return 'PROD';
  }

  return 'DEBUG';
})();

const queryParams = new URLSearchParams(document.location.search);

export const OJP_VERSION: OJP.OJP_VERSION = (() => {
  const userVersion = queryParams.get('v');
  if (userVersion === '1') {
    return '1.0';
  }

  return '2.0';
})();

export const FLAG_USE_2nd_SHAPE_PROVIDER = (() => {
  const shapeFlagValue = queryParams.get('shapes');
  const hasFlagEnabled = shapeFlagValue === 'yes';
  return hasFlagEnabled;
})();

export const FLAG_NEW_ISSUE_FLOW = queryParams.get('new-issue-flow') === 'yes';

export type APP_STAGE = 'PROD' | 'INT' | 'TEST' | 'DEV'
  | 'V2-PROD' | 'V2-INT' | 'V2-TEST' | 'V2-DEV'
  | 'GR TEST'| 'PROD-LB' | 'OJP-SI' | 'NOVA-INT';

const isOJPv2 = OJP_VERSION === '2.0';
export const DEFAULT_APP_STAGE: APP_STAGE = isOJPv2 ? 'V2-PROD' : 'PROD';

export const APP_STAGEs: APP_STAGE[] = (() => {
  let stages: APP_STAGE[] = [];

  if (isOJPv2) {
    stages = ['V2-PROD', 'V2-INT', 'V2-TEST', 'V2-DEV'];
  } else {
    stages = ['PROD', 'INT', 'TEST', 'DEV'];
    if (DEBUG_LEVEL === 'DEBUG') {
      stages.push('OJP-SI');
    }
  }

  return stages;
})();

export const REQUESTOR_REF = 'OJP_DemoApp_OJP' + OJP_VERSION;

export interface AppMapLayerOptions {
  LIR_Restriction_Type: OJP_Types.PlaceTypeEnum
  LIR_POI_Type?: POI_Restriction | null
  minZoom: number
  layer_ids?: string[] | null,
  click_layer_ids?: string[] | 'SAME_AS_LAYER_IDS' | null
};

export const MAP_APP_MAP_LAYERS: Record<string, AppMapLayerOptions> = {
  'stops': {
    LIR_Restriction_Type: 'stop',
    minZoom: 10,
    layer_ids: [
      'stops-circle',
      'stops-label',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'addresses': {
    LIR_Restriction_Type: 'address',
    minZoom: 17,
    layer_ids: [
      'address-circle',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'topographic_places': {
    LIR_Restriction_Type: 'topographicPlace',
    minZoom: 12,
    layer_ids: [
      'topographic-place-circle',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'sharing_cars': {
    LIR_Restriction_Type: 'poi',
    LIR_POI_Type: {
      poiType: 'shared_mobility',
      tags: ['car_sharing']
    },
    minZoom: 12,
    layer_ids: [
      'car-rental-icon',
      'car-rental-text-number',
      'car-rental-text-provider',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'sharing_bicycles': {
    LIR_Restriction_Type: 'poi',
    LIR_POI_Type: {
      poiType: 'shared_mobility',
      tags: ['bicycle_rental']
    },
    minZoom: 14,
    layer_ids: [
      'bike-icon',
      'bike-text-number',
      'bike-text-provider',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'sharing_scooters': {
    LIR_Restriction_Type: 'poi',
    LIR_POI_Type: {
      poiType: 'shared_mobility',
      tags: ['escooter_rental']
    },
    minZoom: 14,
    layer_ids: [
      'scooter-icon',
      'scooter-text-number',
      'scooter-text-provider',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'charging_stations': {
    LIR_Restriction_Type: 'poi',
    LIR_POI_Type: {
      poiType: 'shared_mobility',
      tags: ['charging_station']
    },
    minZoom: 12,
    layer_ids: [
      'charging-station-icon',
      'charging-station-text-number',
      'charging-station-text-provider',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'sbb_services': {
    LIR_Restriction_Type: 'poi',
    LIR_POI_Type: {
      poiType: 'shared_mobility',
      tags: ['sbb_services']
    },
    minZoom: 12,
    layer_ids: [
      'charging-station-icon',
      'charging-station-text-number',
      'charging-station-text-provider',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'pois_other': {
    LIR_Restriction_Type: 'poi',
    LIR_POI_Type: {
      poiType: 'shared_mobility',
      tags: ['other']
    },
    minZoom: 12,
    layer_ids: [
      'charging-station-icon',
      'charging-station-text-number',
      'charging-station-text-provider',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
  'pois-ALL': {
    LIR_Restriction_Type: 'poi',
    LIR_POI_Type: {
      poiType: 'poi',
      tags: ['service', 'shopping', 'leisure', 'catering', 'public', 'parkride', 'accommodation']
    },
    minZoom: 16,
    layer_ids: [
      'poi-all',
    ],
    click_layer_ids: 'SAME_AS_LAYER_IDS',
  },
}

interface MapLegendLayer {
  layerKey: string;
  caption: string;
  checkedByDefault?: boolean;
  debugOnly?: boolean;
}

export const MAP_LEGEND_LAYERS: {
  ojp: MapLegendLayer[];
  sharedMobility: MapLegendLayer[];
  otherPois: {
    layerKey: string;
    caption: string;
    categories: { tag: RestrictionPoiOSMTag; caption: string }[];
  };
} = {
  ojp: [
    { layerKey: 'stops', caption: 'Stops', checkedByDefault: true },
    { layerKey: 'addresses', caption: 'Addresses' },
    { layerKey: 'topographic_places', caption: 'Topographic Places', debugOnly: true },
  ],
  sharedMobility: [
    { layerKey: 'sharing_cars', caption: 'Shared Cars' },
    { layerKey: 'sharing_bicycles', caption: 'Shared Bicycles' },
    { layerKey: 'sharing_scooters', caption: 'Shared Scooters' },
    { layerKey: 'charging_stations', caption: 'Charging Stations' },
  ],
  otherPois: {
    layerKey: 'pois-ALL',
    caption: 'Other POIs',
    categories: [
      { tag: 'service', caption: 'Service' },
      { tag: 'shopping', caption: 'Shopping' },
      { tag: 'leisure', caption: 'Leisure' },
      { tag: 'catering', caption: 'Catering' },
      { tag: 'public', caption: 'Public' },
      { tag: 'parkride', caption: 'Parkride' },
      { tag: 'accommodation', caption: 'Accommodation' },
      { tag: 'sbb_services', caption: 'SBB Services' },
      { tag: 'other', caption: 'Other' },
    ],
  },
};

export const MAP_RASTER_LAYERS: RasterLayerType[] = [
  {
    id: 'raster-swisstopo-imagery',
    caption: 'Aerial',
    tileURLs: [
      'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg',
    ],
    minZoom: 0,
    maxZoom: 19,
    rasterOpacity: 1.0,
    beforeLayerId: 'slot_before_first_labels',
  },
  {
    id: 'raster-swisstopo-pixelkarte',
    caption: 'Swisstopo',
    tileURLs: [
      'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg',
    ],
    rasterOpacity: 0.5,
    minZoom: 0,
    maxZoom: 19,
  },
  {
    id: 'raster-osm',
    caption: 'OSM',
    tileURLs: [
      'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
      'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
      'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
    ],
    rasterOpacity: 0.9,
    minZoom: 0,
    maxZoom: 19,
  },
];

export const MAP_HIDDEN_BASE_LAYER_IDS = [
  'railstation_point',
  'poi_journey_3',
  'poi_journey_4',
  
  'railstation_21_gen',
  'railstation_12_22_gen',

  'railstation_1x',
  'railstation_2x',
  'railstation_3x',
  'station_1x_skilift_osm',
  'station_1x_bus',
  'station_1x_gondola',
  'station_1x_ship_gen',
  'station_1x_div',
  'station_2x_div',
];

export const TRIP_REQUEST_DEFAULT_NUMBER_OF_RESULTS = 5;

export const EMPTY_HTTPConfig: OJP.HTTPConfig = {
  url: 'na-URL',
  authToken: null
};
