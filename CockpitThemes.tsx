import React from 'react';
import {
  Sun, Moon, Cloud, CloudFog, CloudRain, Snowflake, Navigation2,
  Glasses, Radio, Settings, AlertTriangle,
  Scan, ShieldCheck, Shield, ShieldAlert, Volume2, VolumeX,
  ArrowUp, ArrowDown, X, Compass, Download
} from 'lucide-react';
import { StationData } from './types';

export type CockpitMode = 'supersport' | 'adventure' | 'minimal';

export const SettingsModal = ({
  isOpen, onClose, cockpitMode, onSelectMode, isDark, onToggleTheme,
  isVoiceEnabled, onToggleVoice, compassOffset, setCompassOffset, tapFeedback
}: any) => {
  if (!isOpen) return null;

  const modes: { id: CockpitMode; title: string; sub: string; badge: string; accent: string; preview: string }[] = [
    {
      id: 'supersport',
      title: 'Süpersport TFT',
      sub: 'MotoGP devir barı, keskin açılar, eğik yarış hızı',
      badge: 'YARIŞ',
      accent: 'border-rose-500 bg-rose-500/15 shadow-[0_0_25px_rgba(244,63,94,0.35)]',
      preview: 'from-emerald-400 via-amber-400 to-rose-600'
    },
    {
      id: 'adventure',
      title: 'Adventure Kadran',
      sub: 'SVG yay hız kadranı + canlı 50KM 4-yön radar halkası',
      badge: 'TOURING',
      accent: 'border-amber-500 bg-amber-500/15 shadow-[0_0_25px_rgba(245,158,11,0.35)]',
      preview: 'from-amber-400 via-orange-500 to-cyan-400'
    },
    {
      id: 'minimal',
      title: 'Ultra Minimal HUD',
      sub: 'Sıfır kutu, dinamik risk aurası, 3 dev eldiven tuşu',
      badge: 'HUD',
      accent: 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_25px_rgba(34,211,238,0.35)]',
      preview: 'from-cyan-400 via-blue-500 to-emerald-400'
    }
  ];

  return (
    <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center p-3 sm:p-5" onClick={onClose}>
      <div
        className={`animate-modal-spring w-full max-w-md max-h-[90dvh] rounded-[2rem] border-2 overflow-hidden flex flex-col shadow-2xl ${isDark ? 'bg-[#101014] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-950'}`}
        onClick={e => e.stopPropagation()}
      >
        <div className={`px-5 py-4 flex items-center justify-between border-b ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center">
              <Settings size={20} className="text-cyan-400" />
            </div>
            <div>
              <div className="text-base font-black tracking-wide">KOKPİT AYARLARI</div>
              <div className="text-[11px] opacity-55">Tasarım, görünüm ve sürüş tercihleri</div>
            </div>
          </div>
          <button onClick={() => { tapFeedback(); onClose(); }} className="tactile-btn w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center"><X size={22} /></button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-5">
          <div className="space-y-2.5">
            <div className="text-[11px] font-black uppercase tracking-[0.2em] opacity-50 px-1">KOKPİT TASARIMI</div>
            {modes.map((m) => {
              const active = cockpitMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => { tapFeedback(); onSelectMode(m.id); onClose(); }}
                  className={`tactile-btn w-full text-left p-4 rounded-2xl border-2 flex flex-col gap-2 ${active ? m.accent : isDark ? 'border-white/10 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black tracking-wide">{m.title}</span>
                    <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${active ? 'bg-white text-black' : 'bg-current/10 opacity-70'}`}>
                      {active ? 'AKTİF' : m.badge}
                    </span>
                  </div>
                  <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${m.preview}`} />
                  <span className="text-xs opacity-65">{m.sub}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => { tapFeedback(); onToggleTheme(); }} className={`tactile-btn p-4 rounded-2xl border-2 flex flex-col items-start gap-2 ${isDark ? 'border-white/15 bg-white/5' : 'border-amber-400 bg-amber-50'}`}>
              {isDark ? <Moon size={22} className="text-cyan-400" /> : <Sun size={22} className="text-amber-500" />}
              <div className="text-xs font-black">{isDark ? 'GECE OLED' : 'GÜNDÜZ GÜNEŞ'}</div>
            </button>
            <button onClick={() => { tapFeedback(); onToggleVoice(); }} className={`tactile-btn p-4 rounded-2xl border-2 flex flex-col items-start gap-2 ${isVoiceEnabled ? 'border-emerald-500/60 bg-emerald-500/10' : isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
              {isVoiceEnabled ? <Volume2 size={22} className="text-emerald-400" /> : <VolumeX size={22} className="opacity-40" />}
              <div className="text-xs font-black">{isVoiceEnabled ? 'SESLİ UYARI AÇIK' : 'SESLİ UYARI KAPALI'}</div>
            </button>
          </div>

          <div className={`p-4 rounded-2xl border ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5"><Compass size={15} className="text-cyan-400" /> Pusula Sapması</span>
              <button onClick={() => { tapFeedback(); setCompassOffset(0); localStorage.setItem('compassOffset', '0'); }} className="text-[11px] font-bold text-cyan-400">Sıfırla</button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <button onClick={() => { tapFeedback(); setCompassOffset((p: number) => { const n = p - 5; localStorage.setItem('compassOffset', String(n)); return n; }); }} className="tactile-btn h-12 flex-1 rounded-xl bg-current/10 flex items-center justify-center"><ArrowDown size={20} className="rotate-90" /></button>
              <span className="text-2xl font-black w-20 text-center tabular-nums">{compassOffset}°</span>
              <button onClick={() => { tapFeedback(); setCompassOffset((p: number) => { const n = p + 5; localStorage.setItem('compassOffset', String(n)); return n; }); }} className="tactile-btn h-12 flex-1 rounded-xl bg-current/10 flex items-center justify-center"><ArrowUp size={20} className="rotate-90" /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SupersportCockpit = (p: any) => {
  const { speed, maxSpeed, tripDistance, weather, apparentWind, windChill, analysis, topAlert, safetyAlerts, effectiveHeading, isDark, time, batteryLevel, locationName, currentStation, isPlaying, onOpenVisor, onOpenSettings, onExpand, deferredPrompt, tapFeedback } = p;
  const speedPct = Math.min(100, Math.max(4, (speed / 220) * 100));
  const segCount = 24;
  const activeSegs = Math.round((speedPct / 100) * segCount);
  const relWind = (((weather?.windDirection || 0) - effectiveHeading + 180) % 360 + 360) % 360;

  return (
    <div className={`animate-cockpit-enter w-full h-full flex flex-col justify-between overflow-hidden ${isDark ? 'bg-[#040406] text-white' : 'bg-slate-100 text-slate-950'}`}>
      <div className="w-full px-3 pt-[max(0.6rem,env(safe-area-inset-top))] shrink-0">
        <div className="flex gap-1 h-3.5 w-full">
          {Array.from({ length: segCount }).map((_, idx) => {
            const lit = idx < activeSegs;
            const segColor = idx < 11 ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]' : idx < 18 ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]' : 'bg-rose-500 shadow-[0_0_14px_rgba(244,63,94,1)]';
            return <div key={idx} className={`flex-1 -skew-x-12 rounded-[2px] transition-all duration-150 ${lit ? segColor : isDark ? 'bg-white/10' : 'bg-slate-300'}`} />;
          })}
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <button onClick={() => { tapFeedback(); onOpenVisor(); }} className="tactile-btn h-12 px-4 -skew-x-12 bg-rose-600 text-white font-black text-xs tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(225,29,72,0.5)]">
              <Glasses size={18} className="skew-x-12" /><span className="skew-x-12">VİZÖR</span>
            </button>
            <button onClick={() => { tapFeedback(); onExpand('radio'); }} className={`tactile-btn h-12 px-3.5 -skew-x-12 border-2 flex items-center gap-1.5 ${currentStation && isPlaying ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400' : isDark ? 'border-white/20 bg-white/5' : 'border-slate-300 bg-white'}`}>
              <Radio size={18} className="skew-x-12" />
              {currentStation && <span className="skew-x-12 text-[10px] font-black max-w-[70px] truncate">{currentStation.name}</span>}
            </button>
            <button onClick={() => { tapFeedback(); onOpenSettings(); }} className={`tactile-btn h-12 w-12 -skew-x-12 border-2 flex items-center justify-center ${isDark ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-300' : 'border-slate-400 bg-white text-slate-900'}`}>
              <Settings size={20} className="skew-x-12" />
            </button>
            {deferredPrompt && (
              <button onClick={() => deferredPrompt.prompt()} className="tactile-btn h-12 px-3 -skew-x-12 bg-cyan-400 text-black font-black text-xs flex items-center gap-1"><Download size={15} className="skew-x-12" /></button>
            )}
          </div>
          <div className="text-right font-mono">
            <div className="text-xl font-black leading-none">{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
            <div className="text-[10px] font-bold opacity-55 flex items-center justify-end gap-1.5 mt-0.5">
              <span className="truncate max-w-[95px]">{locationName || 'GPS...'}</span>
              <span className="text-emerald-400">{Math.round(batteryLevel)}%</span>
            </div>
          </div>
        </div>
      </div>

      {topAlert && (
        <div className="px-4 mt-2 shrink-0">
          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`tactile-btn w-full -skew-x-6 py-2.5 px-4 border-2 ${topAlert.bgClass} ${topAlert.borderClass} flex items-center justify-center gap-2 animate-pulse`}>
            <AlertTriangle size={17} className={`${topAlert.textClass} skew-x-6`} />
            <span className={`skew-x-6 text-xs font-black tracking-wider ${topAlert.textClass}`}>{topAlert.title}{safetyAlerts.length > 1 ? ` (+${safetyAlerts.length - 1})` : ''}</span>
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col landscape:flex-row items-center justify-center gap-4 px-4 min-h-0">
        <div onClick={() => { tapFeedback(); onExpand('speed'); }} className="flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform">
          <span className={`text-[9.5rem] sm:text-[13rem] landscape:text-[9.5rem] font-['Chakra_Petch'] italic font-bold leading-[0.78] tracking-tighter ${speed > 130 ? 'text-rose-500 drop-shadow-[0_0_40px_rgba(244,63,94,0.65)]' : isDark ? 'text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]' : 'text-slate-950'}`}>
            {Math.round(speed)}
          </span>
          <div className="flex items-center gap-3 mt-2">
            <span className="px-3 py-0.5 -skew-x-12 bg-rose-600/20 border border-rose-500/50 text-rose-400 text-[11px] font-black tracking-[0.35em]">KM/H</span>
            <span className="text-xs font-black opacity-60 font-mono">MAX {Math.round(maxSpeed)} · {tripDistance.toFixed(1)} KM</span>
          </div>
        </div>
      </div>

      <div className={`w-full border-t-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${isDark ? 'border-white/15 bg-[#0c0c10]' : 'border-slate-300 bg-white'}`}>
        <div className="grid grid-cols-4 divide-x divide-current/15">
          <button onClick={() => { tapFeedback(); onExpand('weather'); }} className="tactile-btn py-3.5 px-2 flex flex-col items-center justify-center gap-1">
            <span className="text-[9px] font-black opacity-45 tracking-widest">HAVA</span>
            <span className="text-2xl font-black leading-none">{weather ? Math.round(weather.temp) : '--'}°</span>
            <span className="text-[11px] font-black text-cyan-400">%{weather?.rainProb || 0}</span>
          </button>
          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className="tactile-btn py-3.5 px-2 flex flex-col items-center justify-center gap-1">
            <span className="text-[9px] font-black opacity-45 tracking-widest">RÜZGAR</span>
            <div className="flex items-center gap-1">
              <Navigation2 size={14} className="text-amber-400" style={{ transform: `rotate(${relWind}deg)` }} />
              <span className="text-2xl font-black leading-none">{apparentWind}</span>
            </div>
            <span className="text-[10px] font-bold opacity-60">{Math.round(windChill)}° HİS</span>
          </button>
          <button onClick={() => { tapFeedback(); onExpand('speed'); }} className="tactile-btn py-3.5 px-2 flex flex-col items-center justify-center gap-1">
            <span className="text-[9px] font-black opacity-45 tracking-widest">RAKIM</span>
            <span className="text-2xl font-black leading-none">{Math.round(weather?.elevation || 0)}</span>
            <span className="text-[10px] font-bold opacity-50">METRE</span>
          </button>
          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className="tactile-btn py-3.5 px-2 flex flex-col items-center justify-center gap-1">
            <span className="text-[9px] font-black opacity-45 tracking-widest">ZEMİN</span>
            {analysis.status === 'safe' ? <ShieldCheck size={24} className="text-emerald-400" /> : analysis.status === 'caution' ? <Shield size={24} className="text-amber-400" /> : <ShieldAlert size={24} className="text-rose-500 animate-pulse" />}
            <span className={`text-[10px] font-black truncate max-w-full ${analysis.color}`}>{analysis.roadCondition.split(' ')[0]}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const AdventureCockpit = (p: any) => {
  const { speed, maxSpeed, tripDistance, weather, nearbyStations, apparentWind, windChill, analysis, topAlert, effectiveHeading, isDark, time, batteryLevel, locationName, currentStation, isPlaying, onOpenVisor, onOpenSettings, onExpand, tapFeedback } = p;
  const maxGauge = 200;
  const pct = Math.min(1, speed / maxGauge);
  const maxPct = Math.min(1, maxSpeed / maxGauge);
  const radius = 104;
  const circ = Math.PI * radius;
  const dashOffset = circ * (1 - pct);
  const maxAngle = -180 + maxPct * 180;
  const relWind = (((weather?.windDirection || 0) - effectiveHeading + 180) % 360 + 360) % 360;

  const findDir = (d: string) => nearbyStations?.find((s: StationData) => s.direction === d);
  const dirColor = (s?: StationData) => !s ? (isDark ? 'bg-white/20' : 'bg-slate-300') : s.rainProb > 30 ? 'bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.95)]' : 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]';

  return (
    <div className={`animate-cockpit-enter w-full h-full flex flex-col justify-between p-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-[max(0.9rem,env(safe-area-inset-bottom))] overflow-hidden ${isDark ? 'bg-[#0b0c10] text-white' : 'bg-[#f4f5f7] text-slate-950'}`}>
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => { tapFeedback(); onOpenSettings(); }} className="tactile-btn h-12 px-4 rounded-2xl bg-amber-500 text-black font-black text-xs tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.45)]">
            <Settings size={18} /><span>AYARLAR</span>
          </button>
          <button onClick={() => { tapFeedback(); onOpenVisor(); }} className={`tactile-btn h-12 px-4 rounded-2xl border-2 font-black text-xs flex items-center gap-1.5 ${isDark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'}`}>
            <Glasses size={18} className="text-amber-500" /><span>VİZÖR</span>
          </button>
          <button onClick={() => { tapFeedback(); onExpand('radio'); }} className={`tactile-btn h-12 w-12 rounded-2xl border-2 flex items-center justify-center ${currentStation && isPlaying ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400' : isDark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'}`}>
            <Radio size={19} />
          </button>
        </div>
        <div className="flex items-center gap-2.5 font-mono">
          <div className="text-right">
            <div className="text-xl font-black leading-none">{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
            <div className="text-[10px] font-bold opacity-55 truncate max-w-[115px]">{locationName || 'GPS...'}</div>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-500 text-xs font-black">{Math.round(batteryLevel)}%</div>
        </div>
      </div>

      <div className="flex-1 flex flex-col landscape:flex-row items-center justify-around gap-3 min-h-0 my-1">
        <div onClick={() => { tapFeedback(); onExpand('speed'); }} className="relative flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform">
          <svg viewBox="0 0 240 135" className="w-[270px] sm:w-[320px] landscape:w-[290px] overflow-visible">
            <path d="M 16 122 A 104 104 0 0 1 224 122" fill="none" stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.12)'} strokeWidth="14" strokeLinecap="round" />
            <path d="M 16 122 A 104 104 0 0 1 224 122" fill="none" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={dashOffset} style={{ transition: 'stroke-dashoffset 0.25s ease-out', filter: 'drop-shadow(0 0 10px rgba(245,158,11,0.7))' }} />
            {maxSpeed > 5 && (
              <g transform={`translate(120, 122) rotate(${maxAngle})`}>
                <line x1="94" y1="0" x2="114" y2="0" stroke="#f43f5e" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            )}
          </svg>
          <div className="absolute bottom-1 flex flex-col items-center">
            <span className="text-[5.5rem] sm:text-[6.5rem] font-['Chakra_Petch'] font-black leading-[0.82] tracking-tighter">{Math.round(speed)}</span>
            <span className="text-[11px] font-black tracking-[0.4em] text-amber-500 mt-1">KM/H</span>
          </div>
        </div>

        <div className="w-full max-w-md landscape:w-[46%] grid grid-cols-2 gap-3 shrink-0">
          <button onClick={() => { tapFeedback(); onExpand('weather'); }} className={`tactile-btn rounded-3xl border-2 p-3 h-36 flex flex-col items-center justify-between ${isDark ? 'bg-[#15171e] border-amber-500/30' : 'bg-white border-slate-300'}`}>
            <div className="w-full flex justify-between items-center text-[10px] font-black tracking-widest opacity-70">
              <span>50KM RADAR</span>
              <span className="text-cyan-400">%{weather?.rainProb || 0}</span>
            </div>
            <div className="relative w-20 h-20 rounded-full border border-cyan-500/40 flex items-center justify-center">
              <div className="absolute inset-2 rounded-full border border-cyan-500/20" />
              <div className="absolute inset-0 rounded-full animate-radar-sweep" style={{ background: 'conic-gradient(from 0deg, rgba(34,211,238,0.35), transparent 32%)' }} />
              <span className={`absolute -top-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Kuzey'))}`} />
              <span className={`absolute -bottom-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Güney'))}`} />
              <span className={`absolute -right-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Doğu'))}`} />
              <span className={`absolute -left-1.5 w-3.5 h-3.5 rounded-full border-2 border-black ${dirColor(findDir('Batı'))}`} />
              <span className="text-lg font-black z-10">{weather ? Math.round(weather.temp) : '--'}°</span>
            </div>
            <div className="text-[9px] font-bold opacity-50">K · G · D · B</div>
          </button>

          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`tactile-btn rounded-3xl border-2 p-3 h-36 flex flex-col justify-between text-left ${isDark ? 'bg-[#15171e] border-white/10' : 'bg-white border-slate-300'}`}>
            <div className="flex items-center justify-between w-full">
              <span className="text-[10px] font-black tracking-widest opacity-60">RÜZGAR</span>
              <Navigation2 size={16} className="text-amber-500" style={{ transform: `rotate(${relWind}deg)` }} />
            </div>
            <div>
              <div className="text-3xl font-black leading-none text-amber-500">{apparentWind} <span className="text-xs opacity-60">km/s</span></div>
              <div className="text-xs font-bold opacity-65 mt-1">Hissedilen {Math.round(windChill)}°</div>
            </div>
            <div className="flex items-center justify-between text-[11px] font-black opacity-75 pt-1 border-t border-current/10">
              <span>MAX {Math.round(maxSpeed)}</span>
              <span>{Math.round(weather?.elevation || 0)}m</span>
            </div>
          </button>
        </div>
      </div>

      <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`tactile-btn w-full rounded-2xl border-2 py-3 px-4 flex items-center justify-between shrink-0 ${topAlert ? `${topAlert.bgClass} ${topAlert.borderClass} animate-pulse` : isDark ? 'bg-[#15171e] border-white/10' : 'bg-white border-slate-300'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          {topAlert ? <AlertTriangle size={20} className={topAlert.textClass} /> : <ShieldCheck size={20} className="text-emerald-400" />}
          <span className={`text-xs font-black uppercase tracking-wider truncate ${topAlert ? topAlert.textClass : analysis.color}`}>
            {topAlert ? topAlert.title : `${analysis.roadCondition} · ${tripDistance.toFixed(1)} km`}
          </span>
        </div>
        <span className="text-[10px] font-black opacity-50 shrink-0 ml-2">DETAY</span>
      </button>
    </div>
  );
};

export const MinimalCockpit = (p: any) => {
  const { speed, maxSpeed, weather, apparentWind, analysis, topAlert, isDark, time, batteryLevel, locationName, currentStation, isPlaying, onOpenVisor, onOpenSettings, onExpand, tapFeedback } = p;
  const auraColor = topAlert
    ? (topAlert.id === 'ice' ? 'bg-sky-500' : (topAlert.id === 'rain' || topAlert.id === 'ahead-rain') ? 'bg-cyan-500' : 'bg-rose-600')
    : analysis.status === 'safe' ? 'bg-emerald-500' : 'bg-amber-500';

  return (
    <div className={`animate-cockpit-enter w-full h-full flex flex-col justify-between relative overflow-hidden p-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.2rem,env(safe-area-inset-bottom))] ${isDark ? 'bg-black text-white' : 'bg-white text-slate-950'}`}>
      <div className={`animate-aura-breath absolute -top-24 left-1/2 -translate-x-1/2 w-[130vw] h-64 rounded-full blur-[110px] pointer-events-none ${auraColor}`} />

      <div className="flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-2 text-xs font-bold opacity-70">
          <span className="font-mono text-base font-black opacity-100">{time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
          <span>·</span>
          <span className="truncate max-w-[130px]">{locationName || 'GPS...'}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-black opacity-70">{Math.round(batteryLevel)}%</span>
          <button onClick={() => { tapFeedback(); onOpenSettings(); }} className={`tactile-btn w-12 h-12 rounded-2xl flex items-center justify-center ${isDark ? 'bg-white/10 text-white' : 'bg-slate-900 text-white'}`}>
            <Settings size={21} />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center z-10 min-h-0">
        {topAlert && (
          <button onClick={() => { tapFeedback(); onExpand('copilot'); }} className={`tactile-btn mb-4 px-5 py-2 rounded-full border-2 text-xs font-black tracking-widest animate-pulse ${topAlert.bgClass} ${topAlert.borderClass} ${topAlert.textClass}`}>
            {topAlert.title}
          </button>
        )}
        <div onClick={() => { tapFeedback(); onExpand('speed'); }} className="flex flex-col items-center cursor-pointer active:scale-95 transition-transform">
          <span className="text-[11rem] sm:text-[14rem] landscape:text-[9.5rem] font-['Chakra_Petch'] font-black leading-[0.78] tracking-tighter">
            {Math.round(speed)}
          </span>
          <span className="text-xs font-black uppercase tracking-[0.6em] opacity-35 mt-3">KM/H · MAX {Math.round(maxSpeed)}</span>
        </div>

        <div className="flex items-center gap-6 mt-7 text-2xl sm:text-3xl font-black tracking-tight">
          <span>{weather ? Math.round(weather.temp) : '--'}°</span>
          <span className="opacity-20">·</span>
          <span className="text-cyan-400">%{weather?.rainProb || 0}</span>
          <span className="opacity-20">·</span>
          <span className="text-amber-400">{apparentWind} <span className="text-xs opacity-60">km/s</span></span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 z-10 shrink-0">
        <button onClick={() => { tapFeedback(); onOpenVisor(); }} className="tactile-btn h-16 rounded-3xl bg-cyan-500 text-black font-black text-sm tracking-widest flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(6,182,212,0.45)]">
          <Glasses size={22} /><span>VİZÖR</span>
        </button>
        <button onClick={() => { tapFeedback(); onExpand('weather'); }} className={`tactile-btn h-16 rounded-3xl font-black text-sm tracking-widest flex items-center justify-center gap-2 border-2 ${isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-slate-100 border-slate-300 text-slate-950'}`}>
          <Scan size={22} className="text-blue-400" /><span>50KM</span>
        </button>
        <button onClick={() => { tapFeedback(); onExpand('radio'); }} className={`tactile-btn h-16 rounded-3xl font-black text-sm tracking-widest flex items-center justify-center gap-2 border-2 ${currentStation && isPlaying ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.5)]' : isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-slate-100 border-slate-300 text-slate-950'}`}>
          <Radio size={22} /><span>RADYO</span>
        </button>
      </div>
    </div>
  );
};
