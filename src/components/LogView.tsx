import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { LogEntry } from '../types/archive';
import {
  Search,
  FileText,
  ChevronRight,
  X,
  Plus,
  Trash2,
  Music,
  ArrowUpDown,
  Loader2,
  PenLine,
  Moon,
  Sun,
  Share2,
  Check,
} from 'lucide-react';
import {
  parseLogDateSortKey,
  extractYouTubeId,
  getReaderBlockFontSizeClass,
  renderRichTextNodes,
} from '../utils/logHelpers';
import { loadArchiveLogMedia } from '../services/archiveFirestore';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe or mobile browsers
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.className = 'fixed -top-96 left-0 opacity-0 pointer-events-none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

function buildLogShareUrl(logId: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set('log', logId);
  url.hash = '';
  return url.toString();
}

function syncBrowserLogQuery(logId: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (logId) {
      url.searchParams.set('log', logId);
    } else {
      url.searchParams.delete('log');
    }
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignore history API restrictions in sandboxed environments
  }
}

const READER_DARK_KEY = 'atlantis_reader_dark_v1';
const READER_FONT_STEP_KEY = 'atlantis_reader_font_step_v1';

function loadInitialReaderDark(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(READER_DARK_KEY) === '1';
  } catch {
    return false;
  }
}

function loadInitialReaderFontStep(): number {
  try {
    if (typeof window === 'undefined') return 1;
    const raw = window.localStorage?.getItem(READER_FONT_STEP_KEY);
    if (raw === null) return 1;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(4, parsed)) : 1;
  } catch {
    return 1;
  }
}

interface LogViewProps {
  logs: LogEntry[];
  isAdmin?: boolean;
  deletableIds?: Set<string>;
  mediaRefreshKey?: number;
  initialSharedLogParam?: string | null;
  onClearSharedLogParam?: () => void;
  onReaderOpenChange?: (isOpen: boolean) => void;
  onAddLog?: () => void;
  onEditLog?: (log: LogEntry, resolvedMedia: Record<string, string>) => void;
  onDeleteLog?: (id: string) => void;
}

export const LogView: React.FC<LogViewProps> = ({
  logs,
  isAdmin = false,
  deletableIds,
  mediaRefreshKey = 0,
  initialSharedLogParam = null,
  onClearSharedLogParam,
  onReaderOpenChange,
  onAddLog,
  onEditLog,
  onDeleteLog,
}) => {
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [mediaCache, setMediaCache] = useState<Record<string, Record<string, string>>>({});
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [isReaderDark, setIsReaderDark] = useState<boolean>(() => loadInitialReaderDark());
  const [readerFontStep, setReaderFontStep] = useState<number>(() => loadInitialReaderFontStep());
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);
  const [sharedLookupTimedOut, setSharedLookupTimedOut] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const openLogReader = useCallback((logId: string) => {
    setSelectedLogId(logId);
    syncBrowserLogQuery(logId);
  }, []);

  const closeLogReader = useCallback(() => {
    setSelectedLogId(null);
    syncBrowserLogQuery(null);
    onClearSharedLogParam?.();
  }, [onClearSharedLogParam]);

  const handleShareLog = useCallback(async (log: LogEntry) => {
    const shareUrl = buildLogShareUrl(log.id);
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedLogId(log.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLogId(null);
        copyTimerRef.current = null;
      }, 2200);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Auto-open shared article link (?log=<id-or-code>) as soon as logs load
  useEffect(() => {
    if (!initialSharedLogParam) {
      setSharedLookupTimedOut(false);
      return;
    }

    const matched = logs.find(
      (l) => l.id === initialSharedLogParam || l.code === initialSharedLogParam
    );
    if (matched) {
      setSelectedLogId(matched.id);
      syncBrowserLogQuery(matched.id);
      setSharedLookupTimedOut(false);
      onClearSharedLogParam?.();
      return;
    }

    const timer = window.setTimeout(() => {
      setSharedLookupTimedOut(true);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [initialSharedLogParam, logs, onClearSharedLogParam]);

  const toggleReaderDark = () => {
    setIsReaderDark((prev) => {
      const next = !prev;
      try {
        window.localStorage?.setItem(READER_DARK_KEY, next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const adjustReaderFontStep = (delta: -1 | 1) => {
    setReaderFontStep((prev) => {
      const next = Math.max(0, Math.min(4, prev + delta));
      try {
        window.localStorage?.setItem(READER_FONT_STEP_KEY, String(next));
      } catch {}
      return next;
    });
  };

  const categories = ['전체', '자서전', '인물 비망록', '3325'];

  const selectedLog = useMemo(
    () => (selectedLogId ? logs.find((l) => l.id === selectedLogId) || null : null),
    [logs, selectedLogId]
  );

  // Sync reader open state with App so site-wide BGM pauses automatically while reading a log
  useEffect(() => {
    onReaderOpenChange?.(Boolean(selectedLog || initialSharedLogParam));
  }, [selectedLog, initialSharedLogParam, onReaderOpenChange]);

  useEffect(() => {
    return () => {
      onReaderOpenChange?.(false);
    };
  }, [onReaderOpenChange]);

  // Invalidate cached media after an edit so newly uploaded GIFs/photos load immediately
  useEffect(() => {
    if (mediaRefreshKey > 0) {
      setMediaCache({});
    }
  }, [mediaRefreshKey]);

  // Fetch attached subcollection media (photos / GIFs) when opening a log
  useEffect(() => {
    if (!selectedLog) return;

    const hasMediaRefs = selectedLog.blocks?.some((b) => b.type === 'image' && b.mediaId);
    if (!hasMediaRefs || mediaCache[selectedLog.id]) return;

    let cancelled = false;
    setIsLoadingMedia(true);
    loadArchiveLogMedia(selectedLog.id)
      .then((resolved) => {
        if (!cancelled) {
          setMediaCache((prev) => ({ ...prev, [selectedLog.id]: resolved }));
        }
      })
      .catch((err) => {
        console.error('Failed to load log media:', err);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMedia(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedLog, mediaCache]);

  const filteredLogs = useMemo(() => {
    const matched = logs.filter((log) => {
      const matchCat = selectedCategory === '전체' || log.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        log.title.toLowerCase().includes(q) ||
        (log.subtitle || '').toLowerCase().includes(q) ||
        log.code.toLowerCase().includes(q) ||
        log.date.toLowerCase().includes(q) ||
        log.preview.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });

    return [...matched].sort((a, b) => {
      const keyA =
        typeof a.dateSortKey === 'number' && a.dateSortKey > 0
          ? a.dateSortKey
          : parseLogDateSortKey(a.date);
      const keyB =
        typeof b.dateSortKey === 'number' && b.dateSortKey > 0
          ? b.dateSortKey
          : parseLogDateSortKey(b.date);

      if (keyA !== keyB) {
        return sortOrder === 'asc' ? keyA - keyB : keyB - keyA;
      }
      return sortOrder === 'asc'
        ? a.code.localeCompare(b.code)
        : b.code.localeCompare(a.code);
    });
  }, [logs, selectedCategory, searchQuery, sortOrder]);

  const selectedYoutubeId = selectedLog?.youtubeUrl
    ? extractYouTubeId(selectedLog.youtubeUrl)
    : null;
  const resolvedMedia = selectedLog ? mediaCache[selectedLog.id] || {} : {};

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pt-4 md:pt-8 pb-32">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 pb-3 border-b border-white/25">
        <div>
          <span className="text-[11px] font-mono-numbers tracking-[0.02em] text-sky-50 uppercase drop-shadow-xs">
            ARCHIVAL REPOSITORY // RESEARCH LOGS
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-heading mt-0.5 drop-shadow-xs">
            기록 및 연구 로그 서고
          </h1>
        </div>
        {isAdmin && onAddLog && (
          <button
            type="button"
            onClick={onAddLog}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#0b2d4d] text-xs font-bold shadow-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus size={14} />
            <span>로그 기록 추가</span>
          </button>
        )}
      </div>

      {/* Search & Filter Controls */}
      <div className="space-y-3 mb-6">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-600" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="기록명, 부제목, 문서 코드, 일시 검색..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/92 border border-white/80 text-sm text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:bg-white backdrop-blur-md shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="min-h-[44px] min-w-[44px] absolute right-0 top-0 flex items-center justify-center text-slate-400 hover:text-slate-700"
              aria-label="검색어 지우기"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Category Tabs + Date Sort Toggle */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[38px] px-3.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                    isActive
                      ? 'bg-sky-700 text-white border-sky-600 shadow-sm'
                      : 'bg-white/85 text-slate-700 border-white/80 hover:bg-white hover:text-sky-800'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {logs.length > 1 && (
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white/85 hover:bg-white text-[#0b2d4d] border border-white/80 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer mb-1"
              title="기록 일시 정렬 순서 변경"
            >
              <ArrowUpDown size={12} className="text-sky-700" />
              <span>{sortOrder === 'asc' ? '일시순' : '최신순'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Logs List */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          searchQuery.trim() ? (
            <div className="py-10 text-center">
              <p className="text-xs text-white/90 drop-shadow-xs">검색 결과가 없습니다.</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2.5 text-xs text-sky-100 font-semibold underline underline-offset-4 cursor-pointer"
              >
                검색어 초기화
              </button>
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="text-xs text-white/90 font-medium tracking-wide drop-shadow-xs">
                아직 글이 등록되지 않았습니다.
              </p>
            </div>
          )
        ) : (
          filteredLogs.map((log) => {
            const hasBgm = Boolean(log.youtubeUrl && extractYouTubeId(log.youtubeUrl));
            return (
              <button
                key={log.id}
                type="button"
                onClick={() => openLogReader(log.id)}
                className="w-full text-left p-4 sm:p-5 rounded-2xl bg-white/92 hover:bg-white active:scale-[0.99] border border-white/80 hover:border-sky-300 transition-all duration-200 backdrop-blur-md shadow-[0_8px_24px_rgba(6,65,115,0.14)] flex items-start justify-between gap-3 group relative overflow-hidden cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 group-hover:text-sky-700 group-hover:bg-sky-100 transition-colors shrink-0 mt-0.5">
                    <FileText size={20} />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono-numbers">
                      <span className="text-sky-700 font-bold">{log.code}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-cyan-700 font-semibold">{log.category}</span>
                      <span className="text-slate-300">·</span>
                      <span>{log.date}</span>
                      {hasBgm && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="inline-flex items-center gap-0.5 text-sky-700 font-semibold">
                            <Music size={10} />
                            BGM
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-novel text-sm sm:text-base font-bold text-[#0b2d4d] group-hover:text-sky-800 transition-colors break-keep">
                      {log.title}
                    </h2>

                    {log.subtitle ? (
                      <p className="font-novel text-xs text-slate-500 font-medium line-clamp-1 break-keep">
                        {log.subtitle}
                      </p>
                    ) : (
                      <p className="font-novel text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {log.preview}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-center">
                  <ChevronRight
                    size={18}
                    className="text-slate-400 group-hover:text-sky-600 transition-colors"
                  />
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Direct Shared Link Loading Overlay */}
      {initialSharedLogParam &&
        !selectedLog &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-50 flex items-center justify-center p-6 transition-colors duration-200 ${
              isReaderDark ? 'bg-[#121417] text-[#dde2e8]' : 'bg-white text-[#0b2d4d]'
            }`}
          >
            <div className="max-w-xs w-full text-center space-y-4">
              {!sharedLookupTimedOut ? (
                <>
                  <Loader2
                    size={26}
                    className={`animate-spin mx-auto ${
                      isReaderDark ? 'text-sky-400' : 'text-sky-600'
                    }`}
                  />
                  <p className="font-novel text-sm">공유된 문서를 불러오는 중...</p>
                </>
              ) : (
                <>
                  <p className="font-novel text-sm">
                    요청하신 문서를 찾을 수 없거나 삭제되었습니다.
                  </p>
                  <button
                    type="button"
                    onClick={closeLogReader}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      isReaderDark
                        ? 'bg-[#1b1f25] border-white/15 text-slate-200 hover:bg-white/10'
                        : 'bg-sky-50 border-sky-200 text-sky-800 hover:bg-sky-100'
                    }`}
                  >
                    기록실 목록 보기
                  </button>
                </>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Full Document Reader Modal (portaled to body so it sits cleanly above the z-40 top header) */}
      {selectedLog &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-colors duration-200 ${
              isReaderDark ? 'bg-black/85 backdrop-blur-md' : 'bg-[#072b4d]/70 backdrop-blur-md'
            }`}
            onClick={closeLogReader}
          >
            <div
              className={`w-full sm:max-w-2xl h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl transition-colors duration-200 ${
                isReaderDark
                  ? 'bg-[#121417] border-0 sm:border sm:border-white/10'
                  : 'bg-white border-0 sm:border sm:border-sky-200'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Slim Reader Control Bar: Font Size + Dark Mode + Close */}
              <div
                className={`px-4 sm:px-6 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 transition-colors duration-200 ${
                  isReaderDark
                    ? 'bg-[#121417] border-white/10'
                    : 'bg-white border-slate-100'
                }`}
              >
              <div className="flex items-center gap-1.5">
                {/* Font Size Stepper */}
                <div
                  className={`inline-flex items-center rounded-xl border p-0.5 ${
                    isReaderDark
                      ? 'bg-[#1b1f25] border-white/10'
                      : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => adjustReaderFontStep(-1)}
                    disabled={readerFontStep <= 0}
                    className={`h-7 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-30 ${
                      isReaderDark
                        ? 'text-slate-200 hover:bg-white/10'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                    aria-label="글씨 작게"
                    title="글씨 작게"
                  >
                    가-
                  </button>
                  <span
                    className={`px-1.5 text-[10px] font-mono-numbers font-semibold select-none ${
                      isReaderDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {readerFontStep + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustReaderFontStep(1)}
                    disabled={readerFontStep >= 4}
                    className={`h-7 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-30 ${
                      isReaderDark
                        ? 'text-slate-200 hover:bg-white/10'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                    aria-label="글씨 크게"
                    title="글씨 크게"
                  >
                    가+
                  </button>
                </div>

                {/* Dark Mode Toggle */}
                <button
                  type="button"
                  onClick={toggleReaderDark}
                  className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isReaderDark
                      ? 'bg-[#1b1f25] border-white/10 text-amber-300 hover:bg-white/10'
                      : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:bg-slate-100'
                  }`}
                  aria-label={isReaderDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
                >
                  {isReaderDark ? <Sun size={13} /> : <Moon size={13} />}
                  <span>{isReaderDark ? '라이트' : '다크'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={closeLogReader}
                className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isReaderDark
                    ? 'text-slate-400 hover:text-white hover:bg-white/10'
                    : 'text-slate-500 hover:text-[#0b2d4d] hover:bg-slate-50'
                }`}
                aria-label="문서 닫기"
              >
                <X size={20} />
              </button>
            </div>

            {/* Document Body */}
            <div
              className={`px-5 sm:px-8 pt-5 pb-12 overflow-y-auto space-y-6 transition-colors duration-200 ${
                isReaderDark ? 'bg-[#121417] text-[#dde2e8]' : 'bg-white text-[#0b2d4d]'
              }`}
            >
              <div
                className={`pb-4 border-b ${
                  isReaderDark ? 'border-white/10' : 'border-slate-100'
                }`}
              >
                <h1
                  className={`font-novel text-lg sm:text-xl font-bold break-keep ${
                    isReaderDark ? 'text-[#f3f6fa]' : 'text-[#0b2d4d]'
                  }`}
                >
                  {selectedLog.title}
                </h1>
                {selectedLog.subtitle && (
                  <p
                    className={`font-novel text-xs sm:text-sm mt-1 break-keep ${
                      isReaderDark ? 'text-[#9aa4b2]' : 'text-slate-500'
                    }`}
                  >
                    {selectedLog.subtitle}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                  <div
                    className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${
                      isReaderDark ? 'text-[#8c96a4]' : 'text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={`text-[11px] font-medium ${
                          isReaderDark ? 'text-[#6c7582]' : 'text-slate-400'
                        }`}
                      >
                        문서코드
                      </span>
                      <span
                        className={`font-mono-numbers font-bold ${
                          isReaderDark ? 'text-sky-400' : 'text-sky-700'
                        }`}
                      >
                        {selectedLog.code}
                      </span>
                    </span>
                    <span className={isReaderDark ? 'text-white/20' : 'text-slate-300'}>·</span>
                    <span className={`font-semibold ${isReaderDark ? 'text-cyan-400' : 'text-cyan-700'}`}>
                      {selectedLog.category}
                    </span>
                    <span className={isReaderDark ? 'text-white/20' : 'text-slate-300'}>·</span>
                    <span className="font-mono-numbers">{selectedLog.date}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleShareLog(selectedLog)}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                      copiedLogId === selectedLog.id
                        ? isReaderDark
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : isReaderDark
                          ? 'bg-[#1b1f25] border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                          : 'bg-slate-50 border-slate-200/90 text-slate-600 hover:bg-sky-50 hover:border-sky-200 hover:text-sky-700'
                    }`}
                    aria-label="문서 링크 복사하기"
                    title="이 글의 링크 복사"
                  >
                    {copiedLogId === selectedLog.id ? (
                      <>
                        <Check size={12} />
                        <span>링크 복사됨</span>
                      </>
                    ) : (
                      <>
                        <Share2 size={12} />
                        <span>공유</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Clean YouTube Embed */}
              {selectedYoutubeId && (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${selectedYoutubeId}?rel=0`}
                    title={selectedLog.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              )}

              {/* Rich Blocks OR Legacy Content */}
              {selectedLog.blocks && selectedLog.blocks.length > 0 ? (
                <div className="space-y-5">
                  {selectedLog.blocks.map((block) => {
                    if (block.type === 'text') {
                      if (!block.text?.trim()) return null;
                      return (
                        <div
                          key={block.id}
                          className={`font-novel whitespace-pre-wrap ${
                            isReaderDark ? 'text-[#dde2e8]' : 'text-slate-800'
                          } ${getReaderBlockFontSizeClass(readerFontStep, block.fontSize)}`}
                        >
                          {renderRichTextNodes(block.text, `rd-${block.id}`, isReaderDark)}
                        </div>
                      );
                    }

                    const imgSrc =
                      (block.mediaId && resolvedMedia[block.mediaId]) || block.url || '';

                    if (!imgSrc && isLoadingMedia) {
                      return (
                        <div
                          key={block.id}
                          className={`py-10 rounded-xl flex items-center justify-center gap-2 text-xs ${
                            isReaderDark
                              ? 'bg-white/5 text-slate-400'
                              : 'bg-slate-50 text-slate-500'
                          }`}
                        >
                          <Loader2 size={15} className="animate-spin" />
                          <span>첨부 이미지 불러오는 중...</span>
                        </div>
                      );
                    }

                    if (!imgSrc) return null;

                    return (
                      <figure key={block.id} className="space-y-1.5">
                        <img
                          src={imgSrc}
                          alt={block.caption || '첨부 이미지'}
                          referrerPolicy="no-referrer"
                          className="w-full rounded-xl block"
                        />
                        {block.caption?.trim() && (
                          <figcaption
                            className={`font-novel text-xs text-center ${
                              isReaderDark ? 'text-[#8c96a4]' : 'text-slate-500'
                            }`}
                          >
                            {block.caption.trim()}
                          </figcaption>
                        )}
                      </figure>
                    );
                  })}
                </div>
              ) : (
                <div
                  className={`space-y-4 font-novel ${
                    isReaderDark ? 'text-[#dde2e8]' : 'text-slate-800'
                  } ${getReaderBlockFontSizeClass(readerFontStep, 'base')}`}
                >
                  {selectedLog.content.map((para, i) => (
                    <p key={i} className="whitespace-pre-wrap">
                      {renderRichTextNodes(para, `lg-${i}`, isReaderDark)}
                    </p>
                  ))}
                </div>
              )}

              {isAdmin && deletableIds?.has(selectedLog.id) && (onEditLog || onDeleteLog) && (
                <div
                  className={`pt-5 border-t flex items-center justify-end gap-1.5 ${
                    isReaderDark ? 'border-white/10' : 'border-slate-100'
                  }`}
                >
                  {onEditLog && (
                    <button
                      type="button"
                      disabled={isLoadingMedia}
                      onClick={async () => {
                        let media = mediaCache[selectedLog.id] || {};
                        const hasMediaRefs = selectedLog.blocks?.some(
                          (b) => b.type === 'image' && b.mediaId
                        );
                        if (hasMediaRefs && !mediaCache[selectedLog.id]) {
                          try {
                            media = await loadArchiveLogMedia(selectedLog.id);
                            setMediaCache((prev) => ({ ...prev, [selectedLog.id]: media }));
                          } catch {
                            media = {};
                          }
                        }
                        onEditLog(selectedLog, media);
                      }}
                      className={`px-2.5 py-1 rounded-lg border font-sans font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50 ${
                        isReaderDark
                          ? 'border-sky-500/30 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300'
                          : 'border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700'
                      }`}
                    >
                      <PenLine size={12} />
                      <span>수정</span>
                    </button>
                  )}
                  {onDeleteLog && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = selectedLog.id;
                        closeLogReader();
                        onDeleteLog(targetId);
                      }}
                      className={`px-2.5 py-1 rounded-lg border font-sans font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        isReaderDark
                          ? 'border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300'
                          : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                      }`}
                    >
                      <Trash2 size={12} />
                      <span>삭제</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
