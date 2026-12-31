import React, { useEffect, useRef, useState } from 'react';
import { Radar, Activity, X, Search, Route, AlertTriangle } from 'lucide-react';
import { StationData, EarthquakeData, RoutePlan } from './types';

const DEFAULT_COORDS = { lat: 40.978, lng: 27.5153 };

export default function RadarMapOverlay({
  isOpen, onClose, coords, weather, stations, earthquakes,
  showQuakes, onToggleQuakes, routePlan, onPlanRoute, onClearRoute, isPlanningRoute
}: any) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);
  const [destInput, setDestInput] = useState("");
  const [routeError, setRouteError] = useState("");

  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    const centerLat = coords?.lat || DEFAULT_COORDS.lat;
    const centerLng = coords?.lng || DEFAULT_COORDS.lng;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, { center: [centerLat, centerLng], zoom: 10, zoomControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { attribution: '&copy; OpenStreetMap &copy; CARTO', maxZoom: 18 }).addTo(map);
      mapInstanceRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);
    }

    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    group.clearLayers();

    L.circle([centerLat, centerLng], { radius: 50000, color: '#06b6d4', weight: 1.5, dashArray: '6 6', fillColor: '#06b6d4', fillOpacity: 0.05 }).addTo(group);
    L.circleMarker([centerLat, centerLng], { radius: 8, fillColor: '#22d3ee', color: '#ffffff', weight: 2, fillOpacity: 1 })
      .bindPopup(`<strong>Mevcut Konum</strong><br/>${weather ? `${Math.round(weather.temp)}°C · Yağış %${weather.rainProb} · Rüzgar ${Math.round(weather.windSpeed)} km/s` : 'Veri bekleniyor'}`)
      .addTo(group);

    stations.forEach((s: StationData) => {
      L.circleMarker([s.lat, s.lng], { radius: 9, fillColor: s.rainProb > 30 ? '#38bdf8' : '#34d399', color: '#09090b', weight: 2, fillOpacity: 0.85 })
        .bindPopup(`<strong>${s.direction} — ${s.name}</strong><br/>Sıcaklık: ${Math.round(s.temp)}°C<br/>Yağış: %${s.rainProb}<br/>Rüzgar: ${Math.round(s.windSpeed)} km/s`)
        .addTo(group);
    });

    if (showQuakes && earthquakes.length > 0) {
      earthquakes.forEach((q: EarthquakeData) => {
        L.circleMarker([q.lat, q.lng], { radius: Math.max(5, q.mag * 3), fillColor: q.mag >= 4 ? '#f43f5e' : '#f59e0b', color: '#ffffff', weight: 1, fillOpacity: 0.65 })
          .bindPopup(`<strong>M${q.mag.toFixed(1)} Deprem</strong><br/>${q.title}<br/>Derinlik: ${q.depth} km<br/>${q.date}`)
          .addTo(group);
      });
    }

    if (routePlan && routePlan.coordinates?.length > 1) {
      const poly = L.polyline(routePlan.coordinates, { color: '#22d3ee', weight: 4, opacity: 0.9 }).addTo(group);
      routePlan.weatherSegments.forEach((seg: any) => {
        const segColor = seg.rainProb > 40 ? '#f43f5e' : seg.windSpeed > 25 ? '#f59e0b' : '#10b981';
        L.circleMarker([seg.lat, seg.lng], { radius: 7, fillColor: segColor, color: '#ffffff', weight: 2, fillOpacity: 1 })
          .bindPopup(`<strong>${seg.label}</strong><br/>${Math.round(seg.temp)}°C · Yağış %${seg.rainProb}<br/>Rüzgar: ${Math.round(seg.windSpeed)} km/s`)
          .addTo(group);
      });
      map.fitBounds(poly.getBounds(), { padding: [40, 40] });
    } else {
      map.setView([centerLat, centerLng], 10);
    }
    setTimeout(() => map.invalidateSize(), 120);
  }, [isOpen, coords, weather, stations, earthquakes, showQuakes, routePlan]);

  useEffect(() => {
    if (!isOpen && mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destInput.trim()) return;
    setRouteError("");
    const ok = await onPlanRoute(destInput.trim());
    if (!ok) setRouteError("Hedef veya rota bulunamadı. Şehir/ilçe adıyla deneyin.");
  };

  return (
    <div className="fixed inset-0 z-[95] bg-[#050505] text-white flex flex-col">
      <div className="p-4 pt-[max(1rem,env(safe-area-inset-top))] bg-[#111114] border-b border-white/10 flex flex-col gap-3 shrink-0 z-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radar size={18} className="text-cyan-400" />
            <span className="text-sm font-bold tracking-wide">RADAR & ROTA HARİTASI</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onToggleQuakes} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${showQuakes ? 'bg-rose-500/20 border-rose-500/60 text-rose-300' : 'bg-white/5 border-white/10 text-white/60'}`}>
              <Activity size={13} />
              <span>Deprem</span>
            </button>
            <button onClick={onClose} className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20"><X size={18} /></button>
          </div>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input type="text" value={destInput} onChange={(e) => setDestInput(e.target.value)} placeholder="Rota planla (örn. Çanakkale, Şarköy)..." className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-cyan-400" />
          </div>
          <button type="submit" disabled={isPlanningRoute} className="px-4 py-2 rounded-xl bg-cyan-500 text-black text-xs font-bold hover:bg-cyan-400 disabled:opacity-50 shrink-0">{isPlanningRoute ? '...' : 'Rota'}</button>
          {routePlan && <button type="button" onClick={() => { onClearRoute(); setDestInput(""); setRouteError(""); }} className="px-3 py-2 rounded-xl bg-white/10 text-white/80 text-xs font-bold">Temizle</button>}
        </form>
        {routeError && <div className="text-[11px] text-rose-400">{routeError}</div>}
      </div>
      <div className="flex-1 relative">
        <div ref={mapContainerRef} className="w-full h-full z-10" />
        {routePlan && (
          <div className="absolute bottom-4 left-4 right-4 z-[400] bg-[#111114]/95 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <Route size={16} className="text-cyan-400 shrink-0" />
                <span className="text-xs font-bold truncate">{routePlan.destinationName}</span>
              </div>
              <span className="text-xs font-bold text-cyan-300 shrink-0 ml-2">{routePlan.distanceKm.toFixed(1)} km · {routePlan.durationMin} dk</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {routePlan.weatherSegments.map((seg: any, i: number) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-2 flex flex-col">
                  <span className="text-[9px] text-white/50 font-bold uppercase">{seg.label}</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-sm font-bold">{Math.round(seg.temp)}°</span>
                    <span className={`text-[10px] font-bold ${seg.rainProb > 30 ? 'text-cyan-400' : 'text-emerald-400'}`}>%{seg.rainProb}</span>
                  </div>
                  <span className="text-[9px] text-white/40 mt-0.5">{Math.round(seg.windSpeed)} km/s</span>
                </div>
              ))}
            </div>
            {routePlan.roughRoadCount > 0 && (
              <div className="mt-2 flex items-center gap-2 text-[11px] text-amber-300 bg-amber-950/60 border border-amber-500/40 rounded-xl px-2.5 py-1.5">
                <AlertTriangle size={13} className="shrink-0" />
                <span>Rota bölgesinde {routePlan.roughRoadCount} bozuk/stabilize yol segmenti tespit edildi.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
