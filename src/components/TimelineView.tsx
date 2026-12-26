import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LogEntry, TimelineEvent } from '../types/archive';
import {
  Waves,
  ChevronDown,
  Anchor,
  Plus,
  Trash2,
  Pencil,
  X,
  Lock,
  LockOpen,
  FileText,
  ArrowRight,
  Check,
  Loader2,
} from 'lucide-react';

interface TimelineViewProps {
  timeline: TimelineEvent[];
  logs?: LogEntry[];
  onDepthChange: (ratio: number) => void;
  onCrimsonChange?: (ratio: number) => void;
  isAdmin?: boolean;
  onAddEvent?: () => void;
  onEditEvent?: (event: TimelineEvent) => void;
  onDeleteEvent?: (id: string) => void;
  onOpenLog?: (logId: string) => void;
  onUpdateEventLogs?: (event: TimelineEvent, relatedLogIds: string[]) => Promise<void>;
}

const START_YEAR = 3295;
const CURRENT_YEAR = 3325;

const isRestrictedTimelineEvent = (title: string): boolean => /실험|연구소/.test(title);

const getEventYearPassword = (year: number): string =>
  String(Math.abs(Math.trunc(year)) % 100).padStart(2, '0');

export const TimelineView: React.FC<TimelineViewProps> = ({
  timeline,
  logs = [],
  onDepthChange,
  onCrimsonChange,
  isAdmin = false,
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
  onOpenLog,
  onUpdateEventLogs,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeHudYear, setActiveHudYear] = useState(START_YEAR);
  const [isCrimsonActive, setIsCrimsonActive] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [unlockedEventIds, setUnlockedEventIds] = useState<Set<string>>(() => new Set());
  const [passwordInputs, setPasswordInputs] = useState<Record<string, string>>({});
  const [passwordErrors, setPasswordErrors] = useState<Record<string, boolean>>({});
  const [pickingLogEventId, setPickingLogEventId] = useState<string | null>(null);
  const [draftRelatedLogIds, setDraftRelatedLogIds] = useState<string[]>([]);
  const [logPickerQuery, setLogPickerQuery] = useState('');
  const [isSavingRelatedLogs, setIsSavingRelatedLogs] = useState(false);
  const [relatedLogsError, setRelatedLogsError] = useState('');
  const groupRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const logsById = useMemo(() => new Map(logs.map((l) => [l.id, l])), [logs]);

  const pickerLogs = useMemo(() => {
    const q = logPickerQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        (l.subtitle || '').toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.date.toLowerCase().includes(q)
    );
  }, [logs, logPickerQuery]);

  const handleOpenLogPicker = (event: TimelineEvent) => {
    const existingValid = (event.relatedLogIds || []).filter((id) => logsById.has(id));
    setDraftRelatedLogIds(existingValid);
    setLogPickerQuery('');
    setRelatedLogsError('');
    setPickingLogEventId(event.id);
  };

  const handleToggleDraftLogId = (logId: string) => {
    setDraftRelatedLogIds((prev) =>
      prev.includes(logId) ? prev.filter((id) => id !== logId) : [...prev, logId].slice(0, 30)
    );
  };

  const handleSaveRelatedLogs = async (event: TimelineEvent) => {
    if (!onUpdateEventLogs || isSavingRelatedLogs) return;
    setIsSavingRelatedLogs(true);
    setRelatedLogsError('');
    try {
      await onUpdateEventLogs(event, draftRelatedLogIds);
      setPickingLogEventId(null);
    } catch {
      setRelatedLogsError('저장 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsSavingRelatedLogs(false);
    }
  };

  const handlePasswordChange = (eventId: string, value: string) => {
    const digitsOnly = value.replace(/[^0-9]/g, '').slice(0, 2);
    setPasswordInputs((prev) => ({ ...prev, [eventId]: digitsOnly }));
    if (passwordErrors[eventId]) {
      setPasswordErrors((prev) => ({ ...prev, [eventId]: false }));
    }
  };

  const handleUnlockSubmit = (e: React.FormEvent, event: TimelineEvent) => {
    e.preventDefault();
    const entered = (passwordInputs[event.id] || '').trim();
    const expected = getEventYearPassword(event.depthMeters);

    if (entered === expected) {
      setUnlockedEventIds((prev) => {
        const next = new Set(prev);
        next.add(event.id);
        return next;
      });
      setPasswordInputs((prev) => ({ ...prev, [event.id]: '' }));
      setPasswordErrors((prev) => ({ ...prev, [event.id]: false }));
    } else {
      setPasswordErrors((prev) => ({ ...prev, [event.id]: true }));
    }
  };

  const handleRelockEvent = (eventId: string) => {
    setUnlockedEventIds((prev) => {
      const next = new Set(prev);
      next.delete(eventId);
      return next;
    });
    setPasswordInputs((prev) => ({ ...prev, [eventId]: '' }));
    setPasswordErrors((prev) => ({ ...prev, [eventId]: false }));
  };

  const yearGroups = React.useMemo(() => {
    const groups: {
      year: number;
      age: string | null;
      zoneName: string;
      isMilestone: boolean;
      events: TimelineEvent[];
    }[] = [];

    for (const event of timeline) {
      const year = event.depthMeters;
      const age =
        year >= START_YEAR && year <= 3400 ? `${year - START_YEAR + 1}세` : null;
      const normalizeZoneName = (zone: string) =>
        zone === '심해층 · 3319년의 균열 (3319 ~ 3320년)' ||
        zone === '심해저 · 비밀 연구소 (3321 ~ 3324년)'
          ? '심해층 · 균열 (3319 ~ 3324년)'
          : zone;

      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.year === year) {
        lastGroup.events.push(event);
        lastGroup.isMilestone = true;
      } else {
        groups.push({
          year,
          age,
          zoneName: normalizeZoneName(event.zoneName),
          isMilestone: true,
          events: [event],
        });
      }
    }

    return groups;
  }, [timeline]);

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const current = window.scrollY;
      const ratio = totalHeight > 0 ? Math.max(0, Math.min(1, current / totalHeight)) : 0;
      setScrollProgress(ratio);
      onDepthChange(ratio);

      const tailProgress = Math.max(0, Math.min(1, (ratio - 0.72) / 0.28));
      const effectiveFocusY = window.innerHeight * (0.40 + tailProgress * 0.46);
      const anchors: { year: number; top: number; bottom: number; anchorY: number }[] = [];

      yearGroups.forEach((g) => {
        const el = groupRefs.current.get(g.year);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        anchors.push({
          year: g.year,
          top: rect.top,
          bottom: rect.bottom,
          anchorY: rect.top + Math.min(72, rect.height * 0.24),
        });
      });

      // Calculate continuous timeline year from DOM positions
      let activeYearFloat = START_YEAR + ratio * (CURRENT_YEAR - START_YEAR);
      if (anchors.length > 0) {
        if (current <= 8) {
          activeYearFloat = anchors[0].year;
        } else if (ratio >= 0.985) {
          activeYearFloat = anchors[anchors.length - 1].year;
        } else if (effectiveFocusY <= anchors[0].anchorY) {
          activeYearFloat = anchors[0].year;
        } else if (effectiveFocusY >= anchors[anchors.length - 1].anchorY) {
          activeYearFloat = anchors[anchors.length - 1].year;
        } else {
          for (let i = 0; i < anchors.length - 1; i++) {
            const a = anchors[i];
            const b = anchors[i + 1];
            if (effectiveFocusY >= a.anchorY && effectiveFocusY <= b.anchorY) {
              const yearDelta = b.year - a.year;
              const exitY = Math.max(a.anchorY + 1, a.bottom - 16);
              if (yearDelta > 1 && b.anchorY > exitY) {
                if (effectiveFocusY <= exitY) {
                  const innerT = (effectiveFocusY - a.anchorY) / (exitY - a.anchorY);
                  activeYearFloat = a.year + innerT * 0.6;
                } else {
                  const gapT = (effectiveFocusY - exitY) / (b.anchorY - exitY);
                  activeYearFloat = a.year + 0.6 + gapT * (yearDelta - 0.6);
                }
              } else {
                const span = Math.max(1, b.anchorY - a.anchorY);
                const t = (effectiveFocusY - a.anchorY) / span;
                activeYearFloat = a.year + t * yearDelta;
              }
              break;
            }
          }
        }
      }

      setActiveHudYear(Math.round(activeYearFloat));

      // Crimson phase strictly emphasizes 3319~3321, softens after 3321,
      // and fades back to pitch-black from 3323 onward (fully black by ~3324.5)
      const smoothstep = (edge0: number, edge1: number, x: number) => {
        const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
        return t * t * (3 - 2 * t);
      };

      let crimson = 0;
      if (activeYearFloat >= 3318.2 && activeYearFloat < 3319.0) {
        crimson = smoothstep(3318.2, 3319.0, activeYearFloat);
      } else if (activeYearFloat >= 3319.0 && activeYearFloat <= 3321.5) {
        crimson = 1;
      } else if (activeYearFloat > 3321.5 && activeYearFloat < 3323.0) {
        crimson = 1 - smoothstep(3321.5, 3323.0, activeYearFloat) * 0.55;
      } else if (activeYearFloat >= 3323.0 && activeYearFloat < 3324.5) {
        crimson = 0.45 * (1 - smoothstep(3323.0, 3324.5, activeYearFloat));
      } else {
        crimson = 0;
      }

      const clampedCrimson = Math.max(0, Math.min(1, crimson));
      setIsCrimsonActive(clampedCrimson >= 0.46);
      onCrimsonChange?.(clampedCrimson);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [onDepthChange, onCrimsonChange, yearGroups]);

  const currentCalculatedYear = activeHudYear;
  const currentAge = currentCalculatedYear - START_YEAR + 1;

  const getEraPhaseLabel = (year: number) => {
    if (year < 3308) return '표층 · 유년기';
    if (year < 3319) return '중상층 · 성장기';
    if (year <= 3324) return '심해층 · 균열';
    return '최심 해연 · 현재';
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-3.5 sm:px-4 pt-4 md:pt-8 pb-36">
      {/* Floating Chronology HUD Bar */}
      <div
        className={`sticky top-14 md:top-18 z-20 mb-8 px-3.5 py-3 sm:p-3.5 rounded-2xl backdrop-blur-md flex items-center justify-between gap-2 transition-colors duration-300 ${
          isCrimsonActive
            ? 'bg-[#2a0710]/90 border border-rose-400/50 shadow-[0_8px_28px_rgba(127,29,29,0.42)]'
            : 'bg-white/92 border border-white/80 shadow-[0_8px_24px_rgba(6,65,115,0.18)]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors duration-300 ${
              isCrimsonActive
                ? 'bg-rose-950/90 border-rose-400/50 text-rose-300'
                : 'bg-sky-50 border-sky-200 text-sky-600'
            }`}
          >
            <Anchor size={18} />
          </div>
          <div className="min-w-0">
            <span
              className={`block text-[10px] font-mono-numbers tracking-[0.02em] uppercase font-semibold whitespace-nowrap transition-colors ${
                isCrimsonActive ? 'text-rose-300' : 'text-sky-700'
              }`}
            >
              TIMELINE YEAR
            </span>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span
                className={`text-base sm:text-lg font-bold font-mono-numbers whitespace-nowrap ${
                  isCrimsonActive ? 'text-white' : 'text-[#0b2d4d]'
                }`}
              >
                {currentCalculatedYear}년
              </span>
              <span
                className={`text-xs font-semibold font-mono-numbers whitespace-nowrap ${
                  isCrimsonActive ? 'text-rose-300' : 'text-sky-700'
                }`}
              >
                ({currentAge}세)
              </span>
            </div>
          </div>
        </div>

        {/* Era Phase Text */}
        <div className="text-right shrink-0">
          <span
            className={`text-[11px] font-semibold block whitespace-nowrap ${
              isCrimsonActive ? 'text-rose-200' : 'text-sky-700'
            }`}
          >
            {getEraPhaseLabel(currentCalculatedYear)}
          </span>
          <span
            className={`text-[10px] font-mono-numbers block whitespace-nowrap ${
              isCrimsonActive ? 'text-rose-300/75' : 'text-slate-500'
            }`}
          >
            진행률 {Math.round(scrollProgress * 100)}%
          </span>
        </div>
      </div>

      {/* Intro Header */}
      <div className="text-center mb-8 pt-2">
        <h1 className="text-[clamp(17px,4.8vw,30px)] sm:text-3xl font-bold tracking-[0.02em] text-white font-heading drop-shadow-sm whitespace-nowrap">
          CHRONOLOGICAL ARCHIVE
        </h1>

        {/* Scroll down prompt */}
        <div className="inline-flex items-center gap-1.5 mt-3 text-[11px] text-white/90 font-mono-numbers">
          <span>아래로 스크롤하여 심해 속으로</span>
          <ChevronDown size={14} className="animate-bounce" />
        </div>

        {isAdmin && onAddEvent && (
          <div className="mt-4">
            <button
              type="button"
              onClick={onAddEvent}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#0b2d4d] text-xs font-bold shadow-md inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>연대기 사건 추가</span>
            </button>
          </div>
        )}
      </div>

      {/* Vertical Timeline Track (Grouped by Year) */}
      <div className="relative pl-6 sm:pl-8 border-l-2 border-white/45 space-y-8 sm:space-y-10">
        {yearGroups.map((group) => {
          const isCrimsonYear = group.year >= 3319 && group.year <= 3321;

          return (
            <div
              key={group.year}
              ref={(el) => {
                if (el) groupRefs.current.set(group.year, el);
                else groupRefs.current.delete(group.year);
              }}
              className="relative group"
            >
              {/* Single Timeline Node per Year */}
              <div
                className={`absolute -left-[32px] sm:-left-[40px] top-4 w-4 h-4 rounded-full border-2 transition-transform duration-300 group-hover:scale-125 ${
                  isCrimsonYear
                    ? 'bg-rose-400 border-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.95)]'
                    : group.isMilestone
                      ? 'bg-white border-sky-300 shadow-[0_0_12px_rgba(255,255,255,0.9)]'
                      : 'bg-sky-200 border-white'
                }`}
              />

              {/* Unified Year Card */}
              <div
                className={`rounded-2xl transition-all duration-200 backdrop-blur-md overflow-hidden ${
                  isCrimsonYear
                    ? 'bg-white/95 border border-rose-300/80 hover:border-rose-400 shadow-[0_12px_34px_rgba(127,29,29,0.34)]'
                    : 'bg-white/92 border border-white/85 hover:border-sky-300 shadow-[0_10px_28px_rgba(6,55,105,0.18)]'
                }`}
              >
                {/* Shared Year Header */}
                <div
                  className={`px-5 sm:px-6 py-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                    isCrimsonYear
                      ? 'bg-gradient-to-r from-[#4a0b17] via-[#6e1224] to-[#2e0710] border-rose-300/30'
                      : 'bg-sky-50/80 border-sky-100'
                  }`}
                >
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-mono-numbers font-bold text-base sm:text-lg ${
                        isCrimsonYear ? 'text-white' : 'text-[#0b2d4d]'
                      }`}
                    >
                      {group.year}년
                    </span>
                    {group.age && (
                      <span
                        className={`font-mono-numbers font-semibold text-xs sm:text-sm ${
                          isCrimsonYear ? 'text-rose-200' : 'text-sky-700'
                        }`}
                      >
                        ({group.age})
                      </span>
                    )}
                    {group.events.length > 1 && (
                      <span
                        className={`text-[11px] font-mono-numbers ${
                          isCrimsonYear ? 'text-rose-200/80' : 'text-slate-500'
                        }`}
                      >
                        · {group.events.length}건
                      </span>
                    )}
                  </div>

                  <span
                    className={`text-[10px] font-mono-numbers font-semibold tracking-wider uppercase ${
                      isCrimsonYear ? 'text-rose-200/90' : 'text-cyan-700'
                    }`}
                  >
                    {group.zoneName}
                  </span>
                </div>

                {/* Individual Events Inside the Year */}
                <div className={isCrimsonYear ? 'divide-y divide-rose-100' : 'divide-y divide-sky-100/90'}>
                  {group.events.map((event, idx) => {
                    const hasSummary = Boolean(event.summary && event.summary.trim().length > 0);
                    const hasDetails = Boolean(event.details && event.details.trim().length > 0);
                    const isConfirmingDelete = confirmDeleteId === event.id;
                    const hasExtraDate =
                      Boolean(event.dateIdentifier) &&
                      event.dateIdentifier !== `${group.year}년`;
                    const hasExtraPeriod =
                      Boolean(event.period) && event.period !== group.age;

                    const isRestricted = isRestrictedTimelineEvent(event.title);
                    const isUnlocked = unlockedEventIds.has(event.id);
                    const isLocked = isRestricted && !isUnlocked;

                    const attachedLogs = (event.relatedLogIds || [])
                      .map((id) => logsById.get(id))
                      .filter((item): item is LogEntry => Boolean(item));
                    const isPickingThisEvent = pickingLogEventId === event.id;
                    const showRelatedLogsSection =
                      attachedLogs.length > 0 || Boolean(isAdmin && onUpdateEventLogs);

                    const showMetaRow =
                      group.events.length > 1 ||
                      hasExtraDate ||
                      hasExtraPeriod ||
                      isAdmin ||
                      (isRestricted && isUnlocked);

                    return (
                      <div key={event.id} className="px-4 py-4 sm:px-6 sm:py-5">
                        {/* Compact Top Meta Row (Numbering / Date + Unlock Badge + Admin Edit/Delete) */}
                        {showMetaRow && (
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div
                              className={`flex flex-wrap items-center gap-1.5 text-[11px] font-mono-numbers ${
                                isCrimsonYear ? 'text-rose-700/85' : 'text-sky-700/85'
                              }`}
                            >
                              {group.events.length > 1 && (
                                <span
                                  className={`font-bold ${
                                    isCrimsonYear ? 'text-rose-700' : 'text-sky-600'
                                  }`}
                                >
                                  #{String(idx + 1).padStart(2, '0')}
                                </span>
                              )}
                              {hasExtraDate && (
                                <span>
                                  {group.events.length > 1 ? '· ' : ''}
                                  {event.dateIdentifier}
                                </span>
                              )}
                              {hasExtraPeriod && (
                                <span className="font-semibold">
                                  {group.events.length > 1 || hasExtraDate ? '· ' : ''}
                                  {event.period}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                              {isRestricted && isUnlocked && (
                                <button
                                  type="button"
                                  onClick={() => handleRelockEvent(event.id)}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    isCrimsonYear
                                      ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200/80'
                                      : 'text-sky-700 bg-sky-50 hover:bg-sky-100 border-sky-200/80'
                                  }`}
                                  title="다시 잠금"
                                >
                                  <LockOpen size={11} />
                                  <span>잠금</span>
                                </button>
                              )}

                              {isAdmin && (
                                <>
                                  {onEditEvent && !isConfirmingDelete && (
                                    <button
                                      type="button"
                                      onClick={() => onEditEvent(event)}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 transition-colors cursor-pointer"
                                      aria-label={`${event.title} 수정`}
                                    >
                                      <Pencil size={11} />
                                      <span>수정</span>
                                    </button>
                                  )}
                                  {onDeleteEvent && !isConfirmingDelete && (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(event.id)}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold text-rose-600 bg-rose-50/80 hover:bg-rose-100 border border-rose-200/80 transition-colors cursor-pointer"
                                      aria-label={`${event.title} 삭제`}
                                    >
                                      <Trash2 size={11} />
                                      <span>삭제</span>
                                    </button>
                                  )}
                                  {onDeleteEvent && isConfirmingDelete && (
                                    <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-0.5">
                                      <span className="text-[10px] font-semibold text-rose-700">
                                        삭제?
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onDeleteEvent(event.id);
                                          setConfirmDeleteId(null);
                                        }}
                                        className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                                      >
                                        확인
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-1.5 py-0.5 rounded bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-semibold cursor-pointer"
                                      >
                                        취소
                                      </button>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Event Content Wrapper (Blurred & Password-Gated for Experiment/Lab Entries) */}
                        <div className={`relative ${isLocked ? 'min-h-[156px] rounded-xl overflow-hidden' : ''}`}>
                          <div
                            aria-hidden={isLocked}
                            className={`transition-all duration-500 ${
                              isLocked
                                ? 'blur-[8px] select-none pointer-events-none opacity-55 p-1'
                                : ''
                            }`}
                          >
                            {/* Full-Width Single-Line Event Title */}
                            <h2
                              className={`text-[clamp(11.5px,3.2vw,15px)] sm:text-[15px] font-bold tracking-[-0.025em] leading-snug break-keep ${
                                hasSummary ||
                                Boolean(event.imageUrl) ||
                                hasDetails ||
                                event.depthMeters < CURRENT_YEAR
                                  ? 'mb-2.5'
                                  : ''
                              } ${isCrimsonYear ? 'text-[#310a12]' : 'text-[#0b2d4d]'}`}
                            >
                              {event.title}
                            </h2>

                            {/* Optional Short Summary */}
                            {hasSummary && (
                              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-3">
                                {event.summary}
                              </p>
                            )}

                            {/* Optional Single Attached Photo (Unified 16:9 Frame) */}
                            {event.imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxImage({ url: event.imageUrl!, title: event.title })
                                }
                                tabIndex={isLocked ? -1 : 0}
                                className={`group/img relative block w-full aspect-video mb-3 rounded-xl overflow-hidden border transition-all cursor-zoom-in ${
                                  isCrimsonYear
                                    ? 'border-rose-200/80 bg-rose-950/5 hover:border-rose-300'
                                    : 'border-sky-200/80 bg-slate-50 hover:border-sky-300'
                                }`}
                                aria-label={`${event.title} 첨부 사진 크게 보기`}
                              >
                                <img
                                  src={event.imageUrl}
                                  alt={`${event.title} 관련 사진`}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover block transition-transform duration-300 group-hover/img:scale-[1.02]"
                                />
                              </button>
                            )}

                            {/* Details Box below event (omitted on 3325 current year when empty) */}
                            {hasDetails ? (
                              <div
                                className={`p-3.5 rounded-xl border text-xs sm:text-[13px] text-slate-700 leading-relaxed whitespace-pre-line ${
                                  isCrimsonYear
                                    ? 'bg-rose-50/75 border-rose-200/75'
                                    : 'bg-sky-50/90 border-sky-200/70'
                                }`}
                              >
                                {event.details}
                              </div>
                            ) : event.depthMeters < CURRENT_YEAR ? (
                              isAdmin && onEditEvent ? (
                                <button
                                  type="button"
                                  tabIndex={isLocked ? -1 : 0}
                                  onClick={() => onEditEvent(event)}
                                  className={`w-full p-3 rounded-xl border border-dashed text-left text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                                    isCrimsonYear
                                      ? 'border-rose-300/90 bg-rose-50/45 hover:bg-rose-50 text-rose-800/85 hover:text-rose-900'
                                      : 'border-sky-300/90 bg-sky-50/45 hover:bg-sky-50 text-sky-700/85 hover:text-sky-800'
                                  }`}
                                >
                                  <Pencil size={12} className="shrink-0" />
                                  <span>이 사건의 요약 작성하기...</span>
                                </button>
                              ) : (
                                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/60 text-xs text-slate-400">
                                  사건 요약
                                </div>
                              )
                            ) : null}

                            {/* Attached Related Logs (기록실 관련글) */}
                            {showRelatedLogsSection && (
                              <div
                                className={`mt-3 pt-2.5 border-t ${
                                  isCrimsonYear ? 'border-rose-100' : 'border-sky-100/90'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span
                                    className={`text-[11px] font-mono-numbers tabular-nums font-semibold ${
                                      isCrimsonYear ? 'text-rose-800/80' : 'text-sky-800/80'
                                    }`}
                                  >
                                    관련글 ({attachedLogs.length}개)
                                  </span>
                                  {isAdmin && onUpdateEventLogs && (
                                    <button
                                      type="button"
                                      tabIndex={isLocked ? -1 : 0}
                                      onClick={() =>
                                        isPickingThisEvent
                                          ? setPickingLogEventId(null)
                                          : handleOpenLogPicker(event)
                                      }
                                      className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                        isCrimsonYear
                                          ? 'bg-rose-50 hover:bg-rose-100 border-rose-200/90 text-rose-700'
                                          : 'bg-sky-50 hover:bg-sky-100 border-sky-200/90 text-sky-700'
                                      }`}
                                    >
                                      {isPickingThisEvent ? (
                                        <>
                                          <X size={10} />
                                          <span>닫기</span>
                                        </>
                                      ) : (
                                        <>
                                          <Plus size={10} />
                                          <span>글 첨부</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>

                                {isPickingThisEvent && isAdmin && onUpdateEventLogs && (
                                  <div
                                    className={`mb-2.5 p-3 rounded-xl border space-y-2.5 ${
                                      isCrimsonYear
                                        ? 'bg-rose-50/70 border-rose-200/90'
                                        : 'bg-sky-50/75 border-sky-200/90'
                                    }`}
                                  >
                                    {logs.length > 5 && (
                                      <input
                                        type="text"
                                        value={logPickerQuery}
                                        onChange={(e) => setLogPickerQuery(e.target.value)}
                                        placeholder="기록실 글 제목, 문서코드 검색..."
                                        className={`w-full h-8 px-2.5 rounded-lg bg-white border text-[11px] text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none ${
                                          isCrimsonYear
                                            ? 'border-rose-200 focus:border-rose-400'
                                            : 'border-sky-200 focus:border-sky-400'
                                        }`}
                                      />
                                    )}
                                    {pickerLogs.length === 0 ? (
                                      <p className="text-[11px] text-slate-500 py-2 text-center">
                                        첨부할 기록실 글이 없습니다.
                                      </p>
                                    ) : (
                                      <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
                                        {pickerLogs.map((log) => {
                                          const isChecked = draftRelatedLogIds.includes(log.id);
                                          return (
                                            <button
                                              key={log.id}
                                              type="button"
                                              onClick={() => handleToggleDraftLogId(log.id)}
                                              className={`w-full px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                isChecked
                                                  ? isCrimsonYear
                                                    ? 'bg-rose-100/90 border-rose-300 text-[#310a12]'
                                                    : 'bg-sky-100/90 border-sky-300 text-[#0b2d4d]'
                                                  : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50'
                                              }`}
                                            >
                                              <div className="min-w-0">
                                                <span className="block text-[11px] font-semibold truncate">
                                                  {log.title}
                                                </span>
                                                <span className="block text-[10px] text-slate-500 font-mono-numbers truncate mt-0.5">
                                                  {log.code} · {log.category} · {log.date}
                                                </span>
                                              </div>
                                              <span
                                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                                  isChecked
                                                    ? isCrimsonYear
                                                      ? 'bg-rose-600 border-rose-600 text-white'
                                                      : 'bg-sky-600 border-sky-600 text-white'
                                                    : 'border-slate-300 bg-white'
                                                }`}
                                              >
                                                {isChecked && <Check size={11} strokeWidth={3} />}
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                    {relatedLogsError && (
                                      <p className="text-[10px] text-rose-600 font-medium">
                                        {relatedLogsError}
                                      </p>
                                    )}
                                    <div className="flex items-center justify-end gap-1.5 pt-1">
                                      <button
                                        type="button"
                                        disabled={isSavingRelatedLogs}
                                        onClick={() => setPickingLogEventId(null)}
                                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                                      >
                                        취소
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isSavingRelatedLogs}
                                        onClick={() => handleSaveRelatedLogs(event)}
                                        className={`px-3 py-1 rounded-lg text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                                          isCrimsonYear
                                            ? 'bg-rose-700 hover:bg-rose-800'
                                            : 'bg-sky-700 hover:bg-sky-800'
                                        }`}
                                      >
                                        {isSavingRelatedLogs ? (
                                          <>
                                            <Loader2 size={11} className="animate-spin" />
                                            <span>저장 중...</span>
                                          </>
                                        ) : (
                                          <span>저장 ({draftRelatedLogIds.length})</span>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {attachedLogs.length > 0 && (
                                  <div className="space-y-1.5">
                                    {attachedLogs.map((log) => (
                                      <button
                                        type="button"
                                        key={log.id}
                                        tabIndex={isLocked ? -1 : 0}
                                        onClick={() => onOpenLog?.(log.id)}
                                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer transition-colors text-left group/log ${
                                          isCrimsonYear
                                            ? 'bg-white hover:bg-rose-50/80 border-rose-200/80 hover:border-rose-300'
                                            : 'bg-white hover:bg-sky-50/80 border-sky-200/80 hover:border-sky-300'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <FileText
                                            size={13}
                                            className={`shrink-0 ${
                                              isCrimsonYear ? 'text-rose-600' : 'text-sky-600'
                                            }`}
                                          />
                                          <div className="min-w-0">
                                            <span
                                              className={`text-xs font-semibold truncate block ${
                                                isCrimsonYear
                                                  ? 'text-[#310a12] group-hover/log:text-rose-900'
                                                  : 'text-[#0b2d4d] group-hover/log:text-sky-800'
                                              }`}
                                            >
                                              {log.title}
                                            </span>
                                            <span className="text-[10px] text-slate-500 font-mono-numbers truncate block mt-0.5">
                                              {log.code} · {log.category} · {log.date}
                                            </span>
                                          </div>
                                        </div>
                                        <div
                                          className={`flex items-center gap-1 text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                                            isCrimsonYear ? 'text-rose-700' : 'text-sky-700'
                                          }`}
                                        >
                                          <span>열람</span>
                                          <ArrowRight size={12} />
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Restricted Access Overlay */}
                          {isLocked && (
                            <div
                              className={`absolute inset-0 z-10 flex flex-col items-center justify-center p-4 rounded-xl backdrop-blur-[3px] border text-center ${
                                isCrimsonYear
                                  ? 'bg-[#2a0710]/76 border-rose-400/35'
                                  : 'bg-[#071e36]/76 border-sky-300/35'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 border ${
                                  isCrimsonYear
                                    ? 'bg-rose-950/85 border-rose-400/45 text-rose-200'
                                    : 'bg-sky-950/85 border-sky-300/45 text-sky-200'
                                }`}
                              >
                                <Lock size={14} />
                              </div>

                              <p className="text-xs sm:text-[13px] font-bold tracking-tight text-white mb-3 drop-shadow-sm">
                                접근할 권한이 없습니다.
                              </p>

                              <form
                                onSubmit={(e) => handleUnlockSubmit(e, event)}
                                className="flex items-center justify-center gap-1.5 w-full max-w-[210px]"
                              >
                                <input
                                  type="password"
                                  inputMode="numeric"
                                  maxLength={2}
                                  autoComplete="off"
                                  value={passwordInputs[event.id] || ''}
                                  onChange={(e) => handlePasswordChange(event.id, e.target.value)}
                                  placeholder="비밀번호"
                                  aria-label="열람 비밀번호 입력"
                                  className={`w-full min-h-[34px] px-3 py-1.5 rounded-lg text-xs text-center font-mono-numbers tracking-[0.25em] text-white placeholder:tracking-normal placeholder:text-white/55 focus:outline-none border transition-colors ${
                                    passwordErrors[event.id]
                                      ? 'bg-rose-950/80 border-rose-400 ring-1 ring-rose-400/60'
                                      : isCrimsonYear
                                        ? 'bg-black/35 border-rose-300/40 focus:border-rose-300'
                                        : 'bg-black/35 border-sky-300/40 focus:border-sky-300'
                                  }`}
                                />
                                <button
                                  type="submit"
                                  className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                                    isCrimsonYear
                                      ? 'bg-rose-500/90 hover:bg-rose-500 text-white'
                                      : 'bg-sky-500/90 hover:bg-sky-500 text-white'
                                  }`}
                                >
                                  확인
                                </button>
                              </form>

                              {passwordErrors[event.id] && (
                                <p className="mt-1.5 text-[11px] font-medium text-rose-200">
                                  비밀번호가 올바르지 않습니다.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Abyss Bottom Termination Marker */}
      <div className="mt-16 text-center flex flex-col items-center">
        <div className="w-12 h-12 rounded-full border border-white/50 bg-white/15 backdrop-blur-sm flex items-center justify-center text-white shadow-[0_0_20px_rgba(125,211,252,0.35)] mb-3">
          <Waves size={20} />
        </div>
        <span className="text-xs font-mono-numbers text-sky-100 tracking-[0.02em] uppercase">
          CURRENT HORIZON
        </span>
        <p className="text-xs text-sky-100/80 mt-1 max-w-xs">
          현재 시점인 3325년에 도달했습니다.
        </p>
      </div>

      {/* Attached Photo Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-md flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-3xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between gap-3 mb-3 px-1">
              <span className="text-xs sm:text-sm font-semibold text-white truncate">
                {lightboxImage.title}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="min-h-[36px] min-w-[36px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="사진 닫기"
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={lightboxImage.url}
              alt={`${lightboxImage.title} 첨부 사진`}
              referrerPolicy="no-referrer"
              className="w-full aspect-video object-cover rounded-xl border border-white/15 shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
