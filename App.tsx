import React, { useState, useEffect, useRef } from 'react';
import { Navigation, Umbrella, X, Scan, ShieldCheck, Gauge, Share2, Copy, Wind, Eye, Droplets, MapPin, Route, Trash2, Play, Square, Clock, Wrench, Lock, Award, Image } from 'lucide-react';
import { WeatherData, CoPilotAnalysis, StationData, SafetyAlert, HourlyPoint, ParkedSpot, RouteRecord, MaintenanceData } from './types';
import { getWeatherForPoint, reverseGeocode, getNearbyStations } from './services/api';
import { CockpitMode, SettingsModal, SupersportCockpit, AdventureCockpit, MinimalCockpit, FighterHudCockpit } from './CockpitThemes';

const toRad = (deg: number) => deg * Math.PI / 180;
const toDeg = (rad: number) => rad * 180 / Math.PI;

const haversineKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const calculateBearing = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

const bearingToDir = (deg: number) => {
  const dirs = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];
  return dirs[Math.round(deg / 45) % 8];
};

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

const calculateGripIndex = (weather: WeatherData | null, windChill: number) => {
  if (!weather) return { score: 85, label: 'Konum bekleniyor', color: 'text-slate-400' };
  let score = 96;
  if (weather.rain > 0.5) score -= 34;
  else if (weather.rainProb > 50) score -= 22;
  else if (weather.rainProb > 25) score -= 10;
  if (weather.temp < 4) score -= 35;
  else if (weather.temp < 10) score -= 16;
  else if (weather.temp > 34) score -= 12;
  if (weather.humidity > 85) score -= 8;
  if (windChill < 5) score -= 6;
  score = Math.max(15, Math.min(98, Math.round(score)));
  if (score >= 82) return { score, label: 'Kuru & İdeal Tutuş', color: 'text-emerald-400' };
  if (score >= 60) return { score, label: 'Orta Tutuş · Lastiği Isıt', color: 'text-amber-400' };
  return { score, label: 'Düşük Tutuş · Kaygan Risk', color: 'text-rose-400' };
};

const getGearAdvice = (weather: WeatherData | null, windChill: number): string => {
  if (!weather) return "Konum alınınca anlık ekipman ve etrafım analizi başlar";
  if (weather.rainProb > 40 || weather.rain > 0.3) return "Yağmurluk + su geçirmez eldiven · Fren mesafesini artır";
  if (weather.windGusts > 40) return "Sert yan rüzgar darbesi · Köprü/viyadüklerde dikkat";
  if (windChill < 6) return "Termal içlik + kışlık eldiven · Gizli buzlanmaya dikkat";
  if (windChill < 14) return "İçlikli mont + boyunluk ideal";
  if (windChill < 24) return "4 mevsim mont · Sürüş koşulları ideal";
  return "File mont + havalandırma açık";
};

const getSunsetInfo = (sunsetIso?: string, now: Date = new Date()) => {
  if (!sunsetIso) return { short: 'BATIM --', soon: false };
  const target = new Date(sunsetIso);
  if (isNaN(target.getTime())) return { short: 'BATIM --', soon: false };
  const diffMin = Math.round((target.getTime() - now.getTime()) / 60000);
  if (diffMin <= 0) return { short: 'GECE', soon: false };
  if (diffMin <= 30) return { short: `KARARMAYA ${diffMin} DK!`, soon: true };
  const h = Math.floor(diffMin / 60), m = diffMin % 60;
  return { short: h > 0 ? `BATIM ${h}s ${m}dk` : `BATIM ${m}dk`, soon: false };
};

const analyzeConditions = (weather: WeatherData | null): CoPilotAnalysis => {
  if (!weather) return { status: 'caution', message: "GPS & Hava Bekleniyor", roadCondition: "Hazırlanıyor", color: "text-slate-400" };
  let score = 10;
  const msgs: string[] = [];
  if (weather.rainProb > 60 || weather.rain > 1.0) { score -= 5; msgs.push("Islak Zemin"); }
  else if (weather.rainProb > 35) { score -= 2; msgs.push("Yağış İhtimali"); }
  if (weather.windGusts > 45 || weather.windSpeed > 35) { score -= 4; msgs.push("Şiddetli Rüzgar Darbesi"); }
  else if (weather.windSpeed > 25) { score -= 2; msgs.push("Rüzgarlı"); }
  if (weather.temp < 4) { score -= 4; msgs.push("Buzlanma Riski"); }
  else if (weather.temp > 32) { score -= 1; msgs.push("Sıcak Asfalt"); }
  if (weather.visibility < 2000) { score -= 3; msgs.push("Düşük Görüş / Sis"); }
  if (score >= 9) return { status: 'safe', message: "Yol açık, koşullar ideal.", roadCondition: "Zemin Mükemmel", color: "text-emerald-500" };
  if (score >= 5) return { status: 'caution', message: msgs.join(", "), roadCondition: "Dikkatli Sür", color: "text-amber-500" };
  return { status: 'danger', message: msgs.join(" ve ") || "Tehlikeli Koşullar", roadCondition: "Yavaşla", color: "text-rose-500" };
};

const buildSafetyAlerts = (weather: WeatherData | null, aheadWeather: WeatherData | null, apparentWind: number, sunsetSoon: boolean, remainingKm: number, chainLeftKm: number): SafetyAlert[] => {
  const alerts: SafetyAlert[] = [];
  if (remainingKm < 35) alerts.push({ id: 'fuel', level: 'danger', title: `DÜŞÜK YAKIT MENZİLİ (${Math.round(remainingKm)} KM)`, detail: 'En yakın istasyona uğrayın.', borderClass: 'border-rose-500', bgClass: 'bg-rose-950/90', textClass: 'text-rose-200' });
  if (chainLeftKm <= 50) alerts.push({ id: 'chain', level: 'info', title: `ZİNCİR YAĞLAMA ZAMANI (${Math.max(0, Math.round(chainLeftKm))} KM)`, detail: 'Bakım sayacı zincir yağlama aralığına yaklaştı.', borderClass: 'border-amber-400', bgClass: 'bg-amber-950/90', textClass: 'text-amber-200' });
  if (!weather) return alerts;
  if (weather.temp < 4) alerts.push({ id: 'ice', level: 'danger', title: `BUZLANMA RİSKİ (${Math.round(weather.temp)}°)`, detail: 'Viyadük ve gölge virajlarda tutuş düşebilir.', borderClass: 'border-sky-400', bgClass: 'bg-sky-950/90', textClass: 'text-sky-200' });
  if (weather.rainProb > 40 || weather.rain > 0.3) alerts.push({ id: 'rain', level: 'warning', title: `KAYGAN ZEMİN (%${weather.rainProb})`, detail: 'Fren mesafesini artırın.', borderClass: 'border-cyan-500', bgClass: 'bg-cyan-950/90', textClass: 'text-cyan-200' });
  if (aheadWeather && aheadWeather.rainProb > 40 && weather.rainProb <= 20) alerts.push({ id: 'ahead-rain', level: 'danger', title: `10 KM İLERİDE YAĞIŞ (%${aheadWeather.rainProb})`, detail: 'Önünüzde yağışlı bölge var.', borderClass: 'border-rose-500', bgClass: 'bg-rose-950/90', textClass: 'text-rose-200' });
  if (weather.windGusts > 40 || weather.windSpeed > 25 || apparentWind > 50) alerts.push({ id: 'wind', level: 'warning', title: `SERT RÜZGAR / DARBE (${Math.round(weather.windGusts || weather.windSpeed)} KM/S)`, detail: `Hissedilen rüzgar ${apparentWind} km/s.`, borderClass: 'border-amber-500', bgClass: 'bg-amber-950/90', textClass: 'text-amber-200' });
  if (sunsetSoon) alerts.push({ id: 'sunset', level: 'info', title: 'HAVA KARARIYOR — ŞEFFAF VİZÖR / FAR', detail: 'Gün batımına 30 dakikadan az kaldı.', borderClass: 'border-amber-400', bgClass: 'bg-amber-950/90', textClass: 'text-amber-200' });
  if (weather.temp > 32) alerts.push({ id: 'heat', level: 'info', title: `YÜKSEK SICAKLIK (${Math.round(weather.temp)}°)`, detail: 'Sıcak asfalt tutuşu azaltabilir.', borderClass: 'border-orange-500', bgClass: 'bg-orange-950/90', textClass: 'text-orange-200' });
  return alerts;
};

const sendPushNotification = (title: string, body: string) => {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, tag: 'motorota-weather', silent: false });
    }
  } catch {}
};

const playIgnitionSound = () => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.55);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 1.0);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.05);
  } catch {}
};

const shareMotoGpCard = async (r: RouteRecord) => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1100;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#06070a';
    ctx.fillRect(0, 0, 900, 1100);
    const grad = ctx.createLinearGradient(0, 0, 900, 1100);
    grad.addColorStop(0, 'rgba(34,211,238,0.18)');
    grad.addColorStop(1, 'rgba(16,185,129,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(32, 32, 836, 1036);

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, 836, 1036);

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('MOTOROTA TFT · SÜRÜŞ KARNESİ', 76, 115);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText(`${r.startLocation} → ${r.endLocation}`.slice(0, 28), 76, 195);

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '24px monospace';
    ctx.fillText(new Date(r.startTime).toLocaleString('tr-TR'), 76, 242);

    const cards = [
      { label: 'MESAFE', val: `${r.distanceKm.toFixed(1)} KM`, color: '#34d399', x: 76, y: 310 },
      { label: 'SÜRE', val: `${r.durationMin} DK`, color: '#ffffff', x: 470, y: 310 },
      { label: 'MAX HIZ', val: `${Math.round(r.maxSpeed)} KM/H`, color: '#f59e0b', x: 76, y: 540 },
      { label: 'MAX YATIŞ', val: `${Math.round(r.maxLean)}°`, color: '#22d3ee', x: 470, y: 540 }
    ];
    cards.forEach(c => {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(c.x, c.y, 354, 190);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(c.label, c.x + 28, c.y + 52);
      ctx.fillStyle = c.color;
      ctx.font = 'bold 64px sans-serif';
      ctx.fillText(c.val, c.x + 28, c.y + 142);
    });

    ctx.fillStyle = 'rgba(244,63,94,0.16)';
    ctx.fillRect(76, 780, 748, 150);
    ctx.fillStyle = '#fb7185';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('EN İYİ VİRAJ PUANI', 106, 835);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(r.bestCornerGrade ? `SINIF ${r.bestCornerGrade} · ${Math.round(r.bestCornerLean || r.maxLean)}° YATIŞ` : `MAX ${Math.round(r.maxLean)}° YATIŞ`, 106, 902);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '22px monospace';
    ctx.fillText(`ORT. HIZ: ${r.avgSpeed} KM/H`, 76, 1005);

    const blob: Blob | null = await new Promise(res => canvas.toBlob(res, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'motorota-karne.png', { type: 'image/png' });
    if (navigator.share && (navigator as any).canShare?.({ files: [file] })) {
      await navigator.share({ title: 'MotoRota Sürüş Karnesi', text: `${r.startLocation} → ${r.endLocation} (${r.distanceKm.toFixed(1)} km)`, files: [file] });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'motorota-karne.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch {}
};

// =========================================================================
// KONTAK AÇILIŞ SEKANSI (0 -> 299 -> 0)
// =========================================================================
const IgnitionOverlay = ({ onDone }: { onDone: () => void }) => {
  const [val, setVal] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    playIgnitionSound();
    try { (navigator as any).vibrate?.([25, 35, 50]); } catch {}
    const start = performance.now();
    let raf = 0;
    const safety = window.setTimeout(() => doneRef.current(), 1350);
    const tick = (now: number) => {
      const t = (now - start) / 1200;
      if (t >= 1) { setVal(0); doneRef.current(); return; }
      const v = t < 0.52 ? Math.round((t / 0.52) * 299) : Math.round((1 - (t - 0.52) / 0.48) * 299);
      setVal(Math.max(0, Math.min(299, v)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(safety); };
  }, []);

  const pct = (val / 299) * 100;
  return (
    <div onClick={() => doneRef.current()} className="fixed inset-0 z-[200] bg-black text-white flex flex-col items-center justify-center p-6 select-none cursor-pointer">
      <div className="text-[11px] font-mono font-black tracking-[0.45em] text-cyan-400 mb-3 animate-pulse">MOTOROTA TFT · SİSTEM KONTROL</div>
      <div className="text-[7.5rem] sm:text-[10rem] font-['Chakra_Petch'] font-black leading-none tracking-tighter text-white drop-shadow-[0_0_25px_rgba(34,211,238,0.6)]">{val}</div>
      <div className="w-64 h-2.5 rounded-full bg-white/10 overflow-hidden mt-4">
        <div className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[10px] font-mono tracking-[0.35em] opacity-55 mt-4">GPS · JİROSKOP · HAVA RADARI HAZIR</div>
    </div>
  );
};

// =========================================================================
// CANLI YATIŞ KENAR IŞIĞI (DYNAMIC LEAN GLOW)
// =========================================================================
const LeanGlowOverlay = ({ leanAngle }: { leanAngle: number }) => {
  const abs = Math.abs(leanAngle);
  if (abs < 7) return null;
  const isLeft = leanAngle < 0;
  const intensity = Math.min(0.85, (abs - 6) / 38);
  const color = abs >= 35 ? 'rgba(244,63,94,0.95)' : abs >= 24 ? 'rgba(245,158,11,0.9)' : 'rgba(34,211,238,0.85)';
  return (
    <div
      className="fixed inset-y-0 z-[80] pointer-events-none transition-all duration-100"
      style={{
        left: isLeft ? 0 : 'auto',
        right: isLeft ? 'auto' : 0,
        width: `${Math.min(72, 18 + abs * 1.2)}px`,
        opacity: intensity,
        background: `linear-gradient(${isLeft ? 'to right' : 'to left'}, ${color}, transparent)`
      }}
    />
  );
};

// =========================================================================
// YAĞMUR / ELDİVEN SÜRÜŞ KİLİDİ (1.5 SN BASILI TUTUNCA AÇILIR)
// =========================================================================
const RideLockOverlay = ({ onUnlock, tapFeedback }: { onUnlock: () => void; tapFeedback: () => void }) => {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);

  const startHold = () => {
    const start = Date.now();
    timerRef.current = window.setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / 1400) * 100);
      setProgress(p);
      if (p >= 100) {
        if (timerRef.current) clearInterval(timerRef.current);
        tapFeedback();
        onUnlock();
      }
    }, 40);
  };

  const cancelHold = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setProgress(0);
  };

  return (
    <div className="fixed inset-0 z-[160] bg-transparent flex flex-col items-center justify-end pb-8 pointer-events-auto select-none">
      <button
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        className="relative overflow-hidden px-6 py-3.5 rounded-full bg-black/85 border-2 border-amber-400 text-amber-300 font-black text-xs tracking-wider flex items-center gap-2 shadow-[0_0_30px_rgba(245,158,11,0.45)]"
      >
        <div className="absolute inset-y-0 left-0 bg-amber-400/35 transition-all duration-75" style={{ width: `${progress}%` }} />
        <Lock size={16} className="relative z-10" />
        <span className="relative z-10">SÜRÜŞ KİLİDİ · AÇMAK İÇİN BASILI TUT</span>
      </button>
    </div>
  );
};

const VisorOverlay = ({ windChill, apparentWind, rainProb, onClose, windDir, speed, leanAngle, topAlert, tapFeedback }: any) => {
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
        <span className="text-sm font-bold uppercase tracking-[0.5em] text-white/40 mt-2">KM/H · {Math.abs(leanAngle)}°</span>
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

const ParkRouteModal = ({
  isOpen, onClose, coords, parkedSpot, autoParkEnabled, onSaveParkNow, onClearPark,
  isRecording, activeRideInfo, onStartRide, onStopAndSaveRide,
  routeHistory, onDeleteRoute, onClearHistory,
  maintenance, onResetChain, onResetOil, isDark, tapFeedback
}: any) => {
  const [copied, setCopied] = useState(false);
  if (!isOpen) return null;

  let distLabel = '';
  let dirLabel = '';
  if (parkedSpot && coords) {
    const km = haversineKm(coords.lat, coords.lng, parkedSpot.lat, parkedSpot.lng);
    distLabel = km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
    dirLabel = bearingToDir(calculateBearing(coords.lat, coords.lng, parkedSpot.lat, parkedSpot.lng));
  }

  const chainUsed = Math.max(0, maintenance.totalKm - maintenance.lastChainKm);
  const chainLeft = Math.max(0, maintenance.chainIntervalKm - chainUsed);
  const chainPct = Math.max(0, Math.min(100, (chainLeft / maintenance.chainIntervalKm) * 100));

  const oilUsed = Math.max(0, maintenance.totalKm - maintenance.lastOilKm);
  const oilLeft = Math.max(0, maintenance.oilIntervalKm - oilUsed);
  const oilPct = Math.max(0, Math.min(100, (oilLeft / maintenance.oilIntervalKm) * 100));

  const handleOpenNav = () => {
    if (!parkedSpot) return;
    tapFeedback();
    window.location.href = `geo:${parkedSpot.lat},${parkedSpot.lng}?q=${parkedSpot.lat},${parkedSpot.lng}(Motosiklet)`;
  };

  const handleSharePark = async () => {
    if (!parkedSpot) return;
    tapFeedback();
    const txt = `Motosiklet Park Konumu: ${parkedSpot.locationName} (${parkedSpot.lat.toFixed(6)}, ${parkedSpot.lng.toFixed(6)})`;
    if (navigator.share) { try { await navigator.share({ title: 'Park Konumum', text: txt }); return; } catch {} }
    navigator.clipboard?.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fmtDate = (ts: number) => new Date(ts).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-xl flex items-end sm:items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div className={`animate-modal-spring w-full max-w-md max-h-[90dvh] rounded-[2rem] border-2 border-emerald-500/50 overflow-hidden flex flex-col shadow-[0_0_50px_rgba(16,185,129,0.28)] ${isDark ? 'bg-[#0d1210] text-white' : 'bg-white text-slate-950'}`} onClick={e => e.stopPropagation()}>
        <div className={`px-5 py-4 flex items-center justify-between border-b ${isDark ? 'border-white/10 bg-emerald-500/10' : 'border-slate-200 bg-emerald-50'}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-black flex items-center justify-center font-black"><Route size={20} /></div>
            <div>
              <div className="text-base font-black tracking-wide">PARK · GÜZERGAH · BAKIM</div>
              <div className="text-[11px] opacity-65">{autoParkEnabled ? 'Oto-park, karne & zincir sayacı aktif' : 'Manuel kayıt modu'}</div>
            </div>
          </div>
          <button onClick={() => { tapFeedback(); onClose(); }} className="tactile-btn w-10 h-10 rounded-xl bg-current/10 flex items-center justify-center"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
          {/* PARK KONUMU KARTI */}
          <div className={`p-4 rounded-2xl border-2 space-y-3 ${parkedSpot ? (isDark ? 'bg-emerald-950/35 border-emerald-500/45' : 'bg-emerald-50 border-emerald-300') : (isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200')}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 text-emerald-400"><MapPin size={14} /> KAYITLI PARK YERİ</span>
              {parkedSpot && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">{parkedSpot.autoSaved ? 'OTOMATİK' : 'MANUEL'}</span>}
            </div>
            {parkedSpot ? (
              <>
                <div>
                  <div className="text-base font-black">{parkedSpot.locationName}</div>
                  <div className="text-xs opacity-65 mt-0.5 flex items-center gap-2 font-mono">
                    <span>{fmtDate(parkedSpot.timestamp)}</span>
                    {distLabel && <span className="text-emerald-400 font-bold">· {distLabel} {dirLabel}</span>}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={handleOpenNav} className="tactile-btn h-11 rounded-xl bg-emerald-500 text-black font-black text-xs flex items-center justify-center gap-1"><Navigation size={15} /> YOL TARİFİ</button>
                  <button onClick={handleSharePark} className="tactile-btn h-11 rounded-xl bg-current/10 font-black text-xs flex items-center justify-center gap-1">{copied ? <Copy size={14} /> : <Share2 size={14} />} {copied ? 'KOPYA' : 'PAYLAŞ'}</button>
                  <button onClick={() => { tapFeedback(); onClearPark(); }} className="tactile-btn h-11 rounded-xl bg-rose-500/15 text-rose-400 font-black text-xs flex items-center justify-center gap-1"><Trash2 size={14} /> SİL</button>
                </div>
              </>
            ) : (
              <div className="text-xs opacity-65">Sürüşten sonra 45 sn durduğunda otomatik kaydedilir veya aşağıdan hemen kaydedebilirsin.</div>
            )}
            <button onClick={() => { tapFeedback(); onSaveParkNow(); }} className="tactile-btn w-full h-11 rounded-xl border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 font-black text-xs flex items-center justify-center gap-2">
              <MapPin size={15} /> ŞİMDİ PARK YERİNİ KAYDET
            </button>
          </div>

          {/* GPS BAĞLI AKILLI BAKIM & ZİNCİR SAYACI */}
          <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 text-amber-400"><Wrench size={14} /> AKILLI BAKIM SAYACI</span>
              <span className="text-[10px] font-mono opacity-60">TOPLAM {maintenance.totalKm.toFixed(1)} KM</span>
            </div>
            <div className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-xs font-black mb-1">
                  <span>Zincir Yağlama ({Math.round(chainLeft)} km kaldı)</span>
                  <button onClick={() => { tapFeedback(); onResetChain(); }} className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-black text-[10px] font-black">YAĞLADIM</button>
                </div>
                <div className="w-full h-2 rounded-full bg-current/10 overflow-hidden"><div className={`h-full rounded-full ${chainLeft < 60 ? 'bg-rose-500' : 'bg-amber-400'}`} style={{ width: `${chainPct}%` }} /></div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs font-black mb-1">
                  <span>Motor Yağı ({Math.round(oilLeft)} km kaldı)</span>
                  <button onClick={() => { tapFeedback(); onResetOil(); }} className="px-2.5 py-0.5 rounded-lg bg-cyan-500 text-black text-[10px] font-black">DEĞİŞTİRDİM</button>
                </div>
                <div className="w-full h-2 rounded-full bg-current/10 overflow-hidden"><div className={`h-full rounded-full ${oilLeft < 200 ? 'bg-rose-500' : 'bg-cyan-400'}`} style={{ width: `${oilPct}%` }} /></div>
              </div>
            </div>
          </div>

          {/* AKTİF SÜRÜŞ KAYDI */}
          <div className={`p-4 rounded-2xl border space-y-2.5 ${isRecording ? 'border-rose-500/60 bg-rose-950/25' : (isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200')}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isRecording ? 'bg-rose-500 animate-ping' : 'bg-slate-500'}`} />
                {isRecording ? 'GÜZERGAH KAYDEDİLİYOR' : 'AKTİF SÜRÜŞ KAYDI'}
              </span>
              {isRecording && <span className="text-xs font-mono font-black text-rose-300">{activeRideInfo.distanceKm.toFixed(1)} km · {activeRideInfo.durationMin} dk</span>}
            </div>
            {isRecording ? (
              <button onClick={() => { tapFeedback(); onStopAndSaveRide(); }} className="tactile-btn w-full h-11 rounded-xl bg-rose-600 text-white font-black text-xs flex items-center justify-center gap-2"><Square size={14} /> SÜRÜŞÜ BİTİR & GEÇMİŞE KAYDET</button>
            ) : (
              <button onClick={() => { tapFeedback(); onStartRide(); }} className="tactile-btn w-full h-11 rounded-xl bg-cyan-500 text-black font-black text-xs flex items-center justify-center gap-2"><Play size={14} /> MANUEL SÜRÜŞ KAYDI BAŞLAT</button>
            )}
          </div>

          {/* GEÇMİŞ GÜZERGAHLAR + MOTOGP KARNESİ PAYLAŞ */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-black uppercase tracking-widest opacity-55">GEÇMİŞ GÜZERGAHLAR ({routeHistory.length})</span>
              {routeHistory.length > 0 && <button onClick={() => { tapFeedback(); onClearHistory(); }} className="text-[10px] font-black text-rose-400">TÜMÜNÜ SİL</button>}
            </div>
            {routeHistory.length === 0 ? (
              <div className={`p-4 rounded-2xl border text-center text-xs opacity-55 ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                Henüz kayıtlı güzergah yok. Hareket ettiğinde otomatik kaydedilir ve park edince MotoGP karnesiyle buraya eklenir.
              </div>
            ) : (
              routeHistory.map((r: RouteRecord) => (
                <div key={r.id} className={`p-3.5 rounded-2xl border space-y-2 ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-black truncate flex items-center gap-1.5">
                        <span>{r.startLocation} → {r.endLocation}</span>
                        {r.bestCornerGrade && <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-black">VİRAJ {r.bestCornerGrade}</span>}
                      </div>
                      <div className="text-[10px] font-mono opacity-55 flex items-center gap-1 mt-0.5"><Clock size={10} /> {fmtDate(r.startTime)}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => { tapFeedback(); shareMotoGpCard(r); }} className="tactile-btn h-8 px-2.5 rounded-lg bg-cyan-500/20 text-cyan-300 font-black text-[10px] flex items-center gap-1"><Image size={12} /> KARNE</button>
                      <button onClick={() => { tapFeedback(); onDeleteRoute(r.id); }} className="tactile-btn w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  {r.waypoints.length > 2 && <div className="text-[10px] opacity-65 truncate">Güzergah: {r.waypoints.join(' · ')}</div>}
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    <div className="rounded-xl bg-current/5 py-1.5"><div className="text-[9px] opacity-50 font-bold">MESAFE</div><div className="text-xs font-black text-emerald-400">{r.distanceKm.toFixed(1)} km</div></div>
                    <div className="rounded-xl bg-current/5 py-1.5"><div className="text-[9px] opacity-50 font-bold">SÜRE</div><div className="text-xs font-black">{r.durationMin} dk</div></div>
                    <div className="rounded-xl bg-current/5 py-1.5"><div className="text-[9px] opacity-50 font-bold">MAX HIZ</div><div className="text-xs font-black text-amber-400">{Math.round(r.maxSpeed)}</div></div>
                    <div className="rounded-xl bg-current/5 py-1.5"><div className="text-[9px] opacity-50 font-bold">MAX YATIŞ</div><div className="text-xs font-black text-cyan-400">{Math.round(r.maxLean)}°</div></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const DetailOverlay = ({ type, data, onClose, isDark, tapFeedback }: any) => {
  if (!type) return null;
  const rainyDirs = data.stations?.filter((s: StationData) => s.rainProb > 30).map((s: StationData) => s.direction) || [];
  return (
    <div className="fixed inset-0 z-[105] flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-xl" onClick={onClose}>
      <div className={`animate-modal-spring w-full max-w-md max-h-[88vh] rounded-[2rem] shadow-2xl flex flex-col overflow-hidden border-2 ${isDark ? 'bg-[#121216] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'}`} onClick={e => e.stopPropagation()}>
        <div className={`p-4 flex justify-between items-center border-b ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
          <h2 className="text-base font-black flex items-center gap-2">
            {type === 'weather' && <><Scan size={18} className="text-cyan-400" /> Etrafım & 3 Saatlik Hava</>}
            {type === 'copilot' && <><ShieldCheck size={18} className="text-amber-400" /> Yol, Tutuş & Güvenlik</>}
            {type === 'speed' && <><Gauge size={18} className="text-purple-400" /> Sürüş Performansı</>}
          </h2>
          <button onClick={() => { tapFeedback(); onClose(); }} className="tactile-btn w-10 h-10 rounded-xl bg-current/10 flex items-center justify-center"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
          {type === 'copilot' && (
            <div className="space-y-3">
              <div className={`p-4 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between"><span className="text-xs font-black opacity-60">ASFALT TUTUŞ ENDEKSİ</span><span className={`text-xl font-black ${data.gripIndex.color}`}>%{data.gripIndex.score}</span></div>
                <div className="w-full h-2.5 rounded-full bg-current/10 mt-2 overflow-hidden"><div className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400" style={{ width: `${data.gripIndex.score}%` }} /></div>
                <p className="mt-2 text-xs font-bold opacity-80">{data.gripIndex.label} · {data.analysis.message}</p>
              </div>
              {data.alerts?.map((a: SafetyAlert) => (
                <div key={a.id} className={`p-3.5 rounded-2xl border-2 ${a.bgClass} ${a.borderClass}`}><div className={`text-xs font-black ${a.textClass}`}>{a.title}</div><div className="text-xs text-white/80 mt-0.5">{a.detail}</div></div>
              ))}
            </div>
          )}
          {type === 'weather' && (
            <>
              <div className={`p-4 rounded-2xl border text-center ${isDark ? 'bg-cyan-950/30 border-cyan-500/25' : 'bg-cyan-50 border-cyan-200'}`}>
                <div className="text-xl font-black">{rainyDirs.length > 0 ? `${rainyDirs.join(', ')} YÖNÜNDE YAĞIŞ` : 'ETRAFIN 50 KM TEMİZ'}</div>
                <div className="mt-1.5 flex justify-center gap-4 text-xs font-bold opacity-75">
                  <span className="flex items-center gap-1"><Wind size={13} /> Darbe {Math.round(data.weather?.windGusts || 0)} km/s</span>
                  <span className="flex items-center gap-1"><Eye size={13} /> Görüş {data.weather ? (data.weather.visibility / 1000).toFixed(1) : '--'} km</span>
                  <span className="flex items-center gap-1"><Droplets size={13} /> Nem %{data.weather?.humidity || 0}</span>
                </div>
              </div>
              {data.weather?.hourly?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-black uppercase tracking-widest opacity-50 px-1">ÖNÜMÜZDEKİ 3 SAAT (NASIL OLACAK?)</div>
                  <div className="grid grid-cols-3 gap-2">
                    {data.weather.hourly.map((h: HourlyPoint, i: number) => (
                      <div key={i} className={`p-3 rounded-2xl border flex flex-col items-center gap-1 ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                        <span className="text-xs font-mono opacity-60">{h.timeLabel}</span>
                        <span className="text-xl font-black">{Math.round(h.temp)}°</span>
                        <span className={`text-xs font-black ${h.rainProb > 30 ? 'text-cyan-400' : 'text-emerald-400'}`}>%{h.rainProb} yağış</span>
                        <span className="text-[10px] opacity-60">Darbe {Math.round(h.windGusts)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <div className="text-[10px] font-black uppercase tracking-widest opacity-50 px-1">50 KM 4 YÖN İSTASYONLARI</div>
                {data.stations?.map((s: StationData, i: number) => (
                  <div key={i} className={`flex justify-between items-center p-3.5 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                    <div>
                      <div className="text-xs font-black">{s.direction} · {s.name}</div>
                      <div className="text-[10px] opacity-55">Rüzgar {Math.round(s.windSpeed)} · Darbe {Math.round(s.windGusts)} km/s</div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-black">{Math.round(s.temp)}°</div>
                      <div className={`text-xs font-black ${s.rainProb > 30 ? 'text-cyan-400' : 'text-emerald-400'}`}>%{s.rainProb}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {type === 'speed' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50">MAX HIZ</div><div className="text-2xl font-black">{Math.round(data.maxSpeed)} <span className="text-xs opacity-50">km/h</span></div></div>
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50">MESAFE</div><div className="text-2xl font-black">{data.tripDistance.toFixed(1)} <span className="text-xs opacity-50">km</span></div></div>
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50">0-60 KM/H</div><div className="text-2xl font-black text-cyan-400">{data.time0to60 ? `${data.time0to60.toFixed(1)}s` : '--'}</div></div>
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50">0-100 KM/H</div><div className="text-2xl font-black text-rose-400">{data.time0to100 ? `${data.time0to100.toFixed(1)}s` : '--'}</div></div>
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50">MAX YATIŞ L/R</div><div className="text-xl font-black">{Math.round(data.maxLeanL)}° / {Math.round(data.maxLeanR)}°</div></div>
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}><div className="text-[10px] font-bold opacity-50">MAX G · RAKIM</div><div className="text-xl font-black">{data.maxGForce.toFixed(2)}G · {Math.round(data.weather?.elevation || 0)}m</div></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [isBooting, setIsBooting] = useState(true);
  const [cockpitMode, setCockpitMode] = useState<CockpitMode>(() => (localStorage.getItem('motoCockpitV2') as CockpitMode) || 'minimal');
  const [switchFlash, setSwitchFlash] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showParkRoute, setShowParkRoute] = useState(false);
  const [isDark, setIsDark] = useState(() => localStorage.getItem('motoTheme') !== 'light');
  const [nightVision, setNightVision] = useState(() => localStorage.getItem('motoNightVision') === 'on');
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(() => localStorage.getItem('motoVoice') !== 'off');
  const [autoParkEnabled, setAutoParkEnabled] = useState(() => localStorage.getItem('motoAutoPark') !== 'off');
  const [autoRideLock, setAutoRideLock] = useState(() => localStorage.getItem('motoAutoRideLock') === 'on');
  const [isRideLocked, setIsRideLocked] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const [locStatus, setLocStatus] = useState('Konum alınıyor...');

  const [parkedSpot, setParkedSpot] = useState<ParkedSpot | null>(() => {
    try { const raw = localStorage.getItem('motoParkedSpotV1'); return raw ? JSON.parse(raw) : null; } catch { return null; }
  });
  const [routeHistory, setRouteHistory] = useState<RouteRecord[]>(() => {
    try { const raw = localStorage.getItem('motoRouteHistoryV1'); return raw ? JSON.parse(raw) : []; } catch { return []; }
  });
  const [maintenance, setMaintenance] = useState<MaintenanceData>(() => {
    try {
      const raw = localStorage.getItem('motoMaintenanceV1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return { totalKm: 0, lastChainKm: 0, chainIntervalKm: 500, lastOilKm: 0, oilIntervalKm: 3000 };
  });
  const [isRecording, setIsRecording] = useState(false);
  const [activeRideInfo, setActiveRideInfo] = useState({ distanceKm: 0, durationMin: 0 });
  const [cornerToast, setCornerToast] = useState<{ grade: 'S' | 'A' | 'B'; lean: number } | null>(null);

  const [speed, setSpeed] = useState(0);
  const [maxSpeed, setMaxSpeed] = useState(0);
  const [tripDistance, setTripDistance] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsHeading, setGpsHeading] = useState<number | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [compassOffset, setCompassOffset] = useState(() => parseInt(localStorage.getItem('compassOffset') || '0', 10));

  const [rawLean, setRawLean] = useState(0);
  const [leanZeroOffset, setLeanZeroOffset] = useState(() => parseFloat(localStorage.getItem('motoLeanZero') || '0'));
  const [maxLeanL, setMaxLeanL] = useState(0);
  const [maxLeanR, setMaxLeanR] = useState(0);
  const [gForce, setGForce] = useState(0);
  const [maxGForce, setMaxGForce] = useState(0);
  const [accelState, setAccelState] = useState('HAZIR');
  const [time0to60, setTime0to60] = useState<number | null>(null);
  const [time0to100, setTime0to100] = useState<number | null>(null);
  const accelStartRef = useRef<number | null>(null);

  const [fuelRangeKm, setFuelRangeKm] = useState(() => parseInt(localStorage.getItem('motoFuelRange') || '280', 10));
  const [fuelUsedKm, setFuelUsedKm] = useState(() => parseFloat(localStorage.getItem('motoFuelUsed') || '0'));
  const rideStartRef = useRef(Date.now());
  const [rideMinutes, setRideMinutes] = useState(0);
  const fatigueSpokenRef = useRef(false);

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aheadWeather, setAheadWeather] = useState<WeatherData | null>(null);
  const [nearbyStations, setNearbyStations] = useState<StationData[]>([]);
  const [locationName, setLocationName] = useState("");
  const [analysis, setAnalysis] = useState<CoPilotAnalysis>(analyzeConditions(null));
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [time, setTime] = useState(new Date());
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [expandedView, setExpandedView] = useState<string | null>(null);
  const [isVisorMode, setIsVisorMode] = useState(false);

  const lastLocationUpdate = useRef(0);
  const lastTimeRef = useRef(Date.now());
  const lastAheadCheck = useRef(0);
  const lastAlertTime = useRef(0);
  const lastCoordRef = useRef<{ lat: number; lng: number } | null>(null);
  const locationNameRef = useRef("");
  const speedRef = useRef(0);
  const hasRiddenRef = useRef(false);
  const stoppedSinceRef = useRef<number | null>(null);
  const cornerPeakRef = useRef(0);
  const activeRideRef = useRef<{
    startTime: number;
    distanceKm: number;
    maxSpeed: number;
    maxLean: number;
    bestCornerGrade?: 'S' | 'A' | 'B';
    bestCornerLean?: number;
    startLocation: string;
    waypoints: string[];
  } | null>(null);

  const tapFeedback = () => { try { (navigator as any).vibrate?.(18); } catch {} };

  const persistParkedSpot = (spot: ParkedSpot | null) => {
    setParkedSpot(spot);
    if (spot) localStorage.setItem('motoParkedSpotV1', JSON.stringify(spot));
    else localStorage.removeItem('motoParkedSpotV1');
  };

  const saveParkAt = (lat: number, lng: number, autoSaved: boolean) => {
    const spot: ParkedSpot = {
      lat, lng,
      locationName: locationNameRef.current || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      timestamp: Date.now(),
      autoSaved
    };
    persistParkedSpot(spot);
    if (autoSaved && notifEnabled) {
      sendPushNotification('Otomatik Park Kaydedildi', `${spot.locationName} konumuna park edildi.`);
    }
  };

  const startRideRecording = () => {
    if (activeRideRef.current) return;
    const startLoc = locationNameRef.current || 'Başlangıç Noktası';
    activeRideRef.current = {
      startTime: Date.now(),
      distanceKm: 0,
      maxSpeed: speedRef.current,
      maxLean: 0,
      startLocation: startLoc,
      waypoints: [startLoc]
    };
    setIsRecording(true);
    setActiveRideInfo({ distanceKm: 0, durationMin: 0 });
  };

  const finalizeRideRecording = (forceSave = false) => {
    const ride = activeRideRef.current;
    if (!ride) return;
    const endTime = Date.now();
    const durationMin = Math.max(1, Math.round((endTime - ride.startTime) / 60000));
    const endLoc = locationNameRef.current || ride.waypoints[ride.waypoints.length - 1] || 'Bitiş Noktası';
    const waypoints = ride.waypoints[ride.waypoints.length - 1] === endLoc ? ride.waypoints : [...ride.waypoints, endLoc];

    if (forceSave || ride.distanceKm >= 0.1 || durationMin >= 1) {
      const avgSpeed = ride.distanceKm > 0 ? Math.round(ride.distanceKm / (durationMin / 60)) : 0;
      const record: RouteRecord = {
        id: `${ride.startTime}-${Math.random().toString(36).slice(2, 6)}`,
        startTime: ride.startTime,
        endTime,
        durationMin,
        distanceKm: Number(ride.distanceKm.toFixed(2)),
        maxSpeed: ride.maxSpeed,
        avgSpeed,
        maxLean: ride.maxLean,
        bestCornerGrade: ride.bestCornerGrade,
        bestCornerLean: ride.bestCornerLean,
        startLocation: ride.startLocation,
        endLocation: endLoc,
        waypoints: waypoints.slice(0, 8)
      };
      setRouteHistory(prev => {
        const next = [record, ...prev].slice(0, 30);
        localStorage.setItem('motoRouteHistoryV1', JSON.stringify(next));
        return next;
      });
    }
    activeRideRef.current = null;
    setIsRecording(false);
    setActiveRideInfo({ distanceKm: 0, durationMin: 0 });
  };

  const handleSelectMode = (mode: CockpitMode) => {
    if (mode === cockpitMode) return;
    try { (navigator as any).vibrate?.([20, 30, 35]); } catch {}
    setSwitchFlash(true);
    setCockpitMode(mode);
    localStorage.setItem('motoCockpitV2', mode);
    setTimeout(() => setSwitchFlash(false), 480);
  };

  const fetchFullWeatherAt = async (lat: number, lng: number, notifyNow = false) => {
    lastLocationUpdate.current = Date.now();
    const [w, addr, stations] = await Promise.all([
      getWeatherForPoint(lat, lng, true),
      reverseGeocode(lat, lng),
      getNearbyStations(lat, lng)
    ]);
    setWeather(w);
    setLocationName(addr);
    locationNameRef.current = addr;
    if (activeRideRef.current && addr) {
      const wps = activeRideRef.current.waypoints;
      if (wps[wps.length - 1] !== addr && wps.length < 8) wps.push(addr);
      if (activeRideRef.current.startLocation === 'Başlangıç Noktası') activeRideRef.current.startLocation = addr;
    }
    setAnalysis(analyzeConditions(w));
    setNearbyStations(stations);
    setLocStatus(addr);

    if (notifyNow) {
      const rainy = stations.filter(s => s.rainProb > 30).map(s => s.direction);
      const summary = `${Math.round(w.temp)}° · Yağış %${w.rainProb} · Darbe ${Math.round(w.windGusts)} km/s · ${rainy.length ? `${rainy.join('/')} yağışlı` : 'Etrafın 50km temiz'}`;
      sendPushNotification(`MotoRota — ${addr}`, summary);
    }
  };

  const handleRequestLocation = () => {
    if (!navigator.geolocation) { setLocStatus('Konum desteklenmiyor'); return; }
    setLocStatus('GPS aranıyor...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        lastCoordRef.current = { lat: latitude, lng: longitude };
        fetchFullWeatherAt(latitude, longitude, notifEnabled);
      },
      () => setLocStatus('Konum izni gerekli (tıkla)'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSaveParkNow = () => {
    if (lastCoordRef.current) { saveParkAt(lastCoordRef.current.lat, lastCoordRef.current.lng, false); return; }
    navigator.geolocation?.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      setCoords({ lat: latitude, lng: longitude });
      lastCoordRef.current = { lat: latitude, lng: longitude };
      saveParkAt(latitude, longitude, false);
    });
  };

  const handleToggleNotif = async () => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      const next = !notifEnabled;
      setNotifEnabled(next);
      if (next && weather) sendPushNotification(`MotoRota — ${locationName || 'Konum'}`, `${Math.round(weather.temp)}° · Yağış %${weather.rainProb} · Darbe ${Math.round(weather.windGusts)} km/s`);
      return;
    }
    const perm = await Notification.requestPermission();
    const ok = perm === 'granted';
    setNotifEnabled(ok);
    if (ok) { if (coords) fetchFullWeatherAt(coords.lat, coords.lng, true); else handleRequestLocation(); }
  };

  const speak = (text: string, force = false) => {
    if ((!isVoiceEnabled && !force) || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'tr-TR';
    window.speechSynthesis.speak(u);
  };

  useEffect(() => { localStorage.setItem('motoFuelRange', String(fuelRangeKm)); }, [fuelRangeKm]);
  useEffect(() => { localStorage.setItem('motoFuelUsed', fuelUsedKm.toFixed(2)); }, [fuelUsedKm]);
  useEffect(() => { localStorage.setItem('motoMaintenanceV1', JSON.stringify(maintenance)); }, [maintenance]);

  // Screen Wake Lock (Ekran Uyanık Tutma)
  useEffect(() => {
    let wakeLock: any = null;
    const req = async () => {
      try { if ('wakeLock' in navigator) wakeLock = await (navigator as any).wakeLock.request('screen'); } catch {}
    };
    req();
    const onVis = () => { if (document.visibilityState === 'visible') req(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); try { wakeLock?.release(); } catch {} };
  }, []);

  useEffect(() => {
    handleRequestLocation();
    const t = setInterval(() => {
      setTime(new Date());
      const mins = Math.floor((Date.now() - rideStartRef.current) / 60000);
      setRideMinutes(mins);
      if (mins >= 90 && !fatigueSpokenRef.current && hasRiddenRef.current) {
        fatigueSpokenRef.current = true;
        speak('90 dakikadır sürüyorsun, kısa bir mola vermen iyi olur.');
      }
      if (activeRideRef.current) {
        setActiveRideInfo({
          distanceKm: activeRideRef.current.distanceKm,
          durationMin: Math.max(0, Math.floor((Date.now() - activeRideRef.current.startTime) / 60000))
        });
      }
      if (autoParkEnabled && hasRiddenRef.current && stoppedSinceRef.current && lastCoordRef.current) {
        if (Date.now() - stoppedSinceRef.current >= 45000) {
          saveParkAt(lastCoordRef.current.lat, lastCoordRef.current.lng, true);
          finalizeRideRecording(false);
          hasRiddenRef.current = false;
          stoppedSinceRef.current = null;
        }
      }
    }, 1000);

    const onHide = () => {
      if (document.visibilityState === 'hidden' && autoParkEnabled && hasRiddenRef.current && speedRef.current < 8 && lastCoordRef.current) {
        saveParkAt(lastCoordRef.current.lat, lastCoordRef.current.lng, true);
        finalizeRideRecording(false);
        hasRiddenRef.current = false;
        stoppedSinceRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onHide); };
  }, [autoParkEnabled, notifEnabled]);

  useEffect(() => {
    const nav = navigator as any;
    nav?.getBattery?.().then((b: any) => { if (b) { setBatteryLevel(b.level * 100); b.addEventListener?.('levelchange', () => setBatteryLevel(b.level * 100)); } }).catch(() => {});
    const handler = (e: any) => { e.preventDefault(); setDeferredPrompt(e); };
    window.addEventListener('beforeinstallprompt' as any, handler);
    return () => window.removeEventListener('beforeinstallprompt' as any, handler);
  }, []);

  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if ((e as any).webkitCompassHeading) setDeviceHeading((e as any).webkitCompassHeading);
      else if (e.alpha !== null) setDeviceHeading(360 - e.alpha);
      const isLandscape = window.innerWidth > window.innerHeight;
      setRawLean(Math.max(-65, Math.min(65, Math.round(isLandscape ? (e.beta ?? 0) : (e.gamma ?? 0)))));
    };
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration;
      if (a && (a.x !== null || a.y !== null || a.z !== null)) {
        const mag = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2) / 9.81;
        const cleanG = mag < 0.08 ? 0 : Math.min(3.5, mag);
        setGForce(cleanG);
        setMaxGForce(prev => (cleanG > prev ? cleanG : prev));
      }
    };
    window.addEventListener('deviceorientation', onOrient);
    window.addEventListener('devicemotion', onMotion);
    return () => { window.removeEventListener('deviceorientation', onOrient); window.removeEventListener('devicemotion', onMotion); };
  }, []);

  // Yatış & Viraj Puanlayıcı (S / A / B)
  const leanAngle = Math.max(-60, Math.min(60, Math.round(rawLean - leanZeroOffset)));
  useEffect(() => {
    const abs = Math.abs(leanAngle);
    if (leanAngle < 0 && abs > maxLeanL) setMaxLeanL(abs);
    if (leanAngle > 0 && leanAngle > maxLeanR) setMaxLeanR(leanAngle);
    if (activeRideRef.current && abs > activeRideRef.current.maxLean) activeRideRef.current.maxLean = abs;

    if (abs >= 15) {
      if (abs > cornerPeakRef.current) cornerPeakRef.current = abs;
    } else if (abs < 6 && cornerPeakRef.current >= 15) {
      const peak = cornerPeakRef.current;
      cornerPeakRef.current = 0;
      const grade: 'S' | 'A' | 'B' = peak >= 35 ? 'S' : peak >= 25 ? 'A' : 'B';
      setCornerToast({ grade, lean: peak });
      setTimeout(() => setCornerToast(null), 4000);
      if (activeRideRef.current && (!activeRideRef.current.bestCornerLean || peak > activeRideRef.current.bestCornerLean)) {
        activeRideRef.current.bestCornerLean = peak;
        activeRideRef.current.bestCornerGrade = grade;
      }
    }
  }, [leanAngle, maxLeanL, maxLeanR]);

  useEffect(() => {
    let watchId: number;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(async (pos) => {
        const { speed: spd, heading: hdg, latitude, longitude } = pos.coords;
        const safeKmh = spd && spd * 3.6 >= 2 ? spd * 3.6 : 0;
        const now = Date.now(), dt = (now - lastTimeRef.current) / 1000;
        lastTimeRef.current = now;
        speedRef.current = safeKmh;

        const prevC = lastCoordRef.current;
        const nextC = { lat: latitude, lng: longitude };
        lastCoordRef.current = nextC;
        setCoords(nextC);
        setSpeed(safeKmh);
        setMaxSpeed(prev => (safeKmh > prev ? safeKmh : prev));
        setGpsHeading(hdg);

        if (autoRideLock && safeKmh >= 20 && !isRideLocked) setIsRideLocked(true);

        let dKm = 0;
        if (prevC) {
          const step = haversineKm(prevC.lat, prevC.lng, latitude, longitude);
          if (step >= 0.005 && step <= 0.8) dKm = step;
        }
        if (dKm === 0 && safeKmh > 5) dKm = safeKmh * (dt / 3600);

        if (safeKmh > 5 || dKm >= 0.01) {
          setTripDistance(prev => prev + dKm);
          setFuelUsedKm(prev => prev + dKm);
          setMaintenance(prev => ({ ...prev, totalKm: prev.totalKm + dKm }));
        }

        if (safeKmh >= 8 && !activeRideRef.current) startRideRecording();
        if (activeRideRef.current) {
          if (dKm > 0 && (safeKmh > 3 || dKm >= 0.01)) activeRideRef.current.distanceKm += dKm;
          if (safeKmh > activeRideRef.current.maxSpeed) activeRideRef.current.maxSpeed = safeKmh;
        }

        if (safeKmh >= 15) { hasRiddenRef.current = true; stoppedSinceRef.current = null; }
        else if (safeKmh < 3 && hasRiddenRef.current) { if (!stoppedSinceRef.current) stoppedSinceRef.current = now; }
        else if (safeKmh >= 5) { stoppedSinceRef.current = null; }

        if (safeKmh <= 2) { accelStartRef.current = null; setAccelState('HAZIR'); }
        else if (safeKmh > 3 && accelStartRef.current === null && accelState === 'HAZIR') {
          accelStartRef.current = now; setAccelState('ÖLÇÜM'); setTime0to60(null); setTime0to100(null);
        } else if (accelStartRef.current !== null) {
          const elapsed = (now - accelStartRef.current) / 1000;
          if (safeKmh >= 60 && time0to60 === null) setTime0to60(elapsed);
          if (safeKmh >= 100) { setTime0to100(elapsed); accelStartRef.current = null; setAccelState('TAMAM'); }
        }
        if (now - lastLocationUpdate.current > 300000) fetchFullWeatherAt(latitude, longitude, notifEnabled);
        if (safeKmh > 20 && now - lastAheadCheck.current > 300000 && hdg !== null) {
          lastAheadCheck.current = now;
          const dest = calculateDestination(latitude, longitude, hdg, 10);
          getWeatherForPoint(dest.lat, dest.lng, false).then(setAheadWeather);
        }
      }, () => {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 });
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId); };
  }, [accelState, time0to60, notifEnabled, autoRideLock, isRideLocked]);

  const effectiveHeading = (speed > 5 && gpsHeading !== null && !isNaN(gpsHeading)) ? gpsHeading : ((deviceHeading + compassOffset + 360) % 360);
  const apparentWind = weather ? calculateApparentWind(speed, effectiveHeading, weather.windSpeed, weather.windDirection) : 0;
  const windChill = weather ? calculateWindChill(weather.temp, apparentWind) : (weather?.temp || 0);
  const gripIndex = calculateGripIndex(weather, windChill);
  const sunsetInfo = getSunsetInfo(weather?.sunset, time);
  const remainingKm = Math.max(0, fuelRangeKm - fuelUsedKm);
  const fuelPct = Math.max(0, Math.min(100, (remainingKm / fuelRangeKm) * 100));
  const chainLeftKm = Math.max(0, maintenance.chainIntervalKm - Math.max(0, maintenance.totalKm - maintenance.lastChainKm));
  const gearAdvice = getGearAdvice(weather, windChill);
  const safetyAlerts = buildSafetyAlerts(weather, aheadWeather, apparentWind, sunsetInfo.soon, remainingKm, chainLeftKm);
  const topAlert = safetyAlerts[0] || null;

  const handleSpeakSummary = () => {
    if (!weather) { speak('Konum henüz alınmadı, lütfen konum izni verin.', true); return; }
    const rainy = nearbyStations.filter(s => s.rainProb > 30).map(s => s.direction);
    const around = rainy.length ? `${rainy.join(' ve ')} yönünde yağış var.` : 'Etrafın elli kilometre temiz.';
    speak(`${locationName || 'Konumun'}. Sıcaklık ${Math.round(weather.temp)} derece, rüzgar darbesi ${Math.round(weather.windGusts)} kilometre. Asfalt tutuşu yüzde ${gripIndex.score}. ${around}`, true);
  };

  useEffect(() => {
    if (!topAlert) return;
    const now = Date.now();
    if (now - lastAlertTime.current < 180000) return;
    if (notifEnabled) sendPushNotification('MotoRota Sürüş Uyarısı', `${topAlert.title} — ${topAlert.detail}`);
    if (speed > 25) speak(topAlert.title);
    lastAlertTime.current = now;
  }, [topAlert, notifEnabled, speed]);

  const cockpitProps = {
    speed, maxSpeed, tripDistance, weather, nearbyStations, apparentWind, windChill, gripIndex,
    analysis, topAlert, safetyAlerts, effectiveHeading, isDark, time, batteryLevel,
    locationName, locStatus, notifEnabled, isRecording, parkedSpot, deferredPrompt, tapFeedback,
    leanAngle, maxLeanL, maxLeanR, gForce, maxGForce, accelState, time0to60, time0to100,
    sunsetInfo, fuelPct, remainingKm, rideMinutes, gearAdvice,
    onRequestLocation: handleRequestLocation,
    onToggleNotif: handleToggleNotif,
    onSpeakSummary: handleSpeakSummary,
    onOpenVisor: () => setIsVisorMode(true),
    onOpenSettings: () => setShowSettings(true),
    onOpenParkRoute: () => setShowParkRoute(true),
    onExpand: (t: string) => { setExpandedView(t); if (t === 'copilot') speak(`${analysis.roadCondition}. Asfalt tutuşu yüzde ${gripIndex.score}.`); }
  };

  const expandedData = { maxSpeed, tripDistance, weather, aheadWeather, apparentWind, windChill, gripIndex, analysis, stations: nearbyStations, alerts: safetyAlerts, time0to60, time0to100, maxLeanL, maxLeanR, maxGForce };

  return (
    <div
      className="w-full h-[100dvh] relative overflow-hidden bg-black"
      style={nightVision ? { filter: 'sepia(100%) hue-rotate(-52deg) saturate(520%) contrast(1.15)' } : undefined}
    >
      {isBooting && <IgnitionOverlay onDone={() => setIsBooting(false)} />}
      {switchFlash && <div className="animate-flash-sweep fixed inset-0 z-[150] pointer-events-none bg-gradient-to-tr from-cyan-500/40 via-white/30 to-amber-500/40" />}
      <LeanGlowOverlay leanAngle={leanAngle} />

      {cornerToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[145] animate-modal-spring px-5 py-2.5 rounded-full bg-black/90 border-2 border-rose-500 text-white font-black text-xs tracking-widest flex items-center gap-2 shadow-[0_0_30px_rgba(244,63,94,0.65)]">
          <Award size={18} className="text-amber-400" />
          <span>VİRAJ PUANI: {cornerToast.grade} · {cornerToast.lean}°</span>
        </div>
      )}

      {isRideLocked && <RideLockOverlay onUnlock={() => setIsRideLocked(false)} tapFeedback={tapFeedback} />}

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        cockpitMode={cockpitMode}
        onSelectMode={handleSelectMode}
        isDark={isDark}
        onToggleTheme={() => setIsDark(p => { const n = !p; localStorage.setItem('motoTheme', n ? 'dark' : 'light'); return n; })}
        nightVision={nightVision}
        onToggleNightVision={() => setNightVision(p => { const n = !p; localStorage.setItem('motoNightVision', n ? 'on' : 'off'); return n; })}
        isVoiceEnabled={isVoiceEnabled}
        onToggleVoice={() => setIsVoiceEnabled(p => { const n = !p; localStorage.setItem('motoVoice', n ? 'on' : 'off'); return n; })}
        onSpeakSummary={handleSpeakSummary}
        autoRideLock={autoRideLock}
        onToggleAutoRideLock={() => setAutoRideLock(p => { const n = !p; localStorage.setItem('motoAutoRideLock', n ? 'on' : 'off'); return n; })}
        onLockNow={() => setIsRideLocked(true)}
        compassOffset={compassOffset}
        setCompassOffset={setCompassOffset}
        fuelRangeKm={fuelRangeKm}
        setFuelRangeKm={setFuelRangeKm}
        onRefuel={() => { setFuelUsedKm(0); localStorage.setItem('motoFuelUsed', '0'); }}
        onCalibrateLean={() => { setLeanZeroOffset(rawLean); setMaxLeanL(0); setMaxLeanR(0); localStorage.setItem('motoLeanZero', String(rawLean)); }}
        autoParkEnabled={autoParkEnabled}
        onToggleAutoPark={() => setAutoParkEnabled(p => { const n = !p; localStorage.setItem('motoAutoPark', n ? 'on' : 'off'); return n; })}
        tapFeedback={tapFeedback}
      />

      <ParkRouteModal
        isOpen={showParkRoute}
        onClose={() => setShowParkRoute(false)}
        coords={coords}
        parkedSpot={parkedSpot}
        autoParkEnabled={autoParkEnabled}
        onSaveParkNow={handleSaveParkNow}
        onClearPark={() => persistParkedSpot(null)}
        isRecording={isRecording}
        activeRideInfo={activeRideInfo}
        onStartRide={startRideRecording}
        onStopAndSaveRide={() => finalizeRideRecording(true)}
        routeHistory={routeHistory}
        onDeleteRoute={(id: string) => setRouteHistory(prev => { const next = prev.filter(r => r.id !== id); localStorage.setItem('motoRouteHistoryV1', JSON.stringify(next)); return next; })}
        onClearHistory={() => { setRouteHistory([]); localStorage.removeItem('motoRouteHistoryV1'); }}
        maintenance={maintenance}
        onResetChain={() => setMaintenance(p => ({ ...p, lastChainKm: p.totalKm }))}
        onResetOil={() => setMaintenance(p => ({ ...p, lastOilKm: p.totalKm }))}
        isDark={isDark}
        tapFeedback={tapFeedback}
      />

      {expandedView && <DetailOverlay type={expandedView} data={expandedData} onClose={() => setExpandedView(null)} isDark={isDark} tapFeedback={tapFeedback} />}
      {isVisorMode && <VisorOverlay windChill={windChill} apparentWind={apparentWind} rainProb={weather?.rainProb || 0} onClose={() => setIsVisorMode(false)} windDir={(weather?.windDirection || 0) - effectiveHeading + 180} speed={speed} leanAngle={leanAngle} topAlert={topAlert} tapFeedback={tapFeedback} />}

      <div key={cockpitMode} className="w-full h-full">
        {cockpitMode === 'supersport' && <SupersportCockpit {...cockpitProps} />}
        {cockpitMode === 'adventure' && <AdventureCockpit {...cockpitProps} />}
        {cockpitMode === 'fighter' && <FighterHudCockpit {...cockpitProps} />}
        {cockpitMode === 'minimal' && <MinimalCockpit {...cockpitProps} />}
      </div>
    </div>
  );
};

export default App;
