import React, { useState, useEffect } from 'react';
import { CharacterProfile, ExperimentLogEntry } from '../types/archive';
import {
  User,
  Shield,
  Eye,
  Moon,
  Clock,
  Compass,
  FlaskConical,
  Sparkles,
  Droplets,
  Lock,
  LockOpen,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

interface ProfileViewProps {
  profile: CharacterProfile;
  onSideChange?: (side: 'image' | 'shadow' | null) => void;
  onChangyeonToggle?: (open: boolean) => void;
  initialSide?: PersonaSide | null;
  isAdmin?: boolean;
  onAddExperimentLog?: () => void;
  onDeleteExperimentLog?: (id: string) => void;
}

type PersonaSide = 'image' | 'shadow';

const ABBYS_PASSWORD = '3319';

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onSideChange,
  onChangyeonToggle,
  initialSide = null,
  isAdmin = false,
  onAddExperimentLog,
  onDeleteExperimentLog,
}) => {
  const [selectedSide, setSelectedSide] = useState<PersonaSide | null>(
    initialSide === 'shadow' ? null : initialSide
  );
  const [isAbbysUnlocked, setIsAbbysUnlocked] = useState(false);
  const [showAbbysGate, setShowAbbysGate] = useState(false);
  const [abbysPasswordInput, setAbbysPasswordInput] = useState('');
  const [abbysPasswordError, setAbbysPasswordError] = useState(false);
  const [isChangyeonOpen, setIsChangyeonOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [selectedExperimentLog, setSelectedExperimentLog] = useState<ExperimentLogEntry | null>(null);

  useEffect(() => {
    onSideChange?.(selectedSide);
    if (selectedSide !== 'image') {
      setIsChangyeonOpen(false);
    }
  }, [selectedSide, onSideChange]);

  useEffect(() => {
    onChangyeonToggle?.(selectedSide === 'image' && isChangyeonOpen);
  }, [selectedSide, isChangyeonOpen, onChangyeonToggle]);

  useEffect(() => {
    return () => {
      onSideChange?.(null);
      onChangyeonToggle?.(false);
    };
  }, [onSideChange, onChangyeonToggle]);

  const personalFields = [
    { label: '성명', value: profile.name, sub: profile.nameEn },
    { label: '생년월일 · 연령', value: profile.surface.personal.birthAndAge, sub: 'BIRTH & AGE' },
    { label: '신장 · 체격', value: profile.surface.personal.heightAndBuild, sub: 'HEIGHT & BUILD' },
    { label: '출신 구역', value: profile.surface.personal.origin, sub: 'ORIGIN' },
    { label: '직업', value: profile.surface.personal.occupation, sub: 'OCCUPATION' },
    { label: '가족 관계', value: profile.surface.personal.family, sub: 'FAMILY' },
  ];

  const renderPlaceholderOrText = (value: string, darkMode = false) => {
    const trimmed = value.trim();
    if (/^\[[^\[\]]+\]$/.test(trimmed)) {
      return (
        <span
          className={
            darkMode
              ? 'text-slate-200 bg-slate-800/90 px-2.5 py-0.5 rounded text-xs border border-slate-500/40 font-medium inline-block'
              : 'text-sky-800 bg-sky-50 px-2 py-0.5 rounded text-xs border border-sky-200 font-medium inline-block'
          }
        >
          {value}
        </span>
      );
    }

    const parts = value.split(/(\[[^\[\]]+\]|\{[^{}]+\})/g);
    return (
      <span className="whitespace-pre-line break-keep">
        {parts.map((part, idx) => {
          if (part.startsWith('[') && part.endsWith(']') && part.length > 2) {
            return (
              <span
                key={idx}
                className={
                  darkMode
                    ? 'text-[#4783bf]'
                    : 'text-[#0655a6] font-bold'
                }
              >
                {part.slice(1, -1)}
              </span>
            );
          }
          if (part.startsWith('{') && part.endsWith('}') && part.length > 2) {
            return (
              <span
                key={idx}
                className={
                  darkMode
                    ? 'text-white'
                    : 'text-[#0b2d4d]'
                }
              >
                {part.slice(1, -1)}
              </span>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
      </span>
    );
  };

  const renderFamilyValue = (value: string) => {
    const trimmed = value.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      return renderPlaceholderOrText(value, false);
    }
    const selfName = profile.name.trim() || '김우석';
    const lines = value.split('\n');
    return (
      <div className="space-y-0.5">
        {lines.map((line, lineIdx) => {
          const segments = line.split(' · ');
          return (
            <div key={lineIdx}>
              {segments.map((seg, segIdx) => {
                const parts = seg.trim().split(/\s+/);
                const lastWord = parts[parts.length - 1] || '';
                const hasRolePrefix = parts.length >= 2;
                const isSelf = lastWord === selfName || seg.includes(selfName);
                const rolePrefix = hasRolePrefix ? `${parts.slice(0, -1).join(' ')} ` : '';

                return (
                  <React.Fragment key={segIdx}>
                    {segIdx > 0 && <span> · </span>}
                    {isSelf ? (
                      <span>{seg}</span>
                    ) : hasRolePrefix ? (
                      <span>
                        <span>{rolePrefix}</span>
                        <span className="text-[#0b2d4d]/30 font-medium">{lastWord}</span>
                      </span>
                    ) : (
                      <span className="text-[#0b2d4d]/30 font-medium">{seg}</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  const handleEnterSide = (side: PersonaSide) => {
    if (side === 'shadow' && !isAbbysUnlocked) {
      setAbbysPasswordInput('');
      setAbbysPasswordError(false);
      setShowAbbysGate(true);
      return;
    }
    setSelectedSide(side);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAbbysPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (abbysPasswordInput.trim() === ABBYS_PASSWORD) {
      setIsAbbysUnlocked(true);
      setShowAbbysGate(false);
      setAbbysPasswordInput('');
      setAbbysPasswordError(false);
      setSelectedSide('shadow');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setAbbysPasswordError(true);
    }
  };

  const handleRelockAbbys = () => {
    setIsAbbysUnlocked(false);
    setSelectedExperimentLog(null);
    setSelectedSide(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 pt-4 md:pt-8 pb-24 md:pb-16">
      {/* ========================================================================
          STEP 1: MIRROR PORTRAIT GATEWAY MENU (Top = Image, Bottom = shadow)
         ======================================================================== */}
      {selectedSide === null ? (
        <div className="flex flex-col items-center justify-center py-1 sm:py-3">
          <div className="w-full max-w-[340px] sm:max-w-[380px] rounded-2xl overflow-hidden border border-white/80 bg-[#071422] shadow-[0_20px_50px_rgba(4,24,48,0.42)]">
            {/* TOP MENU BUTTON: IMAGE (Original Color Upright Photo) */}
            <button
              type="button"
              onClick={() => handleEnterSide('image')}
              className="relative aspect-[4/3.7] w-full overflow-hidden block text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-300"
              aria-label="surface 메뉴로 들어가기 (인적사항 · 직업 · 창연 직급)"
            >
              {!imgError ? (
                <img
                  src={profile.portraitUrl}
                  alt={`${profile.name} - surface (겉모습)`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-[50%_18%] transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-b from-sky-100 to-sky-50 flex flex-col items-center justify-center p-6 text-center text-slate-500">
                  <User size={32} className="text-sky-600 mb-2" />
                  <span className="text-xs font-semibold text-[#0b2d4d]">초상화 이미지를 불러올 수 없습니다</span>
                </div>
              )}

              {/* Oceanic light scrim */}
              <div className="absolute inset-0 bg-gradient-to-b from-[#062442]/45 via-transparent to-[#072a4f]/78 transition-opacity duration-300 group-hover:opacity-90 pointer-events-none" />

              {/* Bottom Title & Enter Cue */}
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between pointer-events-none">
                <div>
                  <div className="text-[11px] text-sky-100/90">
                    인적사항 · 직업 · 창연 직급
                  </div>
                  <span className="inline-block px-2.5 py-0.5 mt-1.5 rounded-md bg-white/95 border border-sky-200 text-[11px] font-heading tracking-[0.02em] lowercase text-[#0b2d4d] font-bold shadow-xs">
                    surface
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 text-[#0b2d4d] text-[11px] font-semibold shadow-sm transition-transform duration-300 group-hover:translate-x-0.5">
                  <span>열람</span>
                  <ArrowRight size={12} />
                </span>
              </div>
            </button>

            {/* CENTER MIRROR WATERLINE DIVIDER */}
            <div className="relative h-6 bg-gradient-to-r from-[#06182c] via-[#133b63] to-[#06182c] border-y border-sky-200/50 flex items-center justify-center px-3 pointer-events-none">
              <div
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-gradient-to-r from-transparent via-sky-200/80 to-transparent"
                aria-hidden="true"
              />
              <span className="relative z-10 bg-[#0a233d] px-2.5 py-0.5 rounded border border-sky-300/35 text-[9px] font-mono-numbers tracking-[0.02em] text-sky-100/90 uppercase">
                SURFACE ◇ ABBYS
              </span>
            </div>

            {/* BOTTOM MENU BUTTON: abbys (Upside-down & Black-and-White Mirror Reflection) */}
            <button
              type="button"
              onClick={() => handleEnterSide('shadow')}
              className="relative aspect-[4/3.7] w-full overflow-hidden block text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-300"
              aria-label="abbys 메뉴로 들어가기 (숨겨진 진실 · 진실된 신념)"
            >
              {!imgError ? (
                <div className="w-full h-full scale-y-[-1]">
                  <img
                    src={profile.portraitUrl}
                    alt={`${profile.name} - abbys (내면)`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_18%] grayscale contrast-125 brightness-90 transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </div>
              ) : (
                <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center p-6 text-center text-slate-400">
                  <Moon size={30} className="text-slate-400 mb-2" />
                  <span className="text-xs font-semibold text-slate-200">abbys 이미지</span>
                </div>
              )}

              {/* Monochrome abyssal reflection scrim (stronger near top mirror seam) */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/78 transition-opacity duration-300 group-hover:opacity-90 pointer-events-none" />

              {/* Top Title & Enter Cue (mirrored against center seam) */}
              <div className="absolute top-3 left-3.5 right-3.5 flex items-start justify-between pointer-events-none">
                <div>
                  <span className="inline-block px-2.5 py-0.5 mb-1.5 rounded-md bg-white/95 border border-white text-[11px] font-heading tracking-[0.02em] lowercase text-slate-950 font-bold shadow-xs">
                    abbys
                  </span>
                  <div className="text-[11px] text-slate-200/90">
                    숨겨진 진실 · 진실된 신념
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/70 border border-white/30 text-white text-[11px] font-semibold shadow-sm transition-transform duration-300 group-hover:translate-x-0.5">
                  {!isAbbysUnlocked && <Lock size={11} className="text-slate-300" />}
                  <span>열람</span>
                  <ArrowRight size={12} />
                </span>
              </div>
            </button>
          </div>
        </div>
      ) : (
        /* ======================================================================
           STEP 2: ENTERED DETAIL VIEW (Selected Image or Shadow Content)
           ====================================================================== */
        <div className="space-y-6">
          {/* Top Navigation Strip: Back to Mirror Menu + Quick Opposite Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedSide(null)}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white text-[#0b2d4d] border border-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>사진 메뉴로 돌아가기</span>
            </button>

            <div className="flex items-center gap-2">
              {selectedSide === 'shadow' && isAbbysUnlocked && (
                <button
                  type="button"
                  onClick={handleRelockAbbys}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#07111e]/85 hover:bg-[#0d1c30] text-slate-200 border border-slate-500/40 text-xs font-semibold transition-colors cursor-pointer"
                  title="어비스 다시 잠금"
                >
                  <LockOpen size={13} />
                  <span>잠금</span>
                </button>
              )}

              <div className="inline-flex p-1 rounded-xl bg-[#072647]/45 border border-white/25 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => handleEnterSide('image')}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    selectedSide === 'image'
                      ? 'bg-white text-[#0b2d4d] shadow-sm'
                      : 'text-sky-100/85 hover:text-white'
                  }`}
                >
                  <Eye size={13} />
                  <span className="font-heading tracking-[0.02em] lowercase">surface</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleEnterSide('shadow')}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    selectedSide === 'shadow'
                      ? 'bg-[#09121e] text-white border border-slate-400/40 shadow-sm'
                      : 'text-sky-100/85 hover:text-white'
                  }`}
                >
                  {!isAbbysUnlocked ? <Lock size={12} /> : <Moon size={13} />}
                  <span className="font-heading tracking-[0.02em] lowercase">abbys</span>
                </button>
              </div>
            </div>
          </div>

          {/* Detail Layout: Active Portrait on Left + Full Details on Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Active Side Portrait Card */}
            <div className="lg:col-span-4 flex flex-col items-center lg:sticky lg:top-24">
              <div
                className={`w-full max-w-[320px] rounded-2xl overflow-hidden border shadow-xl ${
                  selectedSide === 'shadow'
                    ? 'border-slate-500/45 bg-[#08101b]'
                    : 'border-white/80 bg-white/95'
                }`}
              >
                <div className="relative aspect-[3/3.8] w-full overflow-hidden bg-slate-900">
                  {!imgError ? (
                    selectedSide === 'shadow' ? (
                      <div className="w-full h-full scale-y-[-1]">
                        <img
                          src={profile.portraitUrl}
                          alt={`${profile.name} - shadow`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-[50%_18%] grayscale contrast-125 brightness-90"
                        />
                      </div>
                    ) : (
                      <img
                        src={profile.portraitUrl}
                        alt={`${profile.name} - Image`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-[50%_18%]"
                      />
                    )
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <User size={36} />
                    </div>
                  )}

                  <div
                    className={`absolute inset-0 pointer-events-none ${
                      selectedSide === 'shadow'
                        ? 'bg-gradient-to-t from-black/75 via-transparent to-black/30'
                        : 'bg-gradient-to-t from-[#082b4d]/65 via-transparent to-transparent'
                    }`}
                  />

                  <div className="absolute top-3 left-3">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[11px] font-heading tracking-[0.02em] font-bold backdrop-blur-md border lowercase ${
                        selectedSide === 'shadow'
                          ? 'bg-black/75 border-slate-400/40 text-white'
                          : 'bg-white/95 border-sky-200 text-[#0b2d4d]'
                      }`}
                    >
                      {selectedSide === 'shadow' ? 'abbys' : 'surface'}
                    </span>
                  </div>
                </div>

                <div
                  className={`p-4 border-t ${
                    selectedSide === 'shadow'
                      ? 'bg-[#0a1320] border-slate-700/80 text-white'
                      : 'bg-white/95 border-sky-100 text-[#0b2d4d]'
                  }`}
                >
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">{profile.name}</h1>
                    <span
                      className={`text-[11px] font-mono-numbers tracking-[0.02em] ${
                        selectedSide === 'shadow' ? 'text-slate-400' : 'text-sky-700'
                      }`}
                    >
                      {selectedSide === 'shadow' ? 'INVERTED ABBYS' : profile.nameEn}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Side Content */}
            <div className="lg:col-span-8 flex flex-col gap-5">
              {selectedSide === 'image' ? (
                <>
                  {/* 1. 인적 사항 */}
                  <section className="rounded-2xl bg-white/92 border border-white/80 overflow-hidden backdrop-blur-md shadow-[0_8px_24px_rgba(6,65,115,0.14)]">
                    <div className="px-5 py-3.5 bg-sky-50/90 border-b border-sky-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <User size={16} className="text-sky-600 shrink-0" />
                        <h2 className="text-sm font-bold tracking-wide text-[#0b2d4d] whitespace-nowrap">
                          인적 사항
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-700/75 uppercase whitespace-nowrap shrink-0">
                        PERSONAL
                      </span>
                    </div>

                    <div className="divide-y divide-sky-100">
                      {personalFields.map((field) => (
                        <div
                          key={field.label}
                          className={`px-5 py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4 hover:bg-sky-50/60 transition-colors ${
                            field.value.includes('\n') ? 'sm:items-start' : 'sm:items-center'
                          }`}
                        >
                          <div className="flex flex-col shrink-0">
                            <span className="text-xs font-semibold text-slate-600">{field.label}</span>
                            <span className="text-[10px] text-sky-600/80 font-mono-numbers tracking-[0.02em]">
                              {field.sub}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-[#0b2d4d] sm:text-right break-keep leading-relaxed">
                            {field.label === '가족 관계'
                              ? renderFamilyValue(field.value)
                              : renderPlaceholderOrText(field.value, false)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 2. 성격 · 습관 */}
                  <section className="rounded-2xl bg-white/92 border border-white/80 overflow-hidden backdrop-blur-md shadow-[0_8px_24px_rgba(6,65,115,0.14)]">
                    <div className="px-5 py-3.5 bg-sky-50/90 border-b border-sky-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles size={16} className="text-sky-600 shrink-0" />
                        <h2 className="text-sm font-bold tracking-wide text-[#0b2d4d] whitespace-nowrap">
                          성격 · 습관
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-700/75 uppercase whitespace-nowrap shrink-0">
                        TRAITS
                      </span>
                    </div>

                    <div className="divide-y divide-sky-100">
                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0b2d4d]">외형</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">APPEARANCE</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {renderPlaceholderOrText(profile.surface.personalityAndHabits.appearance, false)}
                        </div>
                      </div>

                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0b2d4d]">성격</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">PERSONALITY</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {renderPlaceholderOrText(profile.surface.personalityAndHabits.personality, false)}
                        </div>
                      </div>

                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0b2d4d]">습관</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">HABITS</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {renderPlaceholderOrText(profile.surface.personalityAndHabits.habits, false)}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* 3. 물 능력 */}
                  <section className="rounded-2xl bg-white/92 border border-white/80 overflow-hidden backdrop-blur-md shadow-[0_8px_24px_rgba(6,65,115,0.14)]">
                    <div className="px-5 py-3.5 bg-sky-50/90 border-b border-sky-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Droplets size={16} className="text-sky-600 shrink-0" />
                        <h2 className="text-sm font-bold tracking-wide text-[#0b2d4d] whitespace-nowrap">
                          물 능력
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-700/75 uppercase whitespace-nowrap shrink-0">
                        HYDRO
                      </span>
                    </div>

                    <div className="divide-y divide-sky-100">
                      {/* 1) 무기 + 창류 사진 */}
                      <div className="px-5 py-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0b2d4d]">무기</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">WEAPON</span>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-4 items-start">
                          {profile.surface.waterAbility.weaponImageUrl && (
                            <div className="w-full sm:w-44 md:w-48 shrink-0 rounded-xl overflow-hidden border border-sky-200/80 bg-sky-50/70 shadow-xs">
                              <img
                                src={profile.surface.waterAbility.weaponImageUrl}
                                alt="창류(蒼流) - 지팡이 형태의 지휘봉"
                                referrerPolicy="no-referrer"
                                className="w-full aspect-[4/3] object-cover"
                              />
                            </div>
                          )}
                          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed flex-1">
                            {renderPlaceholderOrText(profile.surface.waterAbility.weapon, false)}
                          </div>
                        </div>
                      </div>

                      {/* 2) 계열 */}
                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0b2d4d]">계열</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">AFFINITY</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {renderPlaceholderOrText(profile.surface.waterAbility.affinity, false)}
                        </div>
                      </div>

                      {/* 3) 활용방법 */}
                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0b2d4d]">활용방법</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">APPLICATION</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {renderPlaceholderOrText(profile.surface.waterAbility.usage, false)}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* 4. 창연 (비밀 조직 — 화살표 클릭 시 열람 및 배경 진파랑 전환) */}
                  <section
                    className={`rounded-2xl overflow-hidden backdrop-blur-md transition-all duration-500 ${
                      isChangyeonOpen
                        ? 'bg-white/95 border border-sky-300/70 shadow-[0_12px_32px_rgba(4,24,64,0.32)]'
                        : 'bg-white/90 border border-white/80 shadow-[0_8px_24px_rgba(6,65,115,0.14)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setIsChangyeonOpen((prev) => !prev)}
                      aria-expanded={isChangyeonOpen}
                      className={`w-full px-5 py-3.5 flex items-center justify-between gap-2 text-left transition-colors duration-500 cursor-pointer ${
                        isChangyeonOpen
                          ? 'bg-[#0c356a] text-white border-b border-sky-800/40'
                          : 'bg-sky-50/90 hover:bg-sky-100/80 text-[#0b2d4d]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isChangyeonOpen ? (
                          <Shield size={16} className="text-sky-300 shrink-0" />
                        ) : (
                          <Lock size={15} className="text-sky-700 shrink-0" />
                        )}
                        <h2
                          className={`text-sm font-bold tracking-wide whitespace-nowrap ${
                            isChangyeonOpen ? 'text-white' : 'text-[#0b2d4d]'
                          }`}
                        >
                          창연
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[10px] font-mono-numbers tracking-[0.02em] uppercase whitespace-nowrap ${
                            isChangyeonOpen ? 'text-sky-200/85' : 'text-sky-700/75'
                          }`}
                        >
                          {isChangyeonOpen ? 'CHANGYEON' : 'CLASSIFIED'}
                        </span>
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-300 ${
                            isChangyeonOpen
                              ? 'bg-white/15 text-white'
                              : 'bg-white border border-sky-200 text-sky-700 shadow-2xs'
                          }`}
                        >
                          <ChevronDown
                            size={15}
                            className={`transition-transform duration-300 ${
                              isChangyeonOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </button>

                    {isChangyeonOpen && (
                      <div className="divide-y divide-sky-100">
                        <div className="px-5 py-4 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#0b2d4d]">직급</span>
                            <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">RANK</span>
                          </div>
                          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {renderPlaceholderOrText(profile.surface.changyeon.rank, false)}
                          </div>
                        </div>

                        <div className="px-5 py-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#0b2d4d]">주로 쓰는 장비</span>
                            <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">EQUIPMENT</span>
                          </div>
                          {(() => {
                            const blocks = profile.surface.changyeon.equipment
                              .split('\n\n')
                              .map((b) => b.trim())
                              .filter(Boolean);
                            if (blocks.length <= 1) {
                              return (
                                <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                                  {renderPlaceholderOrText(profile.surface.changyeon.equipment, false)}
                                </div>
                              );
                            }
                            return (
                              <div className="space-y-2.5">
                                {blocks.map((block, idx) =>
                                  block.startsWith('*') ? (
                                    <p
                                      key={idx}
                                      className="text-[11px] sm:text-xs text-sky-800/85 bg-sky-50/85 border border-sky-100 rounded-lg px-3 py-1.5"
                                    >
                                      {block}
                                    </p>
                                  ) : (
                                    <div
                                      key={idx}
                                      className="rounded-xl bg-sky-50/55 border border-sky-100/90 p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                                    >
                                      {renderPlaceholderOrText(block, false)}
                                    </div>
                                  )
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        <div className="px-5 py-4 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#0b2d4d]">특이사항</span>
                            <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-600/80">SPECIAL NOTES</span>
                          </div>
                          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {renderPlaceholderOrText(profile.surface.changyeon.notes, false)}
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                </>
              ) : (
                <>
                  {/* 1. 3319년 */}
                  <section className="rounded-2xl bg-[#07111e]/92 border border-slate-400/30 overflow-hidden backdrop-blur-md shadow-[0_12px_32px_rgba(2,10,22,0.45)]">
                    <div className="px-5 py-3.5 bg-[#0b182b]/95 border-b border-slate-700/70 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Clock size={16} className="text-sky-300/90 shrink-0" />
                        <h2 className="text-sm font-bold tracking-wide text-white whitespace-nowrap">
                          3319년
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400 uppercase whitespace-nowrap shrink-0">
                        YEAR 3319
                      </span>
                    </div>

                    <div className="px-5 py-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {renderPlaceholderOrText(profile.shadow.year3319, true)}
                    </div>
                  </section>

                  {/* 2. 신념 */}
                  <section className="rounded-2xl bg-[#07111e]/92 border border-slate-400/30 overflow-hidden backdrop-blur-md shadow-[0_12px_32px_rgba(2,10,22,0.45)]">
                    <div className="px-5 py-3.5 bg-[#0b182b]/95 border-b border-slate-700/70 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Compass size={16} className="text-sky-300/90 shrink-0" />
                        <h2 className="text-sm font-bold tracking-wide text-white whitespace-nowrap">
                          신념
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400 uppercase whitespace-nowrap shrink-0">
                        CONVICTION
                      </span>
                    </div>

                    <div className="divide-y divide-slate-700/70">
                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-100">기존의 신념</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400">ORIGINAL BELIEF</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {renderPlaceholderOrText(profile.shadow.pastConviction, true)}
                        </div>
                      </div>

                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-100">변화한 신념</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400">SHIFTED BELIEF</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {renderPlaceholderOrText(profile.shadow.changedConviction, true)}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* 3. 비밀 연구소 */}
                  <section className="rounded-2xl bg-[#07111e]/92 border border-slate-400/30 overflow-hidden backdrop-blur-md shadow-[0_12px_32px_rgba(2,10,22,0.45)]">
                    <div className="px-5 py-3.5 bg-[#0b182b]/95 border-b border-slate-700/70 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FlaskConical size={16} className="text-sky-300/90 shrink-0" />
                        <h2 className="text-sm font-bold tracking-wide text-white whitespace-nowrap">
                          비밀 연구소
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400 uppercase whitespace-nowrap shrink-0">
                        SECRET LAB
                      </span>
                    </div>

                    <div className="divide-y divide-slate-700/70">
                      <div className="px-5 py-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-100">개요</span>
                          <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400">OVERVIEW</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {renderPlaceholderOrText(profile.shadow.labOverview, true)}
                        </div>
                      </div>

                      <div className="px-5 py-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-100">실험일지</span>
                          <div className="flex items-center gap-2">
                            {isAdmin && onAddExperimentLog && (
                              <button
                                type="button"
                                onClick={onAddExperimentLog}
                                className="px-2.5 py-1 rounded-lg bg-sky-700/80 hover:bg-sky-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Plus size={12} />
                                <span>실험일지 추가</span>
                              </button>
                            )}
                            <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400">
                              EXPERIMENT LOG
                            </span>
                          </div>
                        </div>

                        {profile.shadow.experimentLogs && profile.shadow.experimentLogs.length > 0 ? (
                          <div className="space-y-2">
                            {profile.shadow.experimentLogs.map((entry) => (
                              <button
                                key={entry.id}
                                type="button"
                                onClick={() => setSelectedExperimentLog(entry)}
                                className="w-full text-left px-4 py-3.5 rounded-xl bg-[#0b182b]/90 hover:bg-[#10223b] active:scale-[0.99] border border-slate-700/80 hover:border-sky-400/50 transition-all flex items-center justify-between gap-3 group cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-9 h-9 rounded-lg bg-[#07111e] border border-slate-700/80 flex items-center justify-center text-sky-300/85 shrink-0">
                                    <FlaskConical size={16} />
                                  </div>
                                  <div className="min-w-0">
                                    <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-sky-200 transition-colors truncate">
                                      {entry.title}
                                    </h3>
                                    <span className="text-[11px] text-slate-400 block mt-0.5 truncate">
                                      작성자: {entry.author || '김우석'}
                                    </span>
                                  </div>
                                </div>
                                <ChevronRight
                                  size={16}
                                  className="text-slate-500 group-hover:text-sky-300 transition-colors shrink-0"
                                />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                            {renderPlaceholderOrText(profile.shadow.experimentLog, true)}
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Experiment Log Reader Modal (opens on click) */}
      {selectedExperimentLog && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#020813]/85 backdrop-blur-md p-0 sm:p-4"
          onClick={() => setSelectedExperimentLog(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[90vh] sm:max-h-[85vh] rounded-t-3xl sm:rounded-3xl bg-[#07111e] border border-slate-600/60 overflow-hidden flex flex-col shadow-2xl text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="w-10 h-1.5 bg-slate-600 rounded-full mx-auto my-2.5 sm:hidden" />

            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-[#0b182b] border-b border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FlaskConical size={16} className="text-sky-300/90" />
                <span className="text-[11px] font-mono-numbers tracking-[0.02em] text-slate-300 uppercase">
                  SECRET LAB // EXPERIMENT LOG
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExperimentLog(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                aria-label="실험일지 닫기"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white mb-2">
                  {selectedExperimentLog.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-mono-numbers pb-3 border-b border-slate-700/80">
                  <span>작성자: {selectedExperimentLog.author || '김우석'}</span>
                  <span>·</span>
                  <span>기록 일시: {selectedExperimentLog.date}</span>
                </div>
              </div>

              <div className="rounded-xl bg-[#0b182b]/90 border border-slate-700/80 p-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
                {renderPlaceholderOrText(selectedExperimentLog.content, true)}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-[#0b182b] border-t border-slate-700/80 flex items-center gap-2">
              {isAdmin && onDeleteExperimentLog && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = selectedExperimentLog.id;
                    setSelectedExperimentLog(null);
                    onDeleteExperimentLog(targetId);
                  }}
                  className="h-11 px-4 rounded-xl border border-rose-500/40 bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 size={14} />
                  <span>삭제</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedExperimentLog(null)}
                className="flex-1 h-11 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-semibold text-xs flex items-center justify-center transition-colors cursor-pointer"
              >
                열람 완료 (닫기)
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Abbys Password Gate Modal */}
      {showAbbysGate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#020813]/85 backdrop-blur-md p-4"
          onClick={() => setShowAbbysGate(false)}
        >
          <div
            className="relative w-full max-w-xs sm:max-w-sm rounded-2xl bg-[#07111e] border border-slate-500/45 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowAbbysGate(false)}
              className="absolute top-3 right-3 min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="닫기"
            >
              <X size={18} />
            </button>

            <div className="px-6 pt-8 pb-7 flex flex-col items-center">
              <div className="w-11 h-11 rounded-full bg-[#0c1b30] border border-slate-400/40 flex items-center justify-center text-slate-200 mb-3.5 shadow-[0_0_24px_rgba(148,163,184,0.18)]">
                <Lock size={18} />
              </div>

              <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-slate-400 uppercase mb-1.5">
                ABBYS // CLASSIFIED
              </span>

              <h3 className="text-sm sm:text-[15px] font-bold text-white tracking-tight mb-5">
                접근할 권한이 없습니다.
              </h3>

              <form onSubmit={handleAbbysPasswordSubmit} className="w-full space-y-3">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  autoComplete="off"
                  value={abbysPasswordInput}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                    setAbbysPasswordInput(digitsOnly);
                    if (abbysPasswordError) setAbbysPasswordError(false);
                  }}
                  placeholder="비밀번호 입력"
                  aria-label="어비스 열람 비밀번호 입력"
                  className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-sm text-center font-mono-numbers tracking-[0.3em] text-white placeholder:tracking-normal placeholder:text-slate-400/75 focus:outline-none border transition-colors ${
                    abbysPasswordError
                      ? 'bg-rose-950/60 border-rose-400 ring-1 ring-rose-400/60'
                      : 'bg-[#030b17]/90 border-slate-600/80 focus:border-sky-400'
                  }`}
                />

                {abbysPasswordError && (
                  <p className="text-xs font-medium text-rose-300">
                    비밀번호가 올바르지 않습니다.
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAbbysGate(false)}
                    className="flex-1 min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="flex-1 min-h-[40px] rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    확인
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
