export interface WeatherData {
  lat: number;
  lng: number;
  temp: number;
  feelsLike: number;
  windSpeed: number;
  windDirection: number;
  rain: number;
  rainProb: number;
  weatherCode: number;
  humidity: number;
  pressure: number;
  visibility: number;
  elevation: number;
}

export interface StationData {
  name: string;
  direction: string;
  lat: number;
  lng: number;
  temp: number;
  windSpeed: number;
  rainProb: number;
  weatherCode: number;
}

export interface CoPilotAnalysis {
  status: 'safe' | 'caution' | 'danger';
  message: string;
  roadCondition: string;
  color: string;
}

export interface SafetyAlert {
  id: string;
  level: 'danger' | 'warning' | 'info';
  title: string;
  detail: string;
  borderClass: string;
  bgClass: string;
  textClass: string;
}

export interface RadioStation {
  id: string;
  name: string;
  category: string;
  streamUrl: string;
  color: string;
}

export interface EarthquakeData {
  id: string;
  title: string;
  mag: number;
  depth: number;
  date: string;
  lat: number;
  lng: number;
}

export interface RouteWeatherSegment {
  label: string;
  lat: number;
  lng: number;
  temp: number;
  rainProb: number;
  windSpeed: number;
  weatherCode: number;
}

export interface RoutePlan {
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][];
  weatherSegments: RouteWeatherSegment[];
  roughRoadCount: number;
}
