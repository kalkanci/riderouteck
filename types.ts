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
  sunset?: string;
  sunrise?: string;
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
