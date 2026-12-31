import React, { useState, useEffect, useRef } from 'react';
import {
  CloudRain, Sun, Moon, Cloud, CloudFog, Snowflake, Navigation, Umbrella,
  Download, X, Battery, Shield, ShieldAlert, ShieldCheck, Bluetooth, Headphones,
  Glasses, Play, Pause, ArrowUp, ArrowDown, Radio, Droplets, Navigation2,
  Scan, AlertTriangle, Mountain, Gauge, Flame, Wind
} from 'lucide-react';
import { WeatherData, CoPilotAnalysis, StationData, RadioStation, SafetyAlert } from './types';
import { getWeatherForPoint, reverseGeocode, getNearbyStations } from './services/api';

const RADIO_STATIONS: RadioStation[] = [
  { id: '1', name: 'Power FM', category: 'Yabancı Pop', streamUrl: 'https://listen.powerapp.com.tr/powerfm/mpeg/icecast.audio', color: 'bg-red-600' },
  { id: '2', name: 'Power Türk', category: 'Türkçe Pop', streamUrl: 'https://listen.powerapp.com.tr/powerturk/mpeg/icecast.audio', color: 'bg-red-700' },
  { id: '8', name: 'Number 1', category: 'Hit', streamUrl: 'https://n10101m.mediatriple.net/numberoneturk', color: 'bg-blue-600' },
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

const getWeatherIcon = (code: number, size = 30, isDark = true) => {
  if (code === 0) return <Sun size={size} className="text-amber-500" />;
  if (code <= 3) return <Cloud size={size} className={isDark ? "text-slate-400" : "text-slate-600"} />;
  if (code <= 48) return <CloudFog size={size} className={isDark ? "text-slate-400" : "text-slate-600"} />;
  if (code <= 67) return <CloudRain size={size} className="text-cyan-500" />;
  if (code <= 77) return <Snowflake size={size} className={isDark ? "text-sky-200" : "text-sky-600"} />;
  return <CloudRain size={size} className="text-indigo-500" />;
};

const analyzeConditions = (weather: WeatherData | null): CoPilotAnalysis => {
  if (!weather) return { status: 'caution', message: "GPS & Hava Bekleniyor", roadCondition: "Hazırlanıyor", color: "text-slate-400" };
  let score = 10;
  const msgs: string[] = [];
  if (weather.rainProb > 60 || weather.rain > 1.0) { score -= 5; msgs.push("Islak Zemin"); }
  else if (weather.rainProb > 35) { score -= 2; msgs.push("Yağış İhtimali"); }
  if (weather.windSpeed > 40) { score -= 4; msgs.push("Şiddetli Yan Rüzgar"); }
  else if (weather.windSpeed > 25) { score -= 2; msgs.push("Rüzgarlı"); }
  if (weather.temp < 4) { score -= 4; msgs.push("Buzlanma Riski"); }
  else if (weather.temp > 32) { score -= 1; msgs.push("Sıcak Asfalt"); }
  if (score >= 9) return { status: 'safe', message: "Yol açık, koşullar ideal.", roadCondition: "Zemin Mükemmel", color: "text-emerald-500" };
  if (score >= 5) return { status: 'caution', message: msgs.join(", "), roadCondition: "Dikkatli Sür", color: "text-amber-500" };
  return { status: 'danger', message: msgs.join(" ve ") || "Tehlikeli Koşullar", roadCondition: "Yavaşla", color: "text-rose-500" };
};

const buildSafetyAlerts = (weather: WeatherData | null, aheadWeather: WeatherData | null, apparentWind: number): SafetyAlert[] => {
  const alerts: SafetyAlert[] = [];
  if (!weather) return alerts;
  if (weather.temp < 4) alerts.push({ id: 'ice', level: 'danger', title: `BUZLANMA RİSKİ (${Math.round(weather.temp)}°)`, detail: 'Viyadük ve gölge virajlarda tutuş düşebilir.', borderClass: 'border-sky-400', bgClass: 'bg-sky-950/90', textClass: 'text-sky-200' });
  if (weather.rainProb > 40 || weather.rain > 0.3) alerts.push({ id: 'rain', level: 'warning', title: `KAYGAN ZEMİN (%${weather.rainProb})`, detail: 'Fren mesafesini artırın.', borderClass: 'border-cyan-500', bgClass: 'bg-cyan-950/90', textClass: 'text-cyan-200' });
  if (aheadWeather && aheadWeather.rainProb > 40 && weather.rainProb <= 20) alerts.push({ id: 'ahead-rain', level: 'danger', title: `10 KM İLERİDE YAĞIŞ (%${aheadWeather.rainProb})`, detail: 'Önünüzde yağışlı bölge var.', borderClass: 'border-rose-500', bgClass: 'bg-rose-950/90', textClass: 'text-rose-200' });
  if (weather.windSpeed > 25 || apparentWind > 50) alerts.push({ id: 'wind', level: 'warning', title: `ŞİDDETLİ RÜZGAR (${Math.round(weather.windSpeed)} KM/S)`, detail: `Hissedilen rüzgar ${apparentWind} km/s.`, borderClass: 'border-amber-500', bgClass: 'bg-amber-950/90', textClass: 'text-amber-200' });
  if (weather.temp > 32) alerts.push({ id: 'heat', level: 'info', title: `YÜKSEK SICAKLIK (${Math.round(weather.temp)}°)`, detail: 'Sıcak asfalt tutuşu azaltabilir.', borderClass: 'border-orange-500', bgClass: 'bg-orange-950/90', textClass: 'text-orange-200' });
  return alerts;
};

const WindRadar = ({ apparentWind, windDirection, bikeHeading, windChill, isDark }: any) => {
  const relativeWindAngle = ((windDirection - bikeHeading + 180) % 360 + 360) % 360;
  const impactText = (relativeWindAngle >= 315 || relativeWindAngle < 45) ? "ÖNDEN" : relativeWindAngle < 135 ? "SAĞDAN" : relativeWindAngle < 225 ? "ARKADAN" : "SOLDAN";
  const speedColor = apparentWind < 15 ? (isDark ? "text-emerald-400" : "text-emerald-600") : apparentWind < 30 ? "text-amber-500" : "text-rose-500";
  const isHighWind = apparentWind > 25;

  return (
    <div className="relative flex flex-col items-center justify-between w-full h-full p-3 overflow-hidden">
      <div className="w-full flex items-center justify-between shrink-0">
        <Wind size={15} className={isDark ? "text-white/40" : "text-slate-400"} />
        <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border ${isHighWind ? 'border-rose-500/60 text-rose-500 bg-rose-500/10' : isDark ? 'border-white/10 text-white/70 bg-black/50' : 'border-slate-300 text-slate-700 bg-slate-100'}`}>
          {impactText}
        </span>
      </div>
      <div className="flex-1 w-full relative flex items-center justify-center my-1">
        <div className={`w-12 h-12 rounded-full border relative flex items-center justify-center ${isDark ? 'border-white/15' : 'border-slate-300'}`}>
          <div className={`p-1.5 rounded-full border z-10 ${isDark ? 'bg-[#18181b] border-white/20' : 'bg-white border-slate-300'}`}>
            <Navigation2 size={16} className={isDark ? "text-white fill-white" : "text-slate-900 fill-slate-900"} />
          </div>
          <div className="absolute inset-0 flex items-center justify-center transition-transform duration-700 ease-out" style={{ transform: `rotate(${relativeWindAngle}deg)` }}>
            <div className="absolute -top-2">
              <div className={`w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[9px] ${isHighWind ? 'border-t-rose-500 animate-pulse' : 'border-t-cyan-500'}`} />
            </div>
          </div>
        </div>
      </div>
      <div className="w-full flex justify-between items-baseline shrink-0">
        <div className={`text-3xl font-black leading-none tabular-nums tracking-tight ${speedColor}`}>{apparentWind}</div>
        <div className={`text-xl font-bold leading-none tabular-nums ${windChill < 10 ? 'text-cyan-500' : isDark ? 'text-white/80' : 'text-slate-700'}`}>{Math.round(windChill)}°</div>
      </div>
    </div>
  );
};

const VisorOverlay = ({ windChill, apparentWind, rainProb, onClose, windDir, speed, topAlert }: any) => {
  const borderGlow = topAlert ? (topAlert.id === 'ice' ? 'ring-4 ring-inset ring-sky-400' : (topAlert.id === 'rain' || topAlert.id === 'ahead-rain') ? 'ring-4 ring-inset ring-cyan-400' : 'ring-4 ring-inset ring-amber-500') : '';
  return (
    <div className={`fixed inset-0 z-[100] bg-black text-white flex flex-col items-center justify-between p-6 sm:p-8 font-mono select-none ${borderGlow}`}>
      <div className="w-full flex justify-between items-center z-50">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
          <span className="text-xs font-bold tracking-[0.2em] text-white/70">VİZÖR</span>
        </div>
        {topAlert && <div className={`px-3 py-1.5 rounded-full border text-xs font-bold ${topAlert.bgClass} ${topAlert.borderClass} ${topAlert.textClass} animate-pulse`}>{topAlert.title}</div>}
        <button onClick={onClose} className="w-12 h-12 bg-white/15 rounded-2xl flex items-center justify-center active:scale-95"><X size={26} /></button>
      </div>
      <div className="flex flex-col items-center justify-center flex-1 w-full">
        <span className="text-[40vw] sm:text-[15rem] font-['Chakra_Petch'] font-black leading-[0.82] text-white tracking-tighter">{Math.round(speed)}</span>
        <span className="text-sm font-bold uppercase tracking-[0.5em] text-white/40 mt-2">KM/H</span>
        <div className="flex items-center gap-6 mt-6 px-7 py-3.5 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex items-baseline gap-1.5 border-r border-white/10 pr-6"><span className="text-3xl font-black text-emerald-400">{Math.round(windChill)}°</span></div>
          <div className="flex items-baseline gap-1.5"><span className="text-3xl font-black text-cyan-400">{apparentWind}</span><span className="text-xs text-white/50">km/s</span></div>
        </div>
      </div>
      <div className="w-full flex justify-between items-center">
        <div className="flex items-center gap-2 opacity-75"><Navigation size={18} style={{ transform: `rotate(${windDir}deg)` }} /><span className="text-xs font-bold">RÜZGAR</span></div>
        <div className="flex items-center gap-2"><Umbrella size={18} className={rainProb > 0 ? "text-cyan-400" : "text-white/30"} /><span className={`text-sm font-bold ${rainProb > 0 ? "text-cyan-400" : "text-white/30"}`}>%{rainProb}</span></div>
      </div>
    </div>
  );
};

const DetailOverlay = ({ type, data, onClose, radioHandlers, isDark }: any) => {
  if (!type) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={onClose}>
      <div className={`w-full max-w-sm max-h-[85vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border ${isDark ? 'bg-[#161619] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`} onClick={e => e.stopPropagation()}>
        <div className={`p-4 flex justify-between items-center border-b ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
          <h2 className="text-base font-bold flex items-center gap-2">
            {type === 'radio' && <><Radio size={18} className="text-cyan-500" /> Radyo</>}
            {type === 'weather' && <><Scan size={18} className="text-blue-500" /> 50KM Yağış Taraması</>}
            {type === 'copilot' && <><ShieldCheck size={18} className="text-amber-500" /> Yol Durumu</>}
            {type === 'speed' && <><Gauge size={18} className="text-purple-500" /> Sürüş Özeti</>}
          </h2>
          <button onClick={onClose} className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-black/10"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-4">
          {type === 'radio' && (
            <div className="space-y-2">
              {RADIO_STATIONS.map((station) => (
                <button key={station.id} onClick={() => { radioHandlers.playStation(station); onClose(); }} className={`w-full p-3.5 rounded-2xl border flex items-center gap-3 ${radioHandlers.currentStation?.id === station.id ? 'border-cyan-500 bg-cyan-500/10' : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
                  <div className={`w-11 h-11 rounded-xl ${station.color} flex items-center justify-center font-bold text-white`}>{station.name[0]}</div>
                  <div className="flex flex-col items-start"><span className="text-sm font-bold">{station.name}</span><span className="text-xs opacity-50">{station.category}</span></div>
                </button>
              ))}
              {radioHandlers.currentStation && (
                <button onClick={() => { radioHandlers.stopRadio(); onClose(); }} className="w-full py-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-500 text-xs font-bold mt-2">RADYOYU KAPAT</button>
              )}
            </div>
          )}
          {type === 'copilot' && (
            <div className="space-y-3">
              <div className={`p-4 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><p className="text-base font-bold">{data.analysis.roadCondition}</p><p className="mt-1 text-sm opacity-70">{data.analysis.message}</p></div>
              {data.alerts?.map((a: SafetyAlert) => (
                <div key={a.id} className={`p-3.5 rounded-2xl border ${a.bgClass} ${a.borderClass}`}><div className={`text-xs font-bold ${a.textClass}`}>{a.title}</div><div className="text-xs text-white/80 mt-0.5">{a.detail}</div></div>
              ))}
            </div>
          )}
          {type === 'weather' && (
            <div className="space-y-4">
              <div className={`p-5 rounded-2xl border text-center ${isDark ? 'bg-blue-950/30 border-blue-500/20' : 'bg-blue-50 border-blue-200'}`}>
                <Scan size={36} className="text-blue-500 mx-auto mb-2" />
                <div className="text-2xl font-black">{(data.weather?.rainProb > 20 || data.stations?.some((s: StationData) => s.rainProb > 20)) ? "YAĞIŞ RİSKİ VAR" : "TEMİZ"}</div>
                <div className="mt-1 text-xs opacity-60">50 km yarıçap 4 yön taraması</div>
              </div>
              <div className="space-y-2">
                {data.stations?.map((s: StationData, i: number) => (
                  <div key={i} className={`flex justify-between items-center p-3.5 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                    <span className="text-xs font-bold">{s.direction} · {s.name}</span>
                    <span className="text-sm font-black">{Math.round(s.temp)}° · %{s.rainProb}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {type === 'speed' && (
            <div className="grid grid-cols-2 gap-3">
              <div className={`p-4 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50 mb-1">MAX HIZ</div><div className="text-3xl font-black">{Math.round(data.maxSpeed)}</div></div>
              <div className={`p-4 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50 mb-1">MESAFE</div><div className="text-3xl font-black">{data.tripDistance.toFixed(1)} <span className="text-sm opacity-50">km</span></div></div>
              <div className={`p-4 rounded-2xl border col-span-2 flex justify-between items-center ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50">RAKIM</div><div className="text-2xl font-black">{Math.round(data.weather?.elevation || 0)} m</div></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CalibrationModal = ({ isOpen, onClose, offset, setOffset, isDark }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={onClose}>
      <div className={`border p-6 rounded-3xl w-full max-w-xs flex flex-col items-center ${isDark ? 'bg-[#18181b] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-1">Pusula Ayarı</h3>
        <p className="text-xs opacity-60 text-center mb-6">Pusula ile GPS yönü sapmasını düzeltin.</p>
        <div className="flex items-center justify-center gap-4 mb-6">
          <button onClick={() => setOffset((p: number) => p - 5)} className="w-12 h-12 rounded-2xl bg-current/10 flex items-center justify-center"><ArrowDown size={20} className="rotate-90" /></button>
          <span className="text-3xl font-black w-20 text-center">{offset}°</span>
          <button onClick={() => setOffset((p: number) => p + 5)} className="w-12 h-12 rounded-2xl bg-current/10 flex items-center justify-center"><ArrowUp size={20} className="rotate-90" /></button>
        </div>
        <div className="flex gap-2 w-full">
          <button onClick={() => { setOffset(0); localStorage.setItem('compassOffset', '0'); onClose(); }} className="flex-1 py-3.5 rounded-2xl border border-current/20 text-xs font-bold">SIFIRLA</button>
          <button onClick={() => { localStorage.setItem('compassOffset', offset.toString()); onClose(); }} className="flex-[2] py-3.5 rounded-2xl bg-cyan-500 text-black text-xs font-black">KAYDET</button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [speed, setSpeed] = useState(0);
  const [maxSpeed, setMaxSpeed] = useState(0);
  const [tripDistance, setTripDistance] = useState(0);
  const [gpsHeading, setGpsHeading] = useState<number | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [compassOffset, setCompassOffset] = useState(() => parseInt(localStorage.getItem('compassOffset') || '0', 10));
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aheadWeather, setAheadWeather] = useState<WeatherData | null>(null);
  const [nearbyStations, setNearbyStations] = useState<StationData[]>([]);
  const [locationName, setLocationName] = useState("");
  const [analysis, setAnalysis] = useState<CoPilotAnalysis>(analyzeConditions(null));
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [time, setTime] = useState(new Date());
  const [isDark, setIsDark] = useState(() => localStorage.getItem('motoTheme') !== 'light');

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

  const toggleTheme = () => {
    setIsDark(prev => {
      const next = !prev;
      localStorage.setItem('motoTheme', next ? 'dark' : 'light');
      return next;
    });
  };

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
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
    stopRadio: () => { setIsPlaying(false); setCurrentStation(null); },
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

  // TFT Üst Durum Şeridi Rengi (Yeşil / Sarı / Mavi / Kırmızı)
  const statusBarColor = topAlert
    ? (topAlert.id === 'ice' ? 'bg-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.8)]'
      : (topAlert.id === 'rain' || topAlert.id === 'ahead-rain') ? 'bg-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.8)]'
      : topAlert.level === 'danger' ? 'bg-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.8)]'
      : 'bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.8)]')
    : analysis.status === 'safe' ? 'bg-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.6)]'
    : 'bg-slate-600';

  const cardClass = isDark
    ? 'bg-[#141417]/90 border-white/10 text-white'
    : 'bg-white border-slate-300 text-slate-950 shadow-sm';
  const btnClass = isDark
    ? 'bg-white/10 border-white/15 text-white hover:bg-white/15'
    : 'bg-white border-slate-300 text-slate-900 shadow-sm hover:bg-slate-50';

  const expandedData = { maxSpeed, tripDistance, weather, aheadWeather, apparentWind, windChill, analysis, stations: nearbyStations, alerts: safetyAlerts };

  return (
    <div className={`w-full h-[100dvh] flex flex-col relative overflow-hidden font-sans select-none transition-colors duration-300 ${isDark ? 'bg-black text-white' : 'bg-slate-100 text-slate-950'}`}>
      {/* 1. TFT Dinamik Durum Şeridi */}
      <div className={`w-full h-1.5 shrink-0 transition-all duration-500 ${statusBarColor}`} />

      <CalibrationModal isOpen={showCalibration} onClose={() => setShowCalibration(false)} offset={compassOffset} setOffset={setCompassOffset} isDark={isDark} />
      {expandedView && <DetailOverlay type={expandedView} data={expandedData} onClose={() => setExpandedView(null)} radioHandlers={radioHandlers} isDark={isDark} />}
      {isVisorMode && <VisorOverlay windChill={windChill} apparentWind={apparentWind} rainProb={weather?.rainProb || 0} onClose={() => setIsVisorMode(false)} windDir={(weather?.windDirection || 0) - effectiveHeading + 180} speed={speed} topAlert={topAlert} />}

      {/* 2. Eldiven Dostu Sade Üst Bar (Min 48px dokunma hedefleri) */}
      <div className={`flex justify-between items-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 z-20 shrink-0 transition-opacity duration-500 ${isFocusMode ? 'opacity-20' : 'opacity-100'}`}>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsVisorMode(true)} className={`h-12 px-4 rounded-2xl border flex items-center gap-2 active:scale-95 transition-transform ${btnClass}`}>
            <Glasses size={20} className="text-cyan-500" />
            <span className="text-xs font-black tracking-widest">VİZÖR</span>
          </button>
          <button onClick={() => setExpandedView('radio')} className={`h-12 w-12 rounded-2xl border flex items-center justify-center active:scale-95 transition-transform relative ${currentStation && isPlaying ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500' : btnClass}`} aria-label="Radyo">
            <Radio size={20} />
            {currentStation && isPlaying && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
          </button>
          <button onClick={toggleTheme} className={`h-12 w-12 rounded-2xl border flex items-center justify-center active:scale-95 transition-transform ${btnClass}`} aria-label="Tema">
            {isDark ? <Sun size={20} className="text-amber-400" /> : <Moon size={20} className="text-slate-800" />}
          </button>
          {deferredPrompt && (
            <button onClick={() => deferredPrompt.prompt()} className="h-12 px-3.5 rounded-2xl bg-cyan-500 text-black flex items-center gap-1.5 text-xs font-black active:scale-95">
              <Download size={16} /> YÜKLE
            </button>
          )}
        </div>

        {/* Saat + Pil + Konum */}
        <div className="flex items-center gap-3">
          <div onClick={() => setShowCalibration(true)} className="flex flex-col items-end cursor-pointer">
            <span className="text-2xl font-black leading-none font-mono">{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
            <span className={`text-[11px] font-bold truncate max-w-[130px] mt-0.5 flex items-center gap-1 ${isDark ? 'text-white/55' : 'text-slate-500'}`}>
              <Navigation size={11} style={{ transform: `rotate(${effectiveHeading || 0}deg)` }} />
              {locationName || "GPS..."}
            </span>
          </div>
          <div className={`h-10 px-2.5 rounded-xl flex items-center gap-1 text-xs font-black ${batteryLevel < 20 ? 'bg-rose-500/20 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
            <Battery size={14} />{Math.round(batteryLevel)}%
          </div>
        </div>
      </div>

      {/* Aktif Radyo Mini Çubuğu (Sadece radyo açıkken görünür) */}
      {currentStation && !isFocusMode && (
        <div className="px-4 pb-1.5 z-20 shrink-0">
          <div onClick={() => setExpandedView('radio')} className={`rounded-2xl px-3.5 py-2 border flex items-center justify-between cursor-pointer ${cardClass}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isPlaying ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span className="text-xs font-black truncate">{currentStation.name}</span>
            </div>
            <button onClick={(e) => { e.stopPropagation(); radioHandlers.togglePlay(); }} className="w-10 h-10 rounded-xl bg-cyan-500 text-black flex items-center justify-center active:scale-95">
              {isPlaying ? <Pause size={16} fill="black" /> : <Play size={16} fill="black" className="ml-0.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Kritik Güvenlik Uyarı Banner'ı (Sadece risk varken görünür) */}
      {topAlert && !isVisorMode && (
        <div className={`px-4 pb-1.5 z-30 shrink-0 ${isFocusMode ? 'opacity-30' : 'opacity-100'}`}>
          <div onClick={() => setExpandedView('copilot')} className={`w-full ${topAlert.bgClass} border-2 ${topAlert.borderClass} rounded-2xl py-2.5 px-4 flex items-center justify-center gap-2.5 animate-pulse cursor-pointer`}>
            {topAlert.id === 'heat' ? <Flame size={18} className={topAlert.textClass} /> : <AlertTriangle size={18} className={topAlert.textClass} />}
            <span className={`${topAlert.textClass} text-xs font-black tracking-wider truncate`}>
              {topAlert.title}{safetyAlerts.length > 1 ? ` (+${safetyAlerts.length - 1})` : ''}
            </span>
          </div>
        </div>
      )}

      {/* 3. Ana Kokpit Alanı — Dikeyde tek sütun, Yatayda (landscape) 2 sütunlu TFT düzen */}
      <div className="flex-1 flex flex-col landscape:flex-row md:flex-row items-center justify-between gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] min-h-0 z-10">
        {/* Sol / Merkez: Dev Hız Göstergesi + MAX/Rakım/Mesafe */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-0">
          <div onClick={() => setExpandedView('speed')} className="flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer">
            <span className={`text-[8.5rem] sm:text-[11.5rem] landscape:text-[9.5rem] font-['Chakra_Petch'] font-black leading-[0.82] tracking-tighter ${isDark ? 'text-white' : 'text-slate-950'}`}>
              {Math.round(speed)}
            </span>
            <span className={`text-xs font-black uppercase tracking-[0.5em] mt-1 ${isDark ? 'text-white/40' : 'text-slate-500'}`}>KM/H</span>
          </div>

          <div className={`flex items-center gap-4 mt-3 px-4 py-2 rounded-2xl border text-xs font-black transition-opacity duration-500 ${cardClass} ${isFocusMode ? 'opacity-0' : 'opacity-100'}`}>
            <span className="flex items-center gap-1.5"><Gauge size={14} className="text-cyan-500" /> {Math.round(maxSpeed)}</span>
            <span className="opacity-25">|</span>
            <span className="flex items-center gap-1.5"><Mountain size={14} className="text-emerald-500" /> {Math.round(weather?.elevation || 0)}m</span>
            <span className="opacity-25">|</span>
            <span>{tripDistance.toFixed(1)} km</span>
          </div>
        </div>

        {/* Sağ / Alt: Sadeleştirilmiş 0.5 Saniye Okuma Kartları */}
        <div className={`w-full max-w-md landscape:w-[44%] md:w-[42%] grid grid-cols-2 gap-3 shrink-0 transition-all duration-500 ${isFocusMode ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
          {/* Hava + Yağış % Kartı */}
          <div onClick={() => setExpandedView('weather')} className={`rounded-3xl border p-3.5 flex flex-col justify-between h-36 active:scale-95 transition-transform cursor-pointer ${cardClass}`}>
            <div className="flex justify-between items-start">
              <span className="text-4xl font-black tracking-tighter leading-none">{weather ? Math.round(weather.temp) : '--'}°</span>
              {weather ? getWeatherIcon(weather.weatherCode, 30, isDark) : <Scan size={24} className="opacity-30" />}
            </div>
            <div className="flex items-center justify-between">
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl ${isDark ? 'bg-white/5' : 'bg-slate-100'}`}>
                <Droplets size={14} className={(weather?.rainProb || 0) > 0 ? "text-cyan-500" : "opacity-40"} />
                <span className={`text-sm font-black ${(weather?.rainProb || 0) > 0 ? "text-cyan-500" : "opacity-50"}`}>%{weather?.rainProb || 0}</span>
              </div>
              <Scan size={16} className="opacity-40" />
            </div>
          </div>

          {/* Rüzgar Pusulası Kartı */}
          <div className={`rounded-3xl border h-36 relative overflow-hidden ${cardClass}`}>
            <WindRadar apparentWind={apparentWind} windDirection={weather?.windDirection || 0} bikeHeading={effectiveHeading} windChill={windChill} isDark={isDark} />
          </div>

          {/* Kompakt Yol Durumu Kartı */}
          <div onClick={() => { setExpandedView('copilot'); speak(`${analysis.roadCondition}. ${analysis.message}`); }} className={`col-span-2 rounded-3xl border px-4 py-3 flex items-center justify-between active:scale-98 transition-transform cursor-pointer ${cardClass}`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${analysis.status === 'safe' ? 'bg-emerald-500/15 text-emerald-500' : analysis.status === 'caution' ? 'bg-amber-500/15 text-amber-500' : 'bg-rose-500/15 text-rose-500'}`}>
                {analysis.status === 'safe' ? <ShieldCheck size={22} /> : analysis.status === 'caution' ? <Shield size={22} /> : <ShieldAlert size={22} />}
              </div>
              <div className="flex flex-col min-w-0">
                <span className={`text-sm font-black uppercase tracking-wide ${analysis.color}`}>{analysis.roadCondition}</span>
                <span className="text-xs opacity-60 truncate">{analysis.message}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
