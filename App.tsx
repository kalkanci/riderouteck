import React, { useState, useEffect, useRef } from 'react';
import {
  CloudRain, Sun, Cloud, CloudFog, Snowflake, Navigation, Umbrella,
  Download, X, Battery, Shield, ShieldAlert, ShieldCheck, Bluetooth, Headphones,
  Glasses, Map as MapIcon, Play, Pause, SkipForward, ArrowUp, ArrowDown,
  Radio, Droplets, Navigation2, Scan, AlertTriangle, Mountain, Gauge, Flame
} from 'lucide-react';
import {
  WeatherData, CoPilotAnalysis, StationData, RadioStation,
  SafetyAlert, EarthquakeData, RoutePlan
} from './types';
import {
  getWeatherForPoint, reverseGeocode, getNearbyStations,
  getRecentEarthquakes, planRouteWithWeather
} from './services/api';
import RadarMapOverlay from './RadarMapOverlay';

const DEFAULT_COORDS = { lat: 40.978, lng: 27.5153 };

const RADIO_STATIONS: RadioStation[] = [
  { id: '1', name: 'Power FM', category: 'Yabancı Pop', streamUrl: 'https://listen.powerapp.com.tr/powerfm/mpeg/icecast.audio', color: 'bg-red-600' },
  { id: '2', name: 'Power Türk', category: 'Türkçe Pop', streamUrl: 'https://listen.powerapp.com.tr/powerturk/mpeg/icecast.audio', color: 'bg-red-700' },
  { id: '8', name: 'Number 1', category: 'Hit', streamUrl: 'https://n10101m.mediatriple.net/numberoneturk', color: 'bg-blue-500' },
];

const toRad = (deg: number) => deg * Math.PI / 180;
const toDeg = (rad: number) => rad * 180 / Math.PI;

const calculateDestination = (lat: number, lng: number, bearing: number, distanceKm = 10) => {
  const R = 6371, radDist = distanceKm / R, radLat = toRad(lat), radLng = toRad(lng), radBearing = toRad(bearing);
  const newLat = Math.asin(Math.sin(radLat) * Math.cos(radDist) + Math.cos(radLat) * Math.sin(radDist) * Math.cos(radBearing));
  const newLng = radLng + Math.atan2(Math.sin(radBearing) * Math.sin(radDist) * Math.cos(radLat), Math.cos(radDist) - Math.sin(radLat) * Math.sin(newLat));
  return { lat: toDeg(newLat), lng: toDeg(newLng) };
};

const calculateApparentWind = (bikeSpeedKmh: number, bikeHeading: number, windSpeedKmh: number, windDirectionFrom: number) => {
  if (bikeSpeedKmh < 2) return Math.round(windSpeedKmh);
  const iRad = toRad(bikeHeading + 180), tRad = toRad(windDirectionFrom + 180);
  const rx = bikeSpeedKmh * Math.sin(iRad) + windSpeedKmh * Math.sin(tRad);
  const ry = bikeSpeedKmh * Math.cos(iRad) + windSpeedKmh * Math.cos(tRad);
  return Math.round(Math.sqrt(rx * rx + ry * ry));
};

const calculateWindChill = (tempC: number, apparentWindKmh: number) => {
  if (tempC > 25) return Math.round(tempC);
  const vPow = Math.pow(Math.max(apparentWindKmh, 5), 0.16);
  return Math.round(13.12 + 0.6215 * tempC - 11.37 * vPow + 0.3965 * tempC * vPow);
};

const getWeatherIcon = (code: number, size = 28) => {
  if (code === 0) return <Sun size={size} className="text-amber-500 drop-shadow-[0_0_15px_rgba(245,158,11,0.8)]" />;
  if (code <= 3) return <Cloud size={size} className="text-slate-400" />;
  if (code <= 48) return <CloudFog size={size} className="text-slate-500" />;
  if (code <= 67) return <CloudRain size={size} className="text-cyan-500 drop-shadow-[0_0_15px_rgba(6,182,212,0.8)]" />;
  if (code <= 77) return <Snowflake size={size} className="text-white" />;
  return <CloudRain size={size} className="text-indigo-400" />;
};

const analyzeConditions = (weather: WeatherData | null): CoPilotAnalysis => {
  if (!weather) return { status: 'caution', message: "GPS & Hava Verisi Bekleniyor...", roadCondition: "Bilinmiyor", color: "text-slate-400" };
  let score = 10;
  const msgs: string[] = [];
  if (weather.rainProb > 60 || weather.rain > 1.0) { score -= 5; msgs.push("Zemin Islak"); }
  else if (weather.rainProb > 35) { score -= 2; msgs.push("Yağmur İhtimali"); }
  if (weather.windSpeed > 40) { score -= 4; msgs.push("Şiddetli Yan Rüzgar"); }
  else if (weather.windSpeed > 25) { score -= 2; msgs.push("Rüzgarlı"); }
  if (weather.temp < 4) { score -= 4; msgs.push("Gizli Buzlanma Riski"); }
  else if (weather.temp > 32) { score -= 1; msgs.push("Yüksek Sıcaklık / Kaygan Asfalt"); }
  if (score >= 9) return { status: 'safe', message: "Yol Açık, Keyfini Çıkar.", roadCondition: "Zemin Mükemmel", color: "text-emerald-500" };
  if (score >= 5) return { status: 'caution', message: msgs.join(", "), roadCondition: "Dikkatli Sür", color: "text-amber-500" };
  return { status: 'danger', message: msgs.join(" ve ") || "Tehlikeli Koşullar", roadCondition: "Yavaşla", color: "text-rose-500" };
};

const buildSafetyAlerts = (weather: WeatherData | null, aheadWeather: WeatherData | null, apparentWind: number): SafetyAlert[] => {
  const alerts: SafetyAlert[] = [];
  if (!weather) return alerts;
  if (weather.temp < 4) alerts.push({ id: 'ice', level: 'danger', title: `GİZLİ BUZLANMA RİSKİ (${Math.round(weather.temp)}°C)`, detail: 'Viyadük ve gölge virajlarda tutuş düşebilir.', borderClass: 'border-sky-400/60', bgClass: 'bg-sky-950/70', textClass: 'text-sky-200' });
  if (weather.rainProb > 40 || weather.rain > 0.3) alerts.push({ id: 'rain', level: 'warning', title: `KAYGAN ZEMİN RİSKİ (%${weather.rainProb})`, detail: 'Fren mesafesini artırın, şerit boyalarından kaçının.', borderClass: 'border-cyan-500/60', bgClass: 'bg-cyan-950/70', textClass: 'text-cyan-200' });
  if (aheadWeather && aheadWeather.rainProb > 40 && weather.rainProb <= 20) alerts.push({ id: 'ahead-rain', level: 'danger', title: `10 KM İLERİDE YAĞIŞ (%${aheadWeather.rainProb})`, detail: 'Rota üzerinde yağışlı bölge tespit edildi.', borderClass: 'border-rose-500/60', bgClass: 'bg-rose-950/70', textClass: 'text-rose-200' });
  if (weather.windSpeed > 25 || apparentWind > 50) alerts.push({ id: 'wind', level: 'warning', title: `ŞİDDETLİ RÜZGAR (${Math.round(weather.windSpeed)} KM/S)`, detail: `Hissedilen rüzgar direnci ${apparentWind} km/s.`, borderClass: 'border-amber-500/60', bgClass: 'bg-amber-950/70', textClass: 'text-amber-200' });
  if (weather.temp > 32) alerts.push({ id: 'heat', level: 'info', title: `YÜKSEK SICAKLIK (${Math.round(weather.temp)}°C)`, detail: 'Sıcak asfalt lastik tutuşunu azaltabilir.', borderClass: 'border-orange-500/60', bgClass: 'bg-orange-950/70', textClass: 'text-orange-200' });
  return alerts;
};

const WindRadar = ({ apparentWind, windDirection, bikeHeading, windChill }: any) => {
  const relativeWindAngle = ((windDirection - bikeHeading + 180) % 360 + 360) % 360;
  const impactText = (relativeWindAngle >= 315 || relativeWindAngle < 45) ? "ÖNDEN ESİYOR" : relativeWindAngle < 135 ? "SAĞDAN ESİYOR" : relativeWindAngle < 225 ? "ARKADAN ESİYOR" : "SOLDAN ESİYOR";
  const colorClass = apparentWind < 15 ? "text-emerald-400" : apparentWind < 30 ? "text-amber-400" : "text-rose-500";
  const isHighWind = apparentWind > 25;

  return (
    <div className="relative flex flex-col items-center justify-between w-full h-full p-2.5 overflow-hidden">
      <div className="w-full flex justify-center shrink-0 z-20">
        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-black/60 border ${isHighWind ? 'border-rose-500/50 text-rose-400' : 'border-white/10 text-white/70'}`}>
          {impactText}
        </span>
      </div>
      <div className="flex-1 w-full relative flex items-center justify-center my-0.5">
        <div className="w-12 h-12 rounded-full border border-white/10 relative flex items-center justify-center">
          <div className="p-1.5 bg-[#18181b] rounded-full border border-white/20 z-10">
            <Navigation2 size={16} className="text-white fill-white stroke-[2.5px]" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center transition-transform duration-700 ease-out" style={{ transform: `rotate(${relativeWindAngle}deg)` }}>
            <div className="absolute -top-2 flex flex-col items-center">
              <div className={`w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[9px] ${isHighWind ? 'border-t-rose-500 animate-pulse' : 'border-t-cyan-400'}`}></div>
            </div>
          </div>
        </div>
      </div>
      <div className="w-full flex justify-between items-end z-20 shrink-0 px-0.5">
        <div className="flex flex-col items-start">
          <div className={`text-2xl font-bold leading-none tabular-nums tracking-tighter ${colorClass}`}>{apparentWind}</div>
          <div className="text-[8px] font-bold text-white/40 uppercase tracking-wider mt-0.5">KM/S RÜZGAR</div>
        </div>
        <div className="flex flex-col items-end">
          <div className={`text-lg font-bold leading-none tabular-nums ${windChill < 10 ? 'text-cyan-300' : 'text-white'}`}>{Math.round(windChill)}°</div>
          <div className="text-[8px] font-bold text-white/40 uppercase tracking-wider mt-0.5">HİSSEDİLEN</div>
        </div>
      </div>
    </div>
  );
};

const CompactRadioPlayer = ({ station, isPlaying, onToggle, onExpand }: any) => (
  <div onClick={onExpand} className="mx-5 mt-1 mb-1 bg-[#18181b]/80 backdrop-blur-md rounded-2xl p-2 flex items-center gap-3 border border-white/10 active:scale-95 transition-all shadow-lg cursor-pointer">
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${station ? station.color : 'bg-white/5'}`}><Radio size={16} className="text-white" /></div>
    <div className="flex-1 min-w-0 flex flex-col justify-center">
      <div className="text-xs font-bold text-white truncate">{station ? station.name : "Radyo Kapalı"}</div>
      <div className="text-[10px] text-white/50 truncate flex items-center gap-1">
        {station && isPlaying && <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>}
        {station ? (isPlaying ? "Çalıyor..." : "Duraklatıldı") : "Bir istasyon seçin"}
      </div>
    </div>
    {station ? (
      <button onClick={(e) => { e.stopPropagation(); onToggle(); }} className="w-8 h-8 bg-white text-black rounded-full flex items-center justify-center">
        {isPlaying ? <Pause size={14} fill="black" /> : <Play size={14} fill="black" className="ml-0.5" />}
      </button>
    ) : <div className="mr-2 text-white/20"><SkipForward size={15} /></div>}
  </div>
);

const VisorOverlay = ({ windChill, apparentWind, rainProb, onClose, windDir, speed, topAlert }: any) => {
  const borderGlow = topAlert ? (topAlert.id === 'ice' ? 'ring-4 ring-inset ring-sky-400/80' : (topAlert.id === 'rain' || topAlert.id === 'ahead-rain') ? 'ring-4 ring-inset ring-cyan-400/80' : 'ring-4 ring-inset ring-amber-500/80') : '';
  return (
    <div className={`fixed inset-0 z-[100] bg-black text-white flex flex-col items-center justify-between p-6 sm:p-8 font-mono select-none ${borderGlow}`}>
      <div className="w-full flex justify-between items-start z-50">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/50">VİZÖR MODU</span>
          <div className="flex items-center gap-2 mt-1"><span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span><span className="text-xs font-bold text-white/80">CANLI</span></div>
        </div>
        {topAlert && <div className={`px-3 py-1 rounded-full border text-[10px] font-bold tracking-wider ${topAlert.bgClass} ${topAlert.borderClass} ${topAlert.textClass} animate-pulse`}>{topAlert.title}</div>}
        <button onClick={onClose} className="p-3 bg-white/10 rounded-full"><X size={24} className="text-white" /></button>
      </div>
      <div className="flex flex-col items-center justify-center flex-1 w-full -mt-8">
        <span className="text-[38vw] sm:text-[15rem] font-['Chakra_Petch'] font-black leading-[0.85] text-white tracking-tighter">{Math.round(speed)}</span>
        <span className="text-sm sm:text-lg font-bold uppercase tracking-[0.5em] text-white/40">KM/H</span>
        <div className="flex items-center gap-4 mt-8 px-6 py-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex flex-col items-end border-r border-white/10 pr-4"><span className="text-3xl font-bold text-green-400 leading-none">{Math.round(windChill)}°</span><span className="text-[10px] uppercase text-white/50">HİSSEDİLEN</span></div>
          <div className="flex flex-col items-start"><span className="text-3xl font-bold text-cyan-400 leading-none">{apparentWind}</span><span className="text-[10px] uppercase text-white/50">RÜZGAR (KM)</span></div>
        </div>
      </div>
      <div className="w-full grid grid-cols-2 gap-4">
        <div className="flex items-center justify-start gap-2 opacity-70"><Navigation size={16} style={{ transform: `rotate(${windDir}deg)` }} /><span className="text-xs font-bold uppercase">RÜZGAR YÖNÜ</span></div>
        <div className="flex items-center justify-end gap-2"><Umbrella size={16} className={rainProb > 0 ? "text-rose-400" : "text-white/30"} /><span className={`text-xs font-bold uppercase ${rainProb > 0 ? "text-rose-400" : "text-white/30"}`}>YAĞIŞ %{rainProb}</span></div>
      </div>
    </div>
  );
};

const DetailOverlay = ({ type, data, onClose, radioHandlers }: any) => {
  if (!type) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={onClose}>
      <div className="w-full max-w-sm max-h-[85vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden bg-[#18181b] border border-white/10 text-white" onClick={e => e.stopPropagation()}>
        <div className="p-4 flex justify-between items-center border-b border-white/5 bg-white/5">
          <h2 className="text-base font-bold flex items-center gap-2">
            {type === 'radio' && <><Radio size={18} className="text-cyan-400" /> Radyo Listesi</>}
            {type === 'weather' && <><Scan size={18} className="text-blue-400" /> 50KM Yağış Taraması</>}
            {type === 'copilot' && <><ShieldCheck size={18} className="text-amber-400" /> Co-Pilot Analizi</>}
            {type === 'speed' && <><Gauge size={18} className="text-purple-400" /> Sürüş Özeti</>}
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-4">
          {type === 'radio' && (
            <div className="space-y-1.5">
              {RADIO_STATIONS.map((station) => (
                <button key={station.id} onClick={() => { radioHandlers.playStation(station); onClose(); }} className={`w-full p-3 rounded-xl border flex items-center gap-3 ${radioHandlers.currentStation?.id === station.id ? 'bg-white/10 border-white/20' : 'border-transparent hover:bg-white/5'}`}>
                  <div className={`w-10 h-10 rounded-lg ${station.color} flex items-center justify-center font-bold`}>{station.name[0]}</div>
                  <div className="flex flex-col items-start"><span className="text-sm font-bold">{station.name}</span><span className="text-[10px] text-white/40">{station.category}</span></div>
                </button>
              ))}
            </div>
          )}
          {type === 'copilot' && (
            <div className="space-y-3">
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl"><p className="text-base font-medium">{data.analysis.message}</p><p className="mt-2 text-sm text-white/50">{data.analysis.roadCondition}</p></div>
              {data.alerts?.map((a: SafetyAlert) => (
                <div key={a.id} className={`p-3 rounded-xl border ${a.bgClass} ${a.borderClass}`}><div className={`text-xs font-bold ${a.textClass}`}>{a.title}</div><div className="text-[11px] text-white/70 mt-0.5">{a.detail}</div></div>
              ))}
            </div>
          )}
          {type === 'weather' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-blue-950/30 border border-blue-500/20 text-center">
                <Scan size={36} className="text-blue-400 animate-pulse mx-auto mb-2" />
                <div className="text-2xl font-bold">{(data.weather?.rainProb > 20 || data.stations?.some((s: StationData) => s.rainProb > 20)) ? "YAĞIŞ RİSKİ VAR" : "TEMİZ"}</div>
                <div className="mt-1 text-xs text-white/50">50 km yarıçap 4 yön analizi</div>
              </div>
              <div className="space-y-2">
                {data.stations?.map((s: StationData, i: number) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                    <span className="text-xs font-bold text-white/80">{s.direction} ({s.name})</span>
                    <span className="text-xs font-bold">{Math.round(s.temp)}° · %{s.rainProb}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {type === 'speed' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/5 border border-white/10 p-4 rounded-2xl"><div className="text-[10px] font-bold opacity-40 mb-1">MAX HIZ</div><div className="text-3xl font-bold">{Math.round(data.maxSpeed)}</div></div>
              <div className="bg-white/5 border border-white/10 p-4 rounded-2xl"><div className="text-[10px] font-bold opacity-40 mb-1">MESAFE</div><div className="text-3xl font-bold">{data.tripDistance.toFixed(1)} <span className="text-sm opacity-50">km</span></div></div>
              <div className="bg-white/5 border border-white/10 p-4 rounded-2xl col-span-2 flex justify-between items-center"><div className="text-[10px] font-bold opacity-40">RAKIM</div><div className="text-2xl font-bold">{Math.round(data.weather?.elevation || 0)} m</div></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CalibrationModal = ({ isOpen, onClose, offset, setOffset }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={onClose}>
      <div className="bg-[#18181b] border border-white/10 p-6 rounded-3xl w-full max-w-xs flex flex-col items-center" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-1">Pusula Ayarı</h3>
        <p className="text-xs text-white/50 text-center mb-6">Pusula ile GPS yönü sapmasını düzeltin.</p>
        <div className="flex items-center justify-center gap-4 mb-6">
          <button onClick={() => setOffset((p: number) => p - 5)} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center"><ArrowDown size={18} className="rotate-90" /></button>
          <span className="text-3xl font-bold w-20 text-center">{offset}°</span>
          <button onClick={() => setOffset((p: number) => p + 5)} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center"><ArrowUp size={18} className="rotate-90" /></button>
        </div>
        <div className="flex gap-2 w-full">
          <button onClick={() => { setOffset(0); localStorage.setItem('compassOffset', '0'); onClose(); }} className="flex-1 py-3 rounded-xl bg-white/5 text-xs font-bold">SIFIRLA</button>
          <button onClick={() => { localStorage.setItem('compassOffset', offset.toString()); onClose(); }} className="flex-[2] py-3 rounded-xl bg-white text-black text-xs font-bold">KAYDET</button>
        </div>
      </div>
    </div>
  );
};

const DigitalClock = ({ batteryLevel, btDevice, onConnectBt, isFocusMode }: any) => {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <div className={`flex items-center gap-3 transition-opacity duration-500 ${isFocusMode ? 'opacity-0' : 'opacity-100'}`}>
      <div className="flex flex-col items-end">
        <div className="text-2xl sm:text-3xl font-bold leading-none font-mono">{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="text-[10px] font-bold text-white/50 uppercase tracking-widest mt-0.5">{time.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
      </div>
      <div className="flex flex-col gap-1">
        <button onClick={onConnectBt} className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${btDevice ? 'bg-blue-500/20 text-blue-400' : 'bg-white/5 text-white/30'}`}>
          {btDevice ? <Headphones size={11} /> : <Bluetooth size={11} />}
          <span className="text-[10px] font-bold">{btDevice?.level ? `${btDevice.level}%` : 'BT'}</span>
        </button>
        <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${batteryLevel < 20 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
          <Battery size={11} /><span className="text-[10px] font-bold">{Math.round(batteryLevel)}%</span>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [speed, setSpeed] = useState(0);
  const [maxSpeed, setMaxSpeed] = useState(0);
  const [tripDistance, setTripDistance] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsHeading, setGpsHeading] = useState<number | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [compassOffset, setCompassOffset] = useState(() => parseInt(localStorage.getItem('compassOffset') || '0', 10));
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aheadWeather, setAheadWeather] = useState<WeatherData | null>(null);
  const [nearbyStations, setNearbyStations] = useState<StationData[]>([]);
  const [locationName, setLocationName] = useState("");
  const [analysis, setAnalysis] = useState<CoPilotAnalysis>(analyzeConditions(null));
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [btDevice, setBtDevice] = useState<{ name: string; level: number | null } | null>(() => {
    const saved = localStorage.getItem('lastBtDevice');
    return saved ? { name: saved, level: null } : null;
  });

  const [isRadarOpen, setIsRadarOpen] = useState(false);
  const [showQuakes, setShowQuakes] = useState(false);
  const [earthquakes, setEarthquakes] = useState<EarthquakeData[]>([]);
  const [routePlan, setRoutePlan] = useState<RoutePlan | null>(null);
  const [isPlanningRoute, setIsPlanningRoute] = useState(false);

  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showCalibration, setShowCalibration] = useState(false);
  const [expandedView, setExpandedView] = useState<string | null>(null);
  const [isVisorMode, setIsVisorMode] = useState(false);

  const lastLocationUpdate = useRef(0);
  const lastTimeRef = useRef(Date.now());
  const lastAheadCheck = useRef(0);
  const lastAlertTime = useRef(0);
  const isFocusMode = speed > 100;

  useEffect(() => { if (!audioRef.current) { audioRef.current = new Audio(); audioRef.current.crossOrigin = "anonymous"; } }, []);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (currentStation) {
      if (audio.src !== currentStation.streamUrl) { audio.src = currentStation.streamUrl; audio.load(); }
      if (isPlaying) audio.play().catch(() => setIsPlaying(false)); else audio.pause();
    } else { audio.pause(); audio.src = ""; }
  }, [currentStation, isPlaying]);

  const radioHandlers = {
    currentStation, isPlaying,
    togglePlay: () => setIsPlaying(!isPlaying),
    playStation: (s: RadioStation) => { if (currentStation?.id === s.id) setIsPlaying(!isPlaying); else { setCurrentStation(s); setIsPlaying(true); } }
  };

  useEffect(() => {
    const nav = navigator as any;
    nav?.getBattery?.().then((b: any) => { if (b) { setBatteryLevel(b.level * 100); b.addEventListener?.('levelchange', () => setBatteryLevel(b.level * 100)); } }).catch(() => {});
    const handler = (e: any) => { e.preventDefault(); setDeferredPrompt(e); };
    window.addEventListener('beforeinstallprompt' as any, handler);
    return () => window.removeEventListener('beforeinstallprompt' as any, handler);
  }, []);

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'tr-TR';
    window.speechSynthesis.speak(u);
  };

  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if ((e as any).webkitCompassHeading) setDeviceHeading((e as any).webkitCompassHeading);
      else if (e.alpha !== null) setDeviceHeading(360 - e.alpha);
    };
    window.addEventListener('deviceorientation', onOrient);
    let watchId: number;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(async (pos) => {
        const { speed: spd, heading: hdg, latitude, longitude } = pos.coords;
        const safeKmh = spd && spd * 3.6 >= 2 ? spd * 3.6 : 0;
        const now = Date.now(), dt = (now - lastTimeRef.current) / 1000;
        lastTimeRef.current = now;
        setCoords({ lat: latitude, lng: longitude });
        setSpeed(safeKmh);
        setMaxSpeed(prev => (safeKmh > prev ? safeKmh : prev));
        if (safeKmh > 5) setTripDistance(prev => prev + safeKmh * (dt / 3600));
        setGpsHeading(hdg);
        if (now - lastLocationUpdate.current > 300000) {
          lastLocationUpdate.current = now;
          const [w, addr, stations] = await Promise.all([getWeatherForPoint(latitude, longitude), reverseGeocode(latitude, longitude), getNearbyStations(latitude, longitude)]);
          setWeather(w); setLocationName(addr); setAnalysis(analyzeConditions(w)); setNearbyStations(stations);
        }
        if (safeKmh > 20 && now - lastAheadCheck.current > 300000 && hdg !== null) {
          lastAheadCheck.current = now;
          const dest = calculateDestination(latitude, longitude, hdg, 10);
          getWeatherForPoint(dest.lat, dest.lng).then(setAheadWeather);
        }
      }, () => {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 });
    }
    return () => { window.removeEventListener('deviceorientation', onOrient); if (watchId) navigator.geolocation.clearWatch(watchId); };
  }, []);

  useEffect(() => { if (showQuakes && earthquakes.length === 0) getRecentEarthquakes().then(setEarthquakes); }, [showQuakes, earthquakes.length]);

  const handlePlanRoute = async (destQuery: string) => {
    setIsPlanningRoute(true);
    const origin = coords || DEFAULT_COORDS;
    const plan = await planRouteWithWeather(origin.lat, origin.lng, destQuery);
    setIsPlanningRoute(false);
    if (plan) { setRoutePlan(plan); return true; }
    return false;
  };

  const effectiveHeading = (speed > 5 && gpsHeading !== null && !isNaN(gpsHeading)) ? gpsHeading : ((deviceHeading + compassOffset + 360) % 360);
  const apparentWind = weather ? calculateApparentWind(speed, effectiveHeading, weather.windSpeed, weather.windDirection) : 0;
  const windChill = weather ? calculateWindChill(weather.temp, apparentWind) : (weather?.temp || 0);
  const safetyAlerts = buildSafetyAlerts(weather, aheadWeather, apparentWind);
  const topAlert = safetyAlerts[0] || null;

  useEffect(() => {
    if (speed <= 30 || !weather) return;
    const now = Date.now();
    if (now - lastAlertTime.current < 180000) return;
    const msg = weather.temp < 4 ? "Dikkat, gizli buzlanma riski var." : apparentWind > 55 ? `Dikkat, rüzgar direnci ${apparentWind} kilometreye ulaştı.` : "";
    if (msg) { speak(msg); lastAlertTime.current = now; }
  }, [speed, weather, apparentWind]);

  const expandedData = { maxSpeed, tripDistance, weather, aheadWeather, apparentWind, windChill, analysis, stations: nearbyStations, alerts: safetyAlerts };

  return (
    <div className="bg-transparent w-full h-[100dvh] flex flex-col relative overflow-hidden font-sans select-none text-white">
      <div className="scene-container" />
      <CalibrationModal isOpen={showCalibration} onClose={() => setShowCalibration(false)} offset={compassOffset} setOffset={setCompassOffset} />
      {expandedView && <DetailOverlay type={expandedView} data={expandedData} onClose={() => setExpandedView(null)} radioHandlers={radioHandlers} />}
      {isVisorMode && <VisorOverlay windChill={windChill} apparentWind={apparentWind} rainProb={weather?.rainProb || 0} onClose={() => setIsVisorMode(false)} windDir={(weather?.windDirection || 0) - effectiveHeading + 180} speed={speed} topAlert={topAlert} />}
      <RadarMapOverlay isOpen={isRadarOpen} onClose={() => setIsRadarOpen(false)} coords={coords} weather={weather} stations={nearbyStations} earthquakes={earthquakes} showQuakes={showQuakes} onToggleQuakes={() => setShowQuakes(p => !p)} routePlan={routePlan} onPlanRoute={handlePlanRoute} onClearRoute={() => setRoutePlan(null)} isPlanningRoute={isPlanningRoute} />

      <div className={`flex justify-between items-start px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-1.5 z-20 shrink-0 transition-opacity duration-700 ${isFocusMode ? 'opacity-20' : 'opacity-100'}`}>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <button onClick={() => setIsVisorMode(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 active:scale-95 hover:bg-white/10"><Glasses size={15} className="text-cyan-400" /><span className="text-[11px] font-bold tracking-widest uppercase">VİZÖR</span></button>
            <button onClick={() => setIsRadarOpen(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 active:scale-95 hover:bg-cyan-500/25"><MapIcon size={15} className="text-cyan-300" /><span className="text-[11px] font-bold text-cyan-200 tracking-widest uppercase">RADAR</span></button>
          </div>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setShowCalibration(true)}>
            {deferredPrompt ? (
              <button onClick={(e) => { e.stopPropagation(); deferredPrompt.prompt(); }} className="flex items-center gap-1.5 bg-cyan-600/20 border border-cyan-500/50 text-cyan-400 px-3 py-1 rounded-full text-[11px] font-bold"><Download size={13} /> YÜKLE</button>
            ) : (
              <div className="flex items-center gap-1.5"><Navigation size={13} className="text-white/70" style={{ transform: `rotate(${effectiveHeading || 0}deg)` }} /><span className="text-xs font-bold truncate max-w-[150px] text-white/70">{locationName || "Konum Aranıyor..."}</span></div>
            )}
          </div>
        </div>
        <DigitalClock batteryLevel={batteryLevel} btDevice={btDevice} onConnectBt={() => {}} isFocusMode={isFocusMode} />
      </div>

      <CompactRadioPlayer station={currentStation} isPlaying={isPlaying} onToggle={radioHandlers.togglePlay} onExpand={() => setExpandedView('radio')} />

      {topAlert && !isVisorMode && (
        <div className={`w-full px-5 mt-1 z-30 ${isFocusMode ? 'opacity-20' : 'opacity-100'}`}>
          <div onClick={() => setExpandedView('copilot')} className={`w-full ${topAlert.bgClass} backdrop-blur-xl border ${topAlert.borderClass} rounded-2xl py-2.5 px-4 flex items-center justify-center gap-2.5 animate-pulse cursor-pointer`}>
            {topAlert.id === 'heat' ? <Flame size={16} className={topAlert.textClass} /> : <AlertTriangle size={16} className={topAlert.textClass} />}
            <span className={`${topAlert.textClass} text-[11px] font-bold tracking-wider truncate`}>{topAlert.title}{safetyAlerts.length > 1 ? ` (+${safetyAlerts.length - 1})` : ''}</span>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col justify-center items-center relative z-10 w-full min-h-0">
        <div onClick={() => setExpandedView('speed')} className="flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer">
          <span className="text-[8.5rem] sm:text-[12rem] font-['Chakra_Petch'] font-black leading-[0.82] text-white tracking-tighter">{Math.round(speed)}</span>
          <span className="text-xs font-bold text-white/40 uppercase tracking-[0.5em] mt-1">KM/H</span>
        </div>
        <div className={`flex items-center gap-4 mt-3 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-white/70 ${isFocusMode ? 'opacity-0' : 'opacity-100'}`}>
          <span className="flex items-center gap-1"><Gauge size={12} className="text-cyan-400" /> MAX {Math.round(maxSpeed)}</span>
          <span className="text-white/20">|</span>
          <span className="flex items-center gap-1"><Mountain size={12} className="text-emerald-400" /> {Math.round(weather?.elevation || 0)}m</span>
          <span className="text-white/20">|</span>
          <span>{tripDistance.toFixed(1)} km</span>
        </div>
      </div>

      <div className={`w-full max-w-md mx-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] grid grid-cols-2 gap-3 transition-all duration-700 ${isFocusMode ? 'translate-y-20 opacity-0' : 'translate-y-0 opacity-100'}`}>
        <div onClick={() => { setExpandedView('copilot'); speak(`${analysis.message}. ${analysis.roadCondition}`); }} className="col-span-2 bg-[#18181b]/80 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${analysis.status === 'safe' ? 'bg-emerald-500/20 text-emerald-400' : analysis.status === 'caution' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-500'}`}>
              {analysis.status === 'safe' ? <ShieldCheck size={18} /> : analysis.status === 'caution' ? <Shield size={18} /> : <ShieldAlert size={18} />}
            </div>
            <div className="flex flex-col min-w-0"><span className={`text-xs font-bold uppercase ${analysis.color}`}>{analysis.roadCondition}</span><span className="text-[10px] text-white/50 truncate">{analysis.message}</span></div>
          </div>
          <div className="h-7 w-px bg-white/10 mx-2 shrink-0" />
          <div className="flex flex-col items-end shrink-0"><span className="text-[11px] font-bold text-white/60">CO-PILOT</span><span className="text-[10px] text-emerald-400 font-bold">AKTİF</span></div>
        </div>
        <div onClick={() => setExpandedView('weather')} className="bg-[#18181b]/80 backdrop-blur-md border border-white/10 rounded-2xl p-3 flex flex-col justify-between h-32 relative cursor-pointer">
          <div className="absolute top-2 right-2 opacity-50"><Scan size={13} className="text-white/50" /></div>
          <div className="flex justify-between items-start">
            <div className="flex flex-col"><span className="text-3xl font-bold tracking-tighter">{weather ? Math.round(weather.temp) : '--'}°</span><span className="text-[10px] text-white/50 font-bold uppercase">HAVA</span></div>
            <div className="pt-1 pr-3">{weather && getWeatherIcon(weather.weatherCode, 26)}</div>
          </div>
          <div className="flex items-center justify-between mt-1">
            <div className="flex items-center gap-1 bg-white/5 px-2 py-1 rounded-lg"><Droplets size={12} className={(weather?.rainProb || 0) > 0 ? "text-cyan-400" : "text-white/30"} /><span className={`text-xs font-bold ${(weather?.rainProb || 0) > 0 ? "text-cyan-400" : "text-white/30"}`}>%{weather?.rainProb || 0}</span></div>
            <span className="text-[9px] text-white/40 font-bold uppercase">50KM TARAMA</span>
          </div>
        </div>
        <div className="bg-[#18181b]/80 backdrop-blur-md border border-white/10 rounded-2xl relative overflow-hidden h-32">
          <WindRadar apparentWind={apparentWind} windDirection={weather?.windDirection || 0} bikeHeading={effectiveHeading} windChill={windChill} />
        </div>
      </div>
    </div>
  );
};

export default App;
