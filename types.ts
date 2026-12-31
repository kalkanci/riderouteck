export interface HourlyPoint {
  timeLabel: string;
  temp: number;
  rainProb: number;
  windSpeed: number;
  windGusts: number;
  weatherCode: number;
}

export interface WeatherData {
  lat: number;
  lng: number;
  temp: number;
  feelsLike: number;
  windSpeed: number;
  windGusts: number;
  windDirection: number;
  rain: number;
  rainProb: number;
  weatherCode: number;
  humidity: number;
  pressure: number;
  visibility: number;
  elevation: number;
  sunset?: string;
  sunrise?: string;
  hourly?: HourlyPoint[];
}

export interface StationData {
  name: string;
  direction: string;
  lat: number;
  lng: number;
  temp: number;
  windSpeed: number;
  windGusts: number;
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

export interface ParkedSpot {
  lat: number;
  lng: number;
  locationName: string;
  timestamp: number;
  autoSaved: boolean;
}

export interface RouteRecord {
  id: string;
  startTime: number;
  endTime: number;
  durationMin: number;
  distanceKm: number;
  maxSpeed: number;
  avgSpeed: number;
  maxLean: number;
  bestCornerGrade?: 'S' | 'A' | 'B';
  bestCornerLean?: number;
  startLocation: string;
  endLocation: string;
  waypoints: string[];
}
export interface MaintenanceData {
  totalKm: number;
  lastChainKm: number;
  chainIntervalKm: number;
  lastOilKm: number;
  oilIntervalKm: number;
}
