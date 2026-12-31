import React from 'react';
import {
  Sun, Moon, Navigation2, Glasses, Settings, AlertTriangle,
  Scan, Volume2, VolumeX, X, Compass, Download,
  Fuel, Sunset, Shirt, RotateCcw,
  Bell, BellOff, MapPin, Route, Lock, Eye, Crosshair
} from 'lucide-react';
import { StationData, HourlyPoint } from './types';

export type CockpitMode = 'supersport' | 'adventure' | 'minimal' | 'fighter';

export const SettingsModal = ({
  isOpen, onClose, cockpitMode, onSelectMode, isDark, onToggleTheme,
  isVoiceEnabled, onToggleVoice, compassOffset, setCompassOffset,
  fuelRangeKm, setFuelRangeKm, onRefuel, onCalibrateLean,
  autoParkEnabled, onToggleAutoPark, nightVision, onToggleNightVision,
  autoRideLock, onToggleAutoRideLock, onLockNow, onSpeakSummary, tapFeedback
}: any) => {
  if (!isOpen) return null;

  const modes: { id: CockpitMode; title: string; sub: string; badge: string; accent: string; preview: string }[] = [
    { id: 'minimal', title: 'Minimal UHD (Önerilen)', sub: 'Etrafım K·G·D·B, 3 saatlik tahmin, tutuş % & oto-park', badge: 'UHD', accent: 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_25px_rgba(34,211,238,0.35)]', preview: 'from-cyan-400 via-blue-500 to-emerald-400' },
    { id: 'fighter', title: 'Savaş Uçağı (F-16 HUD)', sub: 'Fosfor yeşil yapay ufuk, kayan pusula şeridi & hedef kilidi', badge: 'HUD', accent: 'border-emerald-400 bg-emerald-500/15 shadow-[0_0_25px_rgba(52,211,153,0.4)]', preview: 'from-emerald-400 via-lime-400 to-green-500' },
    { id: 'adventure', title: 'Adventure Kadran', sub: 'SVG yay kadran, 50KM 4-yön radar, yakıt menzili & gün batımı', badge: 'TOURING', accent: 'border-amber-500 bg-amber-500/15 shadow-[0_0_25px_rgba(245,158,11,0.35)]', preview: 'from-amber-400 via-orange-500 to-cyan-400' },
    { id: 'supersport', title: 'Süpersport TFT', sub: 'MotoGP devir barı, canlı yatış açısı, 0-100 & G-metre', badge: 'YARIŞ', accent: 'border-rose-500 bg-rose-500/15 shadow-[0_0_25px_rgba(244,63,94,0.35)]', preview: 'from-emerald-400 via-amber-400 to-rose-600' }
  ];

  return (
    <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center p-3 sm:p-5" onClick={onClose}>
      <div className={`animate-modal-spring w-full max-w-md max-h-[92dvh] rounded-[2rem] border-2 overflow-hidden flex flex-col shadow-2xl ${isDark ? 'bg-[#101014] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-950'}`} onClick={e => e.stopPropagation()}>
        <div className={`px-5 py-4 flex items-center justify-between border-b ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center"><Settings size={20} className="text-cyan-400" /></div>
            <div><div className="text-base font-black tracking-wide">KOKPİT AYARLARI</div><div className="text-[11px] opacity-55">4 tema, gece görüşü, kilit & sensör</div></div>
          </div>
          <button onClick={() => { tapFeedback(); onClose(); }} className="tactile-btn w-11 h-11 rounded-2xl bg-current/10 flex items-center justify-center"><X size={22} /></button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3.5">
          <div className="space-y-2">
            <div className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 px-1">KOKPİT TASARIMI</div>
            {modes.map((m) => {
              const active = cockpitMode === m.id;
              return (
                <button key={m.id} onClick={() => { tapFeedback(); onSelectMode(m.id); onClose(); }} className={`tactile-btn w-full text-left p-3.5 rounded-2xl border-2 flex flex-col gap-1.5 ${active ? m.accent : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black">{m.title}</span>
                    <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${active ? 'bg-white text-black' : 'bg-current/10 opacity-70'}`}>{active ? 'AKTİF' : m.badge}</span>
                  </div>
                  <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${m.preview}`} />
                  <span className="text-xs opacity-65">{m.sub}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => { tapFeedback(); onToggleTheme(); }} className={`tactile-btn p-3.5 rounded-2xl border-2 flex items-center gap-2.5 ${isDark ? 'border-white/15 bg-white/5' : 'border-amber-400 bg-amber-50'}`}>
              {isDark ? <Moon size={19} className="text-cyan-400" /> : <Sun size={19} className="text-amber-500" />}
              <span className="text-xs font-black">{isDark ? 'GECE OLED' : 'GÜNDÜZ'}</span>
            </button>
            <button onClick={() => { tapFeedback(); onToggleNightVision(); }} className={`tactile-btn p-3.5 rounded-2xl border-2 flex items-center gap-2.5 ${nightVision ? 'border-rose-500 bg-rose-600/20 text-rose-300' : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
              <Eye size={19} className={nightVision ? 'text-rose-400' : 'opacity-50'} />
              <span className="text-xs font-black">{nightVision ? 'KIZILÖTESİ AÇIK' : 'GECE GÖRÜŞÜ'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => { tapFeedback(); onToggleVoice(); }} className={`tactile-btn p-3.5 rounded-2xl border-2 flex items-center gap-2.5 ${isVoiceEnabled ? 'border-emerald-500/60 bg-emerald-500/10' : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
              {isVoiceEnabled ? <Volume2 size={19} className="text-emerald-400" /> : <VolumeX size={19} className="opacity-40" />}
              <span className="text-xs font-black">{isVoiceEnabled ? 'İNTERKOM AÇIK' : 'SES KAPALI'}</span>
            </button>
            <button onClick={() => { tapFeedback(); onSpeakSummary(); onClose(); }} className="tactile-btn p-3.5 rounded-2xl border-2 border-cyan-500/50 bg-cyan-500/15 flex items-center gap-2 text-cyan-300">
              <Volume2 size={19} />
              <span className="text-xs font-black">SESLİ ÖZET OKU</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => { tapFeedback(); onToggleAutoRideLock(); }} className={`tactile-btn p-3.5 rounded-2xl border-2 flex items-center gap-2 text-left ${autoRideLock ? 'border-amber-400 bg-amber-500/15' : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
              <Lock size={18} className={autoRideLock ? 'text-amber-400 shrink-0' : 'opacity-45 shrink-0'} />
              <div className="min-w-0">
                <div className="text-[11px] font-black leading-tight">OTO KİLİT</div>
                <div className="text-[10px] opacity-60">{autoRideLock ? '20 km/s+ aktif' : 'Kapalı'}</div>
              </div>
            </button>
            <button onClick={() => { tapFeedback(); onClose(); onLockNow(); }} className="tactile-btn p-3.5 rounded-2xl border-2 border-white/15 bg-white/5 flex items-center gap-2">
              <Lock size={18} className="text-cyan-400 shrink-0" />
              <span className="text-xs font-black">ŞİMDİ KİLİTLE</span>
            </button>
          </div>

          <button onClick={() => { tapFeedback(); onToggleAutoPark(); }} className={`tactile-btn w-full p-3.5 rounded-2xl border-2 flex items-center justify-between text-left ${autoParkEnabled ? 'border-emerald-500/60 bg-emerald-500/10' : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
            <div>
              <div className="text-xs font-black flex items-center gap-1.5"><MapPin size={14} className="text-emerald-400" /> OTOMATİK PARK & ROTA KAYDI</div>
              <div className="text-[11px] opacity-65 mt-0.5">Sürüşten sonra 45 sn durunca park yeri ve güzergah kaydedilir</div>
            </div>
            <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black shrink-0 ml-2 ${autoParkEnabled ? 'bg-emerald-500 text-black' : 'bg-current/15 opacity-70'}`}>{autoParkEnabled ? 'AÇIK' : 'KAPALI'}</span>
          </button>

          <div className={`p-3.5 rounded-2xl border ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-black uppercase flex items-center gap-1.5"><Fuel size={15} className="text-amber-400" /> Depo Menzili</span>
              <button onClick={() => { tapFeedback(); onRefuel(); }} className="tactile-btn px-3 py-1 rounded-xl bg-emerald-500 text-black text-[11px] font-black">DEPO FULLEDİM</button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <button onClick={() => { tapFeedback(); setFuelRangeKm((v: number) => Math.max(80, v - 20)); }} className="tactile-btn h-11 flex-1 rounded-xl bg-current/10 font-black">-20</button>
              <span className="text-xl font-black w-24 text-center">{fuelRangeKm} km</span>
              <button onClick={() => { tapFeedback(); setFuelRangeKm((v: number) => Math.min(600, v + 20)); }} className="tactile-btn h-11 flex-1 rounded-xl bg-current/10 font-black">+20</button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => { tapFeedback(); onCalibrateLean(); }} className={`tactile-btn p-3.5 rounded-2xl border flex flex-col items-start gap-1.5 ${isDark ? 'border-cyan-500/40 bg-cyan-500/10' : 'border-cyan-400 bg-cyan-50'}`}>
              <RotateCcw size={18} className="text-cyan-400" />
              <span className="text-xs font-black">YATIŞ DİK SIFIRLA</span>
            </button>
            <div className={`p-3 rounded-2xl border flex flex-col justify-between ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
              <span className="text-[10px] font-black opacity-60 flex items-center gap-1"><Compass size={12} /> PUSULA: {compassOffset}°</span>
              <div className="flex gap-1.5 mt-1.5">
                <button onClick={() => { tapFeedback(); setCompassOffset((p: number) => { const n = p - 5; localStorage.setItem('compassOffset', String(n)); return n; }); }} className="tactile-btn h-8 flex-1 rounded-lg bg-current/10 text-xs font-black">-5</button>
                <button onClick={() => { tapFeedback(); setCompassOffset((p: number) => { const n = p + 5; localStorage.setItem('compassOffset', String(n)); return n; }); }} className="tactile-btn h-8 flex-1 rounded-lg bg-current/10 text-xs font-black">+5</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
// =========================================================================
// 1. MİNİMAL UHD KOKPİT (Varsayılan — Etrafım K·G·D·B + 3 Saat + Tutuş % + Oto-Park & Rota)
// =========================================================================
export const MinimalCockpit = (p: any) => {
  const {
    speed, maxSpeed, weather, nearbyStations, apparentWind, windChill, analysis, topAlert,
    leanAngle, sunsetInfo, remainingKm, gearAdvice, gripIndex, isDark, time, batteryLevel,
    locationName, locStatus, notifEnabled, isRecording, parkedSpot,
    onRequestLocation, onToggleNotif, onSpeakSummary, onOpenVisor, onOpenSettings, onOpenParkRoute, onExpand, deferredPrompt, tapFeedback
  } = p;

  const auraColor = topAlert
    ? (topAlert.id === 'ice' ? 'bg-sky-500' : (topAlert.id === 'rain' || topAlert.id === 'ahead-rain') ? 'bg-cyan-500' : 'bg-rose-600')
    : analysis.status === 'safe' ? 'bg-emerald-500' : 'bg-amber-500';

  const visKm = weather ? (weather.visibility / 1000).toFixed(1) : '--';
  const gusts = weather ? Math.round(weather.windGusts || weather.windSpeed) : 0;
  const dirOrder = [
    { key: 'Kuzey', short: 'K' },
    { key: 'Güney', short: 'G' },
    { key: 'Doğu', short: 'D' },
    { key: 'Batı', short: 'B' }
  ];

  return (
    <div className={`animate-cockpit-enter w-full h-full flex flex-col justify-between relative overflow-hidden px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] ${isDark ? 'bg-black text-white' : 'bg-white text-slate-950'}`}>
      <div className={`animate-aura-breath absolute -top-24 left-1/2 -translate-x-1/2 w-[135vw] h-64 rounded-full blur-[115px] pointer-events-none ${auraColor}`} />

      <div className="flex items-center justify-between z-10 shrink-0 gap-2">
        <button onClick={() => { tapFeedback(); onRequestLocation(); }} className="tactile-btn flex items-center gap-2 text-left px-3 py-2 rounded-2xl bg-current/5 border border-current/10 min-w-0">
          <MapPin size={15} className={weather ? 'text-emerald-400 shrink-0' : 'text-amber-400 animate-pulse shrink-0'} />
          <div className="min-w-0">
            <div className="text-xs font-black truncate max-w-[130px]">{locationName || locStatus}</div>
            <div className="text-[10px] font-mono opacity-60 flex items-center gap-1.5">
              <span>{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
              <span>·</span>
              <span className={sunsetInfo.soon ? 'text-amber-400 font-black animate-pulse' : ''}>{sunsetInfo.short}</span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={() => { tapFeedback(); onSpeakSummary(); }} className="tactile-btn w-10 h-10 rounded-2xl border bg-current/10 border-current/15 flex items-center justify-center text-cyan-400" aria-label="Sesli Özet">
            <Volume2 size={18} />
          </button>
          <button onClick={() => { tapFeedback(); onToggleNotif(); }} className={`tactile-btn w-10 h-10 rounded-2xl border flex items-center justify-center ${notifEnabled ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400' : 'bg-current/10 border-current/15 opacity-75'}`} aria-label="Bildirimler">
            {notifEnabled ? <Bell size={18} /> : <BellOff size={18} />}
          </button>
          {deferredPrompt && (
            <button onClick={() => deferredPrompt.prompt()} className="tactile-btn h-10 px-2.5 rounded-2xl bg-cyan-500 text-black font-black text-xs flex items-center"><Download size={15} /></button>
          )}
          <button onClick={() => { tapFeedback(); onOpenSettings(); }} className={`tactile-btn w-10 h-10 rounded-2xl flex items-center justify-center ${isDark ? 'bg-white/10 text-white' : 'bg-slate-900 text-white'}`} aria-label="Ayarlar">
            <Settings size={19} />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center z-10 min-h-0 gap-2.5 my-1">
        {topAlert && (
          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`tactile-btn px-4 py-1.5 rounded-full border-2 text-[11px] font-black tracking-wider animate-pulse ${topAlert.bgClass} ${topAlert.borderClass} ${topAlert.textClass}`}>
            {topAlert.title}
          </button>
        )}

        {!weather && (
          <button onClick={() => { tapFeedback(); onRequestLocation(); }} className="tactile-btn px-5 py-2.5 rounded-2xl bg-cyan-500 text-black font-black text-xs tracking-wider flex items-center gap-2 shadow-[0_0_25px_rgba(6,182,212,0.5)]">
            <MapPin size={16} /> KONUMU AL & ETRAFIMI ANALİZ ET
          </button>
        )}

        <div onClick={() => { tapFeedback(); onExpand('speed'); }} className="flex flex-col items-center cursor-pointer active:scale-95 transition-transform">
          <span className="text-[7.2rem] sm:text-[10rem] landscape:text-[6.8rem] font-['Chakra_Petch'] font-black leading-[0.8] tracking-tighter">
            {Math.round(speed)}
          </span>
          <span className="text-[11px] font-black uppercase tracking-[0.38em] opacity-50 mt-1.5">
            KM/H · {Math.abs(leanAngle)}° · MAX {Math.round(maxSpeed)} · {Math.round(remainingKm)}KM
          </span>
        </div>

        {/* Canlı Asfalt Tutuş Endeksi Barı */}
        <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`w-full max-w-md px-3 py-1.5 rounded-xl border flex items-center justify-between text-[11px] font-black ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-100 border-slate-300'}`}>
          <span className="opacity-65">ASFALT TUTUŞ</span>
          <span className={gripIndex.color}>%{gripIndex.score} · {gripIndex.label}</span>
        </button>

        <div onClick={() => { tapFeedback(); onExpand('weather'); }} className={`w-full max-w-md grid grid-cols-4 gap-1.5 px-2.5 py-2 rounded-2xl border cursor-pointer ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-100 border-slate-300'}`}>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black opacity-45">SICAKLIK</span>
            <span className="text-lg font-black leading-tight">{weather ? Math.round(weather.temp) : '--'}°</span>
            <span className="text-[10px] font-bold text-cyan-400">His {Math.round(windChill)}°</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black opacity-45">YAĞIŞ</span>
            <span className={`text-lg font-black leading-tight ${(weather?.rainProb || 0) > 30 ? 'text-cyan-400' : ''}`}>%{weather?.rainProb || 0}</span>
            <span className="text-[10px] font-bold opacity-55">Nem %{weather?.humidity || 0}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black opacity-45">DARBE</span>
            <span className={`text-lg font-black leading-tight ${gusts > 35 ? 'text-rose-400' : 'text-amber-400'}`}>{gusts}</span>
            <span className="text-[10px] font-bold opacity-55">Rüz {apparentWind}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-black opacity-45">GÖRÜŞ</span>
            <span className="text-lg font-black leading-tight">{visKm}</span>
            <span className="text-[10px] font-bold opacity-55">km · {Math.round(batteryLevel)}%</span>
          </div>
        </div>

        <div onClick={() => { tapFeedback(); onExpand('weather'); }} className="w-full max-w-md grid grid-cols-4 gap-1.5 cursor-pointer">
          {dirOrder.map((d) => {
            const st = nearbyStations?.find((s: StationData) => s.direction === d.key);
            const isRain = (st?.rainProb || 0) > 30;
            const isWindy = (st?.windGusts || 0) > 35;
            const pillColor = !st
              ? (isDark ? 'border-white/10 bg-white/[0.03]' : 'border-slate-200 bg-slate-50')
              : isRain ? 'border-cyan-400/70 bg-cyan-950/50 text-cyan-200'
              : isWindy ? 'border-amber-400/70 bg-amber-950/40 text-amber-200'
              : (isDark ? 'border-emerald-500/35 bg-emerald-950/25' : 'border-emerald-300 bg-emerald-50');
            return (
              <div key={d.key} className={`rounded-xl border px-2 py-1.5 flex flex-col items-center ${pillColor}`}>
                <span className="text-[10px] font-black tracking-widest opacity-80">{d.short}</span>
                <span className="text-xs font-black">{st ? `${Math.round(st.temp)}°` : '--'}</span>
                <span className="text-[10px] font-bold opacity-75">{st ? `%${st.rainProb}` : '...'}</span>
              </div>
            );
          })}
        </div>

        {weather?.hourly && weather.hourly.length > 0 && (
          <div onClick={() => { tapFeedback(); onExpand('weather'); }} className="w-full max-w-md grid grid-cols-3 gap-1.5 cursor-pointer">
            {weather.hourly.map((h: HourlyPoint, i: number) => (
              <div key={i} className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between text-[11px] font-black ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <span className="opacity-55 font-mono">{h.timeLabel}</span>
                <span>{Math.round(h.temp)}°</span>
                <span className={h.rainProb > 30 ? 'text-cyan-400' : 'text-emerald-400'}>%{h.rainProb}</span>
              </div>
            ))}
          </div>
        )}

        <div className="text-[11px] font-bold opacity-65 text-center truncate max-w-full px-2">
          {gearAdvice}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 z-10 shrink-0">
        <button onClick={() => { tapFeedback(); onOpenVisor(); }} className="tactile-btn h-14 rounded-3xl bg-cyan-500 text-black font-black text-xs tracking-widest flex items-center justify-center gap-1.5 shadow-[0_0_25px_rgba(6,182,212,0.45)]">
          <Glasses size={20} /><span>VİZÖR</span>
        </button>
        <button onClick={() => { tapFeedback(); onExpand('weather'); }} className={`tactile-btn h-14 rounded-3xl font-black text-xs tracking-widest flex items-center justify-center gap-1.5 border-2 ${isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-slate-100 border-slate-300 text-slate-950'}`}>
          <Scan size={20} className="text-blue-400" /><span>ETRAFIM</span>
        </button>
        <button onClick={() => { tapFeedback(); onOpenParkRoute(); }} className="tactile-btn h-14 rounded-3xl bg-emerald-500 text-black font-black text-xs tracking-wider flex items-center justify-center gap-1.5 shadow-[0_0_25px_rgba(16,185,129,0.45)] relative">
          {isRecording && <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping absolute top-2 right-2.5" />}
          {!isRecording && parkedSpot && <span className="w-2.5 h-2.5 rounded-full bg-black absolute top-2 right-2.5" />}
          <Route size={19} /><span>PARK·ROTA</span>
        </button>
      </div>
    </div>
  );
};
// =========================================================================
// 2. SAVAŞ UÇAĞI (F-16 HUD) KOKPİTİ — Fosfor Yeşil Yapay Ufuk + Kayan Pusula
// =========================================================================
export const FighterHudCockpit = (p: any) => {
  const {
    speed, maxSpeed, weather, nearbyStations, apparentWind, topAlert,
    leanAngle, gForce, gripIndex, effectiveHeading, sunsetInfo, remainingKm,
    time, batteryLevel, isRecording, onOpenVisor, onOpenSettings, onOpenParkRoute, onExpand, tapFeedback
  } = p;

  const hdg = Math.round(((effectiveHeading % 360) + 360) % 360);
  const dirs = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  const cardinal = dirs[Math.round(hdg / 45) % 8];

  return (
    <div className="animate-cockpit-enter w-full h-full bg-[#020905] text-[#22ff77] font-mono flex flex-col justify-between relative overflow-hidden px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] select-none">
      {/* HUD Grid Tarama Çizgileri */}
      <div className="absolute inset-0 pointer-events-none opacity-15" style={{ backgroundImage: 'linear-gradient(rgba(34,255,119,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(34,255,119,0.25) 1px, transparent 1px)', backgroundSize: '36px 36px' }} />

      {/* Üst Kayan Pusula Şeridi & Kontroller */}
      <div className="z-10 space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={() => { tapFeedback(); onOpenSettings(); }} className="tactile-btn h-10 px-3 rounded-lg border border-[#22ff77]/60 bg-[#22ff77]/10 text-xs font-black flex items-center gap-1.5"><Settings size={16} /> HUD</button>
            <button onClick={() => { tapFeedback(); onOpenVisor(); }} className="tactile-btn h-10 px-3 rounded-lg border border-[#22ff77]/60 bg-[#22ff77]/10 text-xs font-black flex items-center gap-1"><Glasses size={16} /> VZR</button>
          </div>
          <div className="px-3 py-1 rounded border border-[#22ff77]/70 bg-[#22ff77]/10 text-center">
            <div className="text-xs font-black tracking-widest">HDG {String(hdg).padStart(3, '0')}° {cardinal}</div>
          </div>
          <div className="text-right text-[11px] font-black leading-tight">
            <div>{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
            <div className="opacity-70">{sunsetInfo.short} · {Math.round(batteryLevel)}%</div>
          </div>
        </div>

        {topAlert && (
          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className="tactile-btn w-full py-1.5 px-3 border-2 border-rose-500 bg-rose-950/80 text-rose-300 text-xs font-black tracking-widest animate-pulse">
            ⚠ UYARI: {topAlert.title}
          </button>
        )}
      </div>

      {/* Merkez: Yapay Ufuk + Hedef Kilidi Hız */}
      <div className="flex-1 relative flex items-center justify-center z-10 min-h-0">
        {/* Jiroskopla Dönen Yapay Ufuk */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[82vw] max-w-sm h-48 relative transition-transform duration-75" style={{ transform: `rotate(${-leanAngle}deg)` }}>
            <div className="absolute top-1/2 left-0 right-0 flex items-center justify-between">
              <div className="w-[32%] h-[2px] bg-[#22ff77]/80 shadow-[0_0_10px_#22ff77]" />
              <div className="w-[32%] h-[2px] bg-[#22ff77]/80 shadow-[0_0_10px_#22ff77]" />
            </div>
            <div className="absolute top-[25%] left-[22%] right-[22%] border-t border-dashed border-[#22ff77]/45" />
            <div className="absolute bottom-[25%] left-[22%] right-[22%] border-t border-dashed border-[#22ff77]/45" />
          </div>
        </div>

        {/* Sol Telemetri Sütunu */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 flex flex-col gap-3 text-[11px] font-black">
          <div className="border-l-2 border-[#22ff77] pl-2">
            <div className="opacity-60 text-[9px]">YATIŞ</div>
            <div className="text-base">{Math.abs(leanAngle)}°</div>
          </div>
          <div className="border-l-2 border-[#22ff77] pl-2">
            <div className="opacity-60 text-[9px]">G-LOAD</div>
            <div className="text-base">{gForce.toFixed(1)}G</div>
          </div>
          <div className="border-l-2 border-[#22ff77] pl-2">
            <div className="opacity-60 text-[9px]">TUTUŞ</div>
            <div className="text-base">%{gripIndex.score}</div>
          </div>
        </div>

        {/* Merkez Hedef Kilidi Hız */}
        <div onClick={() => { tapFeedback(); onExpand('speed'); }} className="flex flex-col items-center cursor-pointer px-6 py-4 border-x-2 border-[#22ff77]/70 bg-[#020905]/60">
          <Crosshair size={18} className="opacity-60 mb-1" />
          <span className="text-[6.8rem] sm:text-[9rem] font-['Chakra_Petch'] font-black leading-[0.8] tracking-tighter drop-shadow-[0_0_16px_rgba(34,255,119,0.65)]">
            {Math.round(speed)}
          </span>
          <span className="text-[10px] tracking-[0.35em] mt-1.5 opacity-80">KM/H · MAX {Math.round(maxSpeed)}</span>
        </div>

        {/* Sağ Telemetri Sütunu */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col gap-3 text-[11px] font-black text-right">
          <div className="border-r-2 border-[#22ff77] pr-2">
            <div className="opacity-60 text-[9px]">HAVA</div>
            <div className="text-base">{weather ? `${Math.round(weather.temp)}°` : '--'}</div>
          </div>
          <div className="border-r-2 border-[#22ff77] pr-2">
            <div className="opacity-60 text-[9px]">DARBE</div>
            <div className="text-base">{weather ? Math.round(weather.windGusts) : 0}</div>
          </div>
          <div className="border-r-2 border-[#22ff77] pr-2">
            <div className="opacity-60 text-[9px]">MENZİL</div>
            <div className="text-base">{Math.round(remainingKm)}</div>
          </div>
        </div>
      </div>

      {/* Alt 4-Yön Tehdit + HUD Aksiyonları */}
      <div className="z-10 space-y-2.5 shrink-0">
        <div onClick={() => { tapFeedback(); onExpand('weather'); }} className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-black cursor-pointer">
          {['Kuzey', 'Güney', 'Doğu', 'Batı'].map((dir) => {
            const st = nearbyStations?.find((s: StationData) => s.direction === dir);
            const warn = (st?.rainProb || 0) > 30 || (st?.windGusts || 0) > 35;
            return (
              <div key={dir} className={`py-1.5 px-1 border rounded ${warn ? 'border-amber-400 text-amber-300 bg-amber-950/40' : 'border-[#22ff77]/45 bg-[#22ff77]/5'}`}>
                <div>{dir[0]} · {st ? `${Math.round(st.temp)}°` : '--'}</div>
                <div className="opacity-75">%{st?.rainProb || 0} · {apparentWind}</div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={() => { tapFeedback(); onExpand('weather'); }} className="tactile-btn h-12 rounded-xl border-2 border-[#22ff77]/70 bg-[#22ff77]/10 font-black text-xs tracking-widest flex items-center justify-center gap-1.5">
            <Scan size={17} /> ETRAFIM RADAR
          </button>
          <button onClick={() => { tapFeedback(); onOpenParkRoute(); }} className="tactile-btn h-12 rounded-xl bg-[#22ff77] text-black font-black text-xs tracking-widest flex items-center justify-center gap-1.5">
            <Route size={17} /> {isRecording ? 'KAYIT AKTİF' : 'PARK · ROTA'}
          </button>
        </div>
      </div>
    </div>
  );
};
// =========================================================================
// 3. SÜPERSPORT / MOTOGP TFT
// =========================================================================
export const SupersportCockpit = (p: any) => {
  const { speed, maxSpeed, weather, apparentWind, topAlert, safetyAlerts, leanAngle, maxLeanL, maxLeanR, gForce, accelState, time0to100, sunsetInfo, fuelPct, remainingKm, isDark, time, batteryLevel, isRecording, onOpenVisor, onOpenSettings, onOpenParkRoute, onExpand, deferredPrompt, tapFeedback } = p;
  const activeSegs = Math.round((Math.min(100, Math.max(4, (speed / 220) * 100)) / 100) * 24);
  const absLean = Math.abs(leanAngle);
  const leanDir = leanAngle < -2 ? 'SOL' : leanAngle > 2 ? 'SAĞ' : 'DİK';

  return (
    <div className={`animate-cockpit-enter w-full h-full flex flex-col justify-between overflow-hidden ${isDark ? 'bg-[#040406] text-white' : 'bg-slate-100 text-slate-950'}`}>
      <div className="w-full px-3 pt-[max(0.6rem,env(safe-area-inset-top))] shrink-0">
        <div className="flex gap-1 h-3.5 w-full">
          {Array.from({ length: 24 }).map((_, idx) => {
            const lit = idx < activeSegs;
            const c = idx < 11 ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]' : idx < 18 ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]' : 'bg-rose-500 shadow-[0_0_14px_rgba(244,63,94,1)]';
            return <div key={idx} className={`flex-1 -skew-x-12 rounded-[2px] transition-all duration-150 ${lit ? c : isDark ? 'bg-white/10' : 'bg-slate-300'}`} />;
          })}
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <button onClick={() => { tapFeedback(); onOpenVisor(); }} className="tactile-btn h-12 px-4 -skew-x-12 bg-rose-600 text-white font-black text-xs tracking-widest flex items-center gap-1.5 shadow-[0_0_20px_rgba(225,29,72,0.5)]">
              <Glasses size={18} className="skew-x-12" /><span className="skew-x-12">VİZÖR</span>
            </button>
            <button onClick={() => { tapFeedback(); onOpenSettings(); }} className={`tactile-btn h-12 w-12 -skew-x-12 border-2 flex items-center justify-center ${isDark ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-300' : 'border-slate-400 bg-white text-slate-900'}`}>
              <Settings size={20} className="skew-x-12" />
            </button>
            <button onClick={() => { tapFeedback(); onOpenParkRoute(); }} className="tactile-btn h-12 px-3 -skew-x-12 bg-emerald-950/80 border-2 border-emerald-500 text-emerald-300 font-black text-xs flex items-center gap-1 justify-center">
              <Route size={15} className="skew-x-12" /><span className="skew-x-12">{isRecording ? 'KAYIT' : 'PARK'}</span>
            </button>
            {deferredPrompt && <button onClick={() => deferredPrompt.prompt()} className="tactile-btn h-12 px-3 -skew-x-12 bg-cyan-400 text-black font-black flex items-center"><Download size={16} className="skew-x-12" /></button>}
          </div>
          <div className="text-right font-mono">
            <div className="text-xl font-black leading-none">{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
            <div className="text-[10px] font-bold opacity-60 flex items-center justify-end gap-1.5 mt-0.5">
              <span className={sunsetInfo.soon ? 'text-amber-400 animate-pulse' : ''}>{sunsetInfo.short}</span>
              <span className="text-emerald-400">{Math.round(batteryLevel)}%</span>
            </div>
          </div>
        </div>
      </div>

      {topAlert && (
        <div className="px-4 mt-1.5 shrink-0">
          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`tactile-btn w-full -skew-x-6 py-2 px-4 border-2 ${topAlert.bgClass} ${topAlert.borderClass} flex items-center justify-center gap-2 animate-pulse`}>
            <AlertTriangle size={16} className={`${topAlert.textClass} skew-x-6`} />
            <span className={`skew-x-6 text-xs font-black tracking-wider ${topAlert.textClass}`}>{topAlert.title}{safetyAlerts.length > 1 ? ` (+${safetyAlerts.length - 1})` : ''}</span>
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col landscape:flex-row items-center justify-center gap-4 px-4 min-h-0">
        <div onClick={() => { tapFeedback(); onExpand('speed'); }} className="flex flex-col items-center cursor-pointer active:scale-95 transition-transform">
          <span className={`text-[9rem] sm:text-[12.5rem] landscape:text-[9rem] font-['Chakra_Petch'] italic font-bold leading-[0.78] tracking-tighter ${speed > 130 ? 'text-rose-500' : isDark ? 'text-white' : 'text-slate-950'}`}>{Math.round(speed)}</span>
          <div className="flex items-center gap-3 mt-2">
            <span className="px-3 py-0.5 -skew-x-12 bg-rose-600/20 border border-rose-500/50 text-rose-400 text-[11px] font-black tracking-[0.3em]">KM/H</span>
            <span className="text-xs font-black opacity-65 font-mono">MAX {Math.round(maxSpeed)}</span>
          </div>
        </div>
        <div onClick={() => { tapFeedback(); onOpenSettings(); }} className="w-full max-w-xs landscape:w-56 flex flex-col items-center gap-1.5 cursor-pointer">
          <div className="w-full flex justify-between text-[11px] font-black font-mono">
            <span className="text-cyan-400">L {Math.round(maxLeanL)}°</span>
            <span className="text-base">{absLean}° <span className="text-xs opacity-60">{leanDir}</span></span>
            <span className="text-amber-400">R {Math.round(maxLeanR)}°</span>
          </div>
          <div className={`w-full h-3 rounded-full relative overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-300'}`}>
            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/50 z-10" />
            <div className={`absolute top-0 bottom-0 transition-all duration-100 ${absLean > 35 ? 'bg-rose-500' : 'bg-cyan-400'}`} style={{ left: leanAngle < 0 ? `${Math.max(0, 50 - (absLean / 55) * 50)}%` : '50%', width: `${Math.min(50, (absLean / 55) * 50)}%` }} />
          </div>
        </div>
      </div>

      <div className={`w-full border-t-2 shrink-0 pb-[max(0.7rem,env(safe-area-inset-bottom))] ${isDark ? 'border-white/15 bg-[#0c0c10]' : 'border-slate-300 bg-white'}`}>
        <div className="grid grid-cols-4 divide-x divide-current/15">
          <button onClick={() => { tapFeedback(); onExpand('speed'); }} className="tactile-btn py-3 px-1.5 flex flex-col items-center"><span className="text-[9px] font-black opacity-45">0-100</span><span className="text-xl font-black text-rose-400">{time0to100 ? `${time0to100.toFixed(1)}s` : accelState}</span><span className="text-[9px] font-bold opacity-55">KRONO</span></button>
          <button onClick={() => { tapFeedback(); onExpand('speed'); }} className="tactile-btn py-3 px-1.5 flex flex-col items-center"><span className="text-[9px] font-black opacity-45">G-METRE</span><span className="text-xl font-black text-amber-400">{gForce.toFixed(2)}</span><span className="text-[9px] font-bold opacity-55">G KUVVET</span></button>
          <button onClick={() => { tapFeedback(); onExpand('weather'); }} className="tactile-btn py-3 px-1.5 flex flex-col items-center"><span className="text-[9px] font-black opacity-45">HAVA</span><span className="text-xl font-black">{weather ? Math.round(weather.temp) : '--'}°</span><span className="text-[10px] font-black text-cyan-400">%{weather?.rainProb || 0} · {apparentWind}</span></button>
          <button onClick={() => { tapFeedback(); onOpenSettings(); }} className="tactile-btn py-3 px-1.5 flex flex-col items-center"><span className="text-[9px] font-black opacity-45">MENZİL</span><span className={`text-xl font-black ${remainingKm < 40 ? 'text-rose-500 animate-pulse' : 'text-emerald-400'}`}>{Math.round(remainingKm)}</span><span className="text-[9px] font-bold opacity-55">KM (%{Math.round(fuelPct)})</span></button>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 4. ADVENTURE / TOURING KADRAN
// =========================================================================
export const AdventureCockpit = (p: any) => {
  const { speed, maxSpeed, weather, nearbyStations, apparentWind, windChill, topAlert, leanAngle, sunsetInfo, fuelPct, remainingKm, rideMinutes, gearAdvice, effectiveHeading, isDark, time, batteryLevel, isRecording, onOpenVisor, onOpenSettings, onOpenParkRoute, onExpand, tapFeedback } = p;
  const radius = 104, circ = Math.PI * radius;
  const dashOffset = circ * (1 - Math.min(1, speed / 200));
  const maxAngle = -180 + Math.min(1, maxSpeed / 200) * 180;
  const relWind = (((weather?.windDirection || 0) - effectiveHeading + 180) % 360 + 360) % 360;
  const findDir = (d: string) => nearbyStations?.find((s: StationData) => s.direction === d);
  const dirColor = (s?: StationData) => !s ? (isDark ? 'bg-white/20' : 'bg-slate-300') : s.rainProb > 30 ? 'bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.95)]' : 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]';

  return (
    <div className={`animate-cockpit-enter w-full h-full flex flex-col justify-between p-4 pt-[max(0.8rem,env(safe-area-inset-top))] pb-[max(0.85rem,env(safe-area-inset-bottom))] overflow-hidden ${isDark ? 'bg-[#0b0c10] text-white' : 'bg-[#f4f5f7] text-slate-950'}`}>
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => { tapFeedback(); onOpenSettings(); }} className="tactile-btn h-12 px-4 rounded-2xl bg-amber-500 text-black font-black text-xs flex items-center gap-1.5 shadow-[0_0_20px_rgba(245,158,11,0.45)]"><Settings size={18} /><span>AYARLAR</span></button>
          <button onClick={() => { tapFeedback(); onOpenVisor(); }} className={`tactile-btn h-12 px-3.5 rounded-2xl border-2 font-black text-xs flex items-center gap-1.5 ${isDark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'}`}><Glasses size={18} className="text-amber-500" /><span>VİZÖR</span></button>
          <button onClick={() => { tapFeedback(); onOpenParkRoute(); }} className="tactile-btn h-12 px-3 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500/60 text-emerald-400 font-black text-xs flex items-center gap-1">
            <Route size={15} /><span>{isRecording ? 'KAYIT' : 'PARK'}</span>
          </button>
        </div>
        <div className="text-right font-mono">
          <div className="text-xl font-black leading-none">{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
          <div className="text-[10px] font-bold opacity-60 flex items-center justify-end gap-1.5 mt-0.5">
            <Sunset size={11} className="text-amber-400" />
            <span className={sunsetInfo.soon ? 'text-amber-400 animate-pulse' : ''}>{sunsetInfo.short}</span>
            <span className="text-emerald-400">{Math.round(batteryLevel)}%</span>
          </div>
        </div>
      </div>

      {topAlert && (
        <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`tactile-btn w-full rounded-2xl border-2 py-2 px-4 mt-1.5 flex items-center justify-center gap-2 animate-pulse shrink-0 ${topAlert.bgClass} ${topAlert.borderClass}`}>
          <AlertTriangle size={17} className={topAlert.textClass} /><span className={`text-xs font-black tracking-wider ${topAlert.textClass}`}>{topAlert.title}</span>
        </button>
      )}

      <div className="flex-1 flex flex-col landscape:flex-row items-center justify-around gap-2 min-h-0">
        <div onClick={() => { tapFeedback(); onExpand('speed'); }} className="relative flex flex-col items-center cursor-pointer active:scale-95 transition-transform">
          <svg viewBox="0 0 240 135" className="w-[260px] sm:w-[310px] landscape:w-[280px] overflow-visible">
            <path d="M 16 122 A 104 104 0 0 1 224 122" fill="none" stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.12)'} strokeWidth="14" strokeLinecap="round" />
            <path d="M 16 122 A 104 104 0 0 1 224 122" fill="none" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={dashOffset} style={{ transition: 'stroke-dashoffset 0.25s ease-out', filter: 'drop-shadow(0 0 10px rgba(245,158,11,0.7))' }} />
            {maxSpeed > 5 && <g transform={`translate(120, 122) rotate(${maxAngle})`}><line x1="94" y1="0" x2="114" y2="0" stroke="#f43f5e" strokeWidth="3.5" strokeLinecap="round" /></g>}
          </svg>
          <div className="absolute bottom-1 flex flex-col items-center">
            <span className="text-[5.2rem] sm:text-[6.2rem] font-['Chakra_Petch'] font-black leading-[0.82] tracking-tighter">{Math.round(speed)}</span>
            <span className="text-[11px] font-black tracking-[0.35em] text-amber-500 mt-1">KM/H · {Math.abs(leanAngle)}°</span>
          </div>
        </div>

        <div className="w-full max-w-md landscape:w-[46%] grid grid-cols-2 gap-2.5 shrink-0">
          <button onClick={() => { tapFeedback(); onExpand('weather'); }} className={`tactile-btn rounded-3xl border-2 p-3 h-36 flex flex-col items-center justify-between ${isDark ? 'bg-[#15171e] border-amber-500/30' : 'bg-white border-slate-300'}`}>
            <div className="w-full flex justify-between text-[10px] font-black opacity-70"><span>50KM RADAR</span><span className="text-cyan-400">%{weather?.rainProb || 0}</span></div>
            <div className="relative w-20 h-20 rounded-full border border-cyan-500/40 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full animate-radar-sweep" style={{ background: 'conic-gradient(from 0deg, rgba(34,211,238,0.35), transparent 32%)' }} />
              <span className={`absolute -top-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Kuzey'))}`} />
              <span className={`absolute -bottom-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Güney'))}`} />
              <span className={`absolute -right-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Doğu'))}`} />
              <span className={`absolute -left-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Batı'))}`} />
              <span className="text-lg font-black z-10">{weather ? Math.round(weather.temp) : '--'}°</span>
            </div>
            <div className="text-[9px] font-bold opacity-50">K · G · D · B</div>
          </button>

          <button onClick={() => { tapFeedback(); onOpenSettings(); }} className={`tactile-btn rounded-3xl border-2 p-3 h-36 flex flex-col justify-between text-left ${isDark ? 'bg-[#15171e] border-white/10' : 'bg-white border-slate-300'}`}>
            <div className="flex items-center justify-between w-full">
              <span className="text-[10px] font-black opacity-60 flex items-center gap-1"><Fuel size={12} className="text-amber-400" /> MENZİL</span>
              <Navigation2 size={14} className="text-cyan-400" style={{ transform: `rotate(${relWind}deg)` }} />
            </div>
            <div>
              <div className={`text-2xl font-black leading-none ${remainingKm < 40 ? 'text-rose-500 animate-pulse' : 'text-emerald-400'}`}>{Math.round(remainingKm)} <span className="text-xs opacity-60">km</span></div>
              <div className="w-full h-2 rounded-full bg-current/10 mt-2 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${remainingKm < 40 ? 'bg-rose-500' : remainingKm < 70 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${fuelPct}%` }} />
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] font-black opacity-70">
              <span>{apparentWind} km/s</span>
              <span className={rideMinutes >= 90 ? 'text-amber-400 animate-pulse' : ''}>{Math.floor(rideMinutes / 60)}s {rideMinutes % 60}dk</span>
            </div>
          </button>
        </div>
      </div>

      <div className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between shrink-0 text-xs font-bold ${isDark ? 'bg-[#15171e] border-white/10' : 'bg-white border-slate-300'}`}>
        <span className="flex items-center gap-2 truncate"><Shirt size={15} className="text-amber-400 shrink-0" /> {gearAdvice}</span>
        <span className="text-[11px] font-black opacity-60 shrink-0 ml-2">HİS {Math.round(windChill)}°</span>
      </div>
    </div>
  );
};
