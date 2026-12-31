import { WeatherData, StationData, HourlyPoint } from "../types";

export const getWeatherForPoint = async (lat: number, lng: number, includeHourly = true): Promise<WeatherData> => {
  try {
    const hourlyParam = includeHourly ? '&hourly=temperature_2m,precipitation_probability,wind_speed_10m,wind_gusts_10m,weather_code&forecast_hours=4' : '';
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,rain,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation_probability,surface_pressure,visibility&daily=sunrise,sunset&timezone=auto&elevation=nan${hourlyParam}`;
    const res = await fetch(url);
    const data = await res.json();
    const current = data?.current || {};
    const topoElevation = typeof data?.elevation === 'number' ? data.elevation : 0;

    const hourly: HourlyPoint[] = [];
    if (includeHourly && data?.hourly?.time?.length) {
      for (let i = 1; i < Math.min(4, data.hourly.time.length); i++) {
        const rawT = String(data.hourly.time[i] || '');
        const hhmm = rawT.includes('T') ? rawT.split('T')[1].slice(0, 5) : `+${i}s`;
        hourly.push({
          timeLabel: hhmm,
          temp: typeof data.hourly.temperature_2m?.[i] === 'number' ? data.hourly.temperature_2m[i] : 0,
          rainProb: typeof data.hourly.precipitation_probability?.[i] === 'number' ? data.hourly.precipitation_probability[i] : 0,
          windSpeed: typeof data.hourly.wind_speed_10m?.[i] === 'number' ? data.hourly.wind_speed_10m[i] : 0,
          windGusts: typeof data.hourly.wind_gusts_10m?.[i] === 'number' ? data.hourly.wind_gusts_10m[i] : 0,
          weatherCode: typeof data.hourly.weather_code?.[i] === 'number' ? data.hourly.weather_code[i] : 0
        });
      }
    }

    return {
      lat, lng,
      temp: typeof current.temperature_2m === 'number' ? current.temperature_2m : 0,
      feelsLike: typeof current.apparent_temperature === 'number' ? current.apparent_temperature : 0,
      windSpeed: typeof current.wind_speed_10m === 'number' ? current.wind_speed_10m : 0,
      windGusts: typeof current.wind_gusts_10m === 'number' ? current.wind_gusts_10m : 0,
      windDirection: typeof current.wind_direction_10m === 'number' ? current.wind_direction_10m : 0,
      rain: typeof current.rain === 'number' ? current.rain : 0,
      rainProb: typeof current.precipitation_probability === 'number' ? current.precipitation_probability : 0,
      weatherCode: typeof current.weather_code === 'number' ? current.weather_code : 0,
      humidity: typeof current.relative_humidity_2m === 'number' ? current.relative_humidity_2m : 0,
      pressure: typeof current.surface_pressure === 'number' ? current.surface_pressure : 1013,
      visibility: typeof current.visibility === 'number' ? current.visibility : 10000,
      elevation: topoElevation,
      sunrise: data?.daily?.sunrise?.[0],
      sunset: data?.daily?.sunset?.[0],
      hourly
    };
  } catch {
    return { lat, lng, temp: 0, feelsLike: 0, rain: 0, rainProb: 0, windSpeed: 0, windGusts: 0, windDirection: 0, weatherCode: 0, humidity: 0, pressure: 1013, visibility: 10000, elevation: 0, hourly: [] };
  }
};

export const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`);
    if (!res.ok) return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const data = await res.json();
    const addr = data?.address || {};
    const district = addr.suburb || addr.neighbourhood || addr.district;
    const city = addr.city || addr.province || addr.state;
    if (district && city) return `${district}, ${city}`;
    if (city) return city;
    if (addr.town || addr.village) return addr.town || addr.village;
    return data?.display_name ? data.display_name.split(',')[0] : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
};

export const getNearbyStations = async (lat: number, lng: number): Promise<StationData[]> => {
  const offset = 0.22;
  const points = [
    { dir: "Kuzey", dLat: offset, dLng: 0 },
    { dir: "Güney", dLat: -offset, dLng: 0 },
    { dir: "Doğu", dLat: 0, dLng: offset },
    { dir: "Batı", dLat: 0, dLng: -offset },
  ];
  const stations: StationData[] = [];
  await Promise.all(points.map(async (p) => {
    const targetLat = lat + p.dLat;
    const targetLng = lng + p.dLng;
    try {
      const [weather, name] = await Promise.all([
        getWeatherForPoint(targetLat, targetLng, false),
        reverseGeocode(targetLat, targetLng)
      ]);
      stations.push({ name, direction: p.dir, lat: targetLat, lng: targetLng, temp: weather.temp, windSpeed: weather.windSpeed, windGusts: weather.windGusts, rainProb: weather.rainProb, weatherCode: weather.weatherCode });
    } catch {}
  }));
  return stations;
};
