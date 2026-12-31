import { WeatherData, StationData, EarthquakeData, RoutePlan, RouteWeatherSegment } from "../types";

export const getWeatherForPoint = async (lat: number, lng: number): Promise<WeatherData> => {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,rain,weather_code,wind_speed_10m,wind_direction_10m,precipitation_probability,surface_pressure,visibility&elevation=nan`;
    const res = await fetch(url);
    const data = await res.json();
    const current = data?.current || {};
    const topoElevation = typeof data?.elevation === 'number' ? data.elevation : 0;
    return {
      lat, lng,
      temp: typeof current.temperature_2m === 'number' ? current.temperature_2m : 0,
      feelsLike: typeof current.apparent_temperature === 'number' ? current.apparent_temperature : 0,
      windSpeed: typeof current.wind_speed_10m === 'number' ? current.wind_speed_10m : 0,
      windDirection: typeof current.wind_direction_10m === 'number' ? current.wind_direction_10m : 0,
      rain: typeof current.rain === 'number' ? current.rain : 0,
      rainProb: typeof current.precipitation_probability === 'number' ? current.precipitation_probability : 0,
      weatherCode: typeof current.weather_code === 'number' ? current.weather_code : 0,
      humidity: typeof current.relative_humidity_2m === 'number' ? current.relative_humidity_2m : 0,
      pressure: typeof current.surface_pressure === 'number' ? current.surface_pressure : 1013,
      visibility: typeof current.visibility === 'number' ? current.visibility : 10000,
      elevation: topoElevation
    };
  } catch (e) {
    return { lat, lng, temp: 0, feelsLike: 0, rain: 0, rainProb: 0, windSpeed: 0, windDirection: 0, weatherCode: 0, humidity: 0, pressure: 1013, visibility: 10000, elevation: 0 };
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
        getWeatherForPoint(targetLat, targetLng),
        reverseGeocode(targetLat, targetLng)
      ]);
      stations.push({ name, direction: p.dir, lat: targetLat, lng: targetLng, temp: weather.temp, windSpeed: weather.windSpeed, rainProb: weather.rainProb, weatherCode: weather.weatherCode });
    } catch {}
  }));
  return stations;
};

export const getRecentEarthquakes = async (): Promise<EarthquakeData[]> => {
  try {
    const res = await fetch('https://deprem-api.vercel.app/');
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json) ? json : (Array.isArray(json?.result) ? json.result : []);
    return list.slice(0, 20).map((item: any, idx: number) => {
      const lat = parseFloat(item.lat ?? item.latitude ?? item.geojson?.coordinates?.[1]);
      const lng = parseFloat(item.lng ?? item.longitude ?? item.geojson?.coordinates?.[0]);
      const mag = parseFloat(item.mag ?? item.magnitude ?? item.ml ?? 0);
      const depth = parseFloat(item.depth ?? 0);
      return {
        id: String(item.earthquake_id || item._id || idx),
        title: String(item.title || item.location || 'Bilinmeyen Konum'),
        mag: isNaN(mag) ? 0 : mag,
        depth: isNaN(depth) ? 0 : depth,
        date: String(item.date || item.date_time || ''),
        lat, lng
      };
    }).filter((q: EarthquakeData) => !isNaN(q.lat) && !isNaN(q.lng));
  } catch {
    return [];
  }
};

export const searchPlaceTR = async (query: string): Promise<{ name: string; lat: number; lng: number } | null> => {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=tr&limit=1`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;
    return { name: data[0].display_name.split(',').slice(0, 2).join(', '), lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  } catch {
    return null;
  }
};

const fetchRoughRoadCount = async (coords: [number, number][]): Promise<number> => {
  if (coords.length < 2) return 0;
  try {
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    for (const [lat, lng] of coords) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
    if (maxLat - minLat > 1.5 || maxLng - minLng > 1.5) return 0;
    const query = `[out:json][timeout:6];way["highway"]["surface"~"gravel|unpaved|dirt|ground|cobblestone|pebblestone"](${minLat.toFixed(4)},${minLng.toFixed(4)},${maxLat.toFixed(4)},${maxLng.toFixed(4)});out count;`;
    const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: query });
    if (!res.ok) return 0;
    const data = await res.json();
    const total = parseInt(data?.elements?.[0]?.tags?.total || '0', 10);
    return isNaN(total) ? 0 : total;
  } catch {
    return 0;
  }
};

export const planRouteWithWeather = async (startLat: number, startLng: number, destQuery: string): Promise<RoutePlan | null> => {
  const dest = await searchPlaceTR(destQuery);
  if (!dest) return null;
  try {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`);
    if (!res.ok) return null;
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route || !route.geometry?.coordinates) return null;
    const coordinates: [number, number][] = route.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
    const distanceKm = route.distance / 1000;
    const durationMin = Math.round(route.duration / 60);
    const indices = [Math.floor(coordinates.length * 0.25), Math.floor(coordinates.length * 0.5), coordinates.length - 1];
    const labels = ["Rota %25", "Orta Nokta", "Varış"];
    const [weatherSegments, roughRoadCount] = await Promise.all([
      Promise.all(indices.map(async (idx, i): Promise<RouteWeatherSegment> => {
        const [lat, lng] = coordinates[Math.min(idx, coordinates.length - 1)];
        const w = await getWeatherForPoint(lat, lng);
        return { label: labels[i], lat, lng, temp: w.temp, rainProb: w.rainProb, windSpeed: w.windSpeed, weatherCode: w.weatherCode };
      })),
      fetchRoughRoadCount(coordinates)
    ]);
    return { destinationName: dest.name, destinationLat: dest.lat, destinationLng: dest.lng, distanceKm, durationMin, coordinates, weatherSegments, roughRoadCount };
  } catch {
    return null;
  }
};
