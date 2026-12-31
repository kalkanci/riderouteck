import React, { useState, useEffect, useRef } from 'react';
import { Navigation, Umbrella, X, Radio, Scan, ShieldCheck, Gauge } from 'lucide-react';
import { WeatherData, CoPilotAnalysis, StationData, RadioStation, SafetyAlert } from './types';
import { getWeatherForPoint, reverseGeocode, getNearbyStations } from './services/api';
import { CockpitMode, SettingsModal, SupersportCockpit, AdventureCockpit, MinimalCockpit } from './CockpitThemes';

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

const VisorOverlay = ({ windChill, apparentWind, rainProb, onClose, windDir, speed, topAlert, tapFeedback }: any) => {
  const borderGlow = topAlert ? (topAlert.id === 'ice' ? 'ring-4 ring-inset ring-sky-400' : (topAlert.id === 'rain' || topAlert.id === 'ahead-rain') ? 'ring-4 ring-inset ring-cyan-400' : 'ring-4 ring-inset ring-amber-500') : '';
  return (
    <div className={`animate-cockpit-enter fixed inset-0 z-[110] bg-black text-white flex flex-col items-center justify-between p-6 sm:p-8 font-mono select-none ${borderGlow}`}>
      <div className="w-full flex justify-between items-center z-50">
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" /><span className="text-xs font-bold tracking-[0.25em] text-white/70">VİZÖR</span></div>
        {topAlert && <div className={`px-3 py-1.5 rounded-full border text-xs font-bold ${topAlert.bgClass} ${topAlert.borderClass} ${topAlert.textClass} animate-pulse`}>{topAlert.title}</div>}
        <button onClick={() => { tapFeedback(); onClose(); }} className="tactile-btn w-12 h-12 bg-white/15 rounded-2xl flex items-center justify-center"><X size={26} /></button>
      </div>
      <div className="flex flex-col items-center justify-center flex-1 w-full">
        <span className="text-[40vw] sm:text-[15rem] font-['Chakra_Petch'] font-black leading-[0.82] text-white tracking-tighter">{Math.round(speed)}</span>
        <span className="text-sm font-bold uppercase tracking-[0.5em] text-white/40 mt-2">KM/H</span>
        <div className="flex items-center gap-6 mt-6 px-7 py-3.5 rounded-2xl bg-white/5 border border-white/10">
          <span className="text-3xl font-black text-emerald-400 border-r border-white/10 pr-6">{Math.round(windChill)}°</span>
          <span className="text-3xl font-black text-cyan-400">{apparentWind} <span className="text-xs text-white/50">km/s</span></span>
        </div>
      </div>
      <div className="w-full flex justify-between items-center">
        <div className="flex items-center gap-2 opacity-75"><Navigation size={18} style={{ transform: `rotate(${windDir}deg)` }} /><span className="text-xs font-bold">RÜZGAR</span></div>
        <div className="flex items-center gap-2"><Umbrella size={18} className={rainProb > 0 ? "text-cyan-400" : "text-white/30"} /><span className={`text-sm font-bold ${rainProb > 0 ? "text-cyan-400" : "text-white/30"}`}>%{rainProb}</span></div>
      </div>
    </div>
  );
};

const DetailOverlay = ({ type, data, onClose, radioHandlers, isDark, tapFeedback }: any) => {
  if (!type) return null;
  return (
    <div className="fixed inset-0 z-[105] flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-xl" onClick={onClose}>
      <div className={`animate-modal-spring w-full max-w-sm max-h-[85vh] rounded-[2rem] shadow-2xl flex flex-col overflow-hidden border-2 ${isDark ? 'bg-[#121216] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'}`} onClick={e => e.stopPropagation()}>
        <div className={`p-4 flex justify-between items-center border-b ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
          <h2 className="text-base font-black flex items-center gap-2">
            {type === 'radio' && <><Radio size={18} className="text-cyan-400" /> Radyo</>}
            {type === 'weather' && <><Scan size={18} className="text-blue-400" /> 50KM Yağış Taraması</>}
            {type === 'copilot' && <><ShieldCheck size={18} className="text-amber-400" /> Yol Durumu</>}
            {type === 'speed' && <><Gauge size={18} className="text-purple-400" /> Sürüş Özeti</>}
          </h2>
          <button onClick={() => { tapFeedback(); onClose(); }} className="tactile-btn w-10 h-10 rounded-xl bg-current/10 flex items-center justify-center"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-4">
          {type === 'radio' && (
            <div className="space-y-2.5">
              {RADIO_STATIONS.map((station) => (
                <button key={station.id} onClick={() => { tapFeedback(); radioHandlers.playStation(station); onClose(); }} className={`tactile-btn w-full p-3.5 rounded-2xl border-2 flex items-center gap-3 ${radioHandlers.currentStation?.id === station.id ? 'border-cyan-400 bg-cyan-500/15' : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
                  <div className={`w-11 h-11 rounded-xl ${station.color} flex items-center justify-center font-black text-white`}>{station.name[0]}</div>
                  <div className="flex flex-col items-start"><span className="text-sm font-black">{station.name}</span><span className="text-xs opacity-50">{station.category}</span></div>
                </button>
              ))}
              {radioHandlers.currentStation && (
                <button onClick={() => { tapFeedback(); radioHandlers.stopRadio(); onClose(); }} className="tactile-btn w-full py-3.5 rounded-2xl bg-rose-500/20 border-2 border-rose-500/50 text-rose-400 text-xs font-black mt-2">RADYOYU KAPAT</button>
              )}
            </div>
          )}
          {type === 'copilot' && (
            <div className="space-y-3">
              <div className={`p-4 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><p className="text-base font-black">{data.analysis.roadCondition}</p><p className="mt-1 text-sm opacity-70">{data.analysis.message}</p></div>
              {data.alerts?.map((a: SafetyAlert) => (
                <div key={a.id} className={`p-3.5 rounded-2xl border-2 ${a.bgClass} ${a.borderClass}`}><div className={`text-xs font-black ${a.textClass}`}>{a.title}</div><div className="text-xs text-white/80 mt-0.5">{a.detail}</div></div>
              ))}
            </div>
          )}
          {type === 'weather' && (
            <div className="space-y-4">
              <div className={`p-5 rounded-2xl border text-center ${isDark ? 'bg-blue-950/30 border-blue-500/25' : 'bg-blue-50 border-blue-200'}`}>
                <Scan size={36} className="text-blue-400 mx-auto mb-2 animate-pulse" />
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

const App: React.FC = () => {
  const [cockpitMode, setCockpitMode] = useState<CockpitMode>(() => (localStorage.getItem('motoCockpit') as CockpitMode) || 'adventure');
  const [switchFlash, setSwitchFlash] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isDark, setIsDark] = useState(() => localStorage.getItem('motoTheme') !== 'light');
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(() => localStorage.getItem('motoVoice') !== 'off');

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

  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [expandedView, setExpandedView] = useState<string | null>(null);
  const [isVisorMode, setIsVisorMode] = useState(false);

  const lastLocationUpdate = useRef(0);
  const lastTimeRef = useRef(Date.now());
  const lastAheadCheck = useRef(0);
  const lastAlertTime = useRef(0);

  const tapFeedback = () => {
    try { (navigator as any).vibrate?.(18); } catch {}
  };

  const handleSelectMode = (mode: CockpitMode) => {
    if (mode === cockpitMode) return;
    try { (navigator as any).vibrate?.([20, 30, 35]); } catch {}
    setSwitchFlash(true);
    setCockpitMode(mode);
    localStorage.setItem('motoCockpit', mode);
    setTimeout(() => setSwitchFlash(false), 480);
  };

  const toggleTheme = () => {
    setIsDark(prev => {
      const next = !prev;
      localStorage.setItem('motoTheme', next ? 'dark' : 'light');
      return next;
    });
  };

  const toggleVoice = () => {
    setIsVoiceEnabled(prev => {
      const next = !prev;
      localStorage.setItem('motoVoice', next ? 'on' : 'off');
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
    if (!isVoiceEnabled || !('speechSynthesis' in window)) return;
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

  const cockpitProps = {
    speed, maxSpeed, tripDistance, weather, nearbyStations, apparentWind, windChill,
    analysis, topAlert, safetyAlerts, effectiveHeading, isDark, time, batteryLevel,
    locationName, currentStation, isPlaying, radioHandlers, deferredPrompt, tapFeedback,
    onOpenVisor: () => setIsVisorMode(true),
    onOpenSettings: () => setShowSettings(true),
    onExpand: (t: string) => { setExpandedView(t); if (t === 'copilot') speak(`${analysis.roadCondition}. ${analysis.message}`); }
  };

  const expandedData = { maxSpeed, tripDistance, weather, aheadWeather, apparentWind, windChill, analysis, stations: nearbyStations, alerts: safetyAlerts };

  return (
    <div className="w-full h-[100dvh] relative overflow-hidden bg-black">
      {switchFlash && (
        <div className="animate-flash-sweep fixed inset-0 z-[150] pointer-events-none bg-gradient-to-tr from-cyan-500/40 via-white/30 to-amber-500/40" />
      )}

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        cockpitMode={cockpitMode}
        onSelectMode={handleSelectMode}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        isVoiceEnabled={isVoiceEnabled}
        onToggleVoice={toggleVoice}
        compassOffset={compassOffset}
        setCompassOffset={setCompassOffset}
        tapFeedback={tapFeedback}
      />

      {expandedView && <DetailOverlay type={expandedView} data={expandedData} onClose={() => setExpandedView(null)} radioHandlers={radioHandlers} isDark={isDark} tapFeedback={tapFeedback} />}
      {isVisorMode && <VisorOverlay windChill={windChill} apparentWind={apparentWind} rainProb={weather?.rainProb || 0} onClose={() => setIsVisorMode(false)} windDir={(weather?.windDirection || 0) - effectiveHeading + 180} speed={speed} topAlert={topAlert} tapFeedback={tapFeedback} />}

      <div key={cockpitMode} className="w-full h-full">
        {cockpitMode === 'supersport' && <SupersportCockpit {...cockpitProps} />}
        {cockpitMode === 'adventure' && <AdventureCockpit {...cockpitProps} />}
        {cockpitMode === 'minimal' && <MinimalCockpit {...cockpitProps} />}
      </div>
    </div>
  );
};

export default App;
