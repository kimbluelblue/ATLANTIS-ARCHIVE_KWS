import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  FileText,
  ArrowRight,
  ArrowLeft,
  Bold,
  Italic,
  ImagePlus,
  Music,
  Eye,
  PenLine,
  Trash2,
  ChevronUp,
  ChevronDown,
  Loader2,
  Check,
  RotateCcw,
  Link2,
  Type,
} from 'lucide-react';
import { LogBlock, LogBlockFontSize, LogCategory, LogEntry } from '../types/archive';
import {
  getNextLogCode,
  parseLogDateSortKey,
  extractYouTubeId,
  prepareLogMediaDataUrl,
  getBlockFontSizeClass,
  extractPlainTextFromBlocks,
  renderRichTextNodes,
} from '../utils/logHelpers';
import {
  LogDraftData,
  saveLogDraft,
  loadLogDraft,
  clearLogDraft,
  setLogDraftOpenFlag,
} from '../utils/logDraftStorage';

interface LogEditorModalProps {
  isOpen: boolean;
  existingLogs: LogEntry[];
  editingLog?: LogEntry | null;
  initialMediaMap?: Record<string, string>;
  onClose: () => void;
  onSubmitLog: (log: LogEntry, mediaMap: Record<string, { dataUrl: string; mimeType: string }>) => Promise<void>;
  onUpdateLog?: (log: LogEntry, newMediaMap: Record<string, { dataUrl: string; mimeType: string }>) => Promise<void>;
}

const CATEGORIES: LogCategory[] = ['자서전', '인물 비망록', '3325'];

const FONT_SIZE_OPTIONS: Array<{ value: LogBlockFontSize; label: string; tag?: string }> = [
  { value: 'sm', label: '작게', tag: '작게' },
  { value: 'base', label: '보통' },
  { value: 'lg', label: '크게', tag: '크게' },
  { value: 'xl', label: '아주 크게', tag: '아주크게' },
];

function createTextBlock(text = '', fontSize: LogBlockFontSize = 'base'): LogBlock {
  return {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: 'text',
    text,
    fontSize,
  };
}

export const LogEditorModal: React.FC<LogEditorModalProps> = ({
  isOpen,
  existingLogs,
  editingLog = null,
  initialMediaMap,
  onClose,
  onSubmitLog,
  onUpdateLog,
}) => {
  const isEditMode = Boolean(editingLog);

  const [step, setStep] = useState<1 | 2>(1);
  const [category, setCategory] = useState<LogCategory>('자서전');
  const [code, setCode] = useState<string>('');
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [date, setDate] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [blocks, setBlocks] = useState<LogBlock[]>(() => [createTextBlock()]);

  const [isPreview, setIsPreview] = useState(false);
  const [showBgmInput, setShowBgmInput] = useState(false);
  const [showImageUrlInput, setShowImageUrlInput] = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [activeBlockId, setActiveBlockId] = useState<string>('');
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [draftSavedLabel, setDraftSavedLabel] = useState<string>('');
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [confirmClearDraft, setConfirmClearDraft] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const replacingBlockIdRef = useRef<string | null>(null);
  const existingCloudMediaIdsRef = useRef<Set<string>>(new Set());
  const existingLogsRef = useRef<LogEntry[]>(existingLogs);
  existingLogsRef.current = existingLogs;

  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const selectionRef = useRef<{ blockId: string; start: number; end: number }>({
    blockId: '',
    start: 0,
    end: 0,
  });

  // Load editing log OR saved new-post draft when modal opens
  useEffect(() => {
    if (!isOpen) {
      setDraftLoaded(false);
      return;
    }

    let cancelled = false;

    if (editingLog) {
      const safeCat: LogCategory = CATEGORIES.includes(editingLog.category)
        ? editingLog.category
        : '자서전';
      const cloudMedia = initialMediaMap || {};
      existingCloudMediaIdsRef.current = new Set(
        Object.entries(cloudMedia)
          .filter(([, url]) => Boolean(url))
          .map(([id]) => id)
      );

      let hydratedBlocks: LogBlock[];
      if (Array.isArray(editingLog.blocks) && editingLog.blocks.length > 0) {
        hydratedBlocks = editingLog.blocks.map((b) => {
          if (b.type === 'image') {
            const hydratedUrl = (b.mediaId && cloudMedia[b.mediaId]) || b.url || '';
            return {
              id: b.id,
              type: 'image',
              mediaId: b.mediaId,
              url: hydratedUrl,
              caption: b.caption || '',
            };
          }
          return {
            id: b.id,
            type: 'text',
            text: b.text || '',
            fontSize: b.fontSize || 'base',
          };
        });
      } else {
        hydratedBlocks =
          editingLog.content && editingLog.content.length > 0
            ? editingLog.content.map((p) => createTextBlock(p))
            : [createTextBlock()];
      }

      if (!hydratedBlocks.some((b) => b.type === 'text')) {
        hydratedBlocks.push(createTextBlock());
      }

      setStep(2);
      setCategory(safeCat);
      setCodeManuallyEdited(true);
      setCode(editingLog.code || '');
      setTitle(editingLog.title || '');
      setSubtitle(editingLog.subtitle || '');
      setDate(editingLog.date || '');
      setYoutubeUrl(editingLog.youtubeUrl || '');
      setBlocks(hydratedBlocks);
      const firstText = hydratedBlocks.find((b) => b.type === 'text');
      if (firstText) setActiveBlockId(firstText.id);
      setShowBgmInput(Boolean(editingLog.youtubeUrl));
      setDraftSavedLabel('');
      setIsPreview(false);
      setError('');
      setConfirmClearDraft(false);
      setDraftLoaded(true);
      return;
    }

    existingCloudMediaIdsRef.current = new Set();
    setLogDraftOpenFlag(true);

    (async () => {
      const saved = await loadLogDraft();
      if (cancelled) return;

      const currentLogs = existingLogsRef.current;

      if (saved) {
        const safeCat: LogCategory = CATEGORIES.includes(saved.category) ? saved.category : '자서전';
        setStep(saved.step === 2 ? 2 : 1);
        setCategory(safeCat);
        setCodeManuallyEdited(Boolean(saved.codeManuallyEdited));
        setCode(
          saved.codeManuallyEdited && saved.code
            ? saved.code
            : getNextLogCode(safeCat, currentLogs)
        );
        setTitle(saved.title || '');
        setSubtitle(saved.subtitle || '');
        setDate(saved.date || '');
        setYoutubeUrl(saved.youtubeUrl || '');
        const restoredBlocks =
          Array.isArray(saved.blocks) && saved.blocks.length > 0
            ? saved.blocks
            : [createTextBlock()];
        setBlocks(restoredBlocks);
        const firstText = restoredBlocks.find((b) => b.type === 'text');
        if (firstText) setActiveBlockId(firstText.id);
        if (saved.youtubeUrl) setShowBgmInput(true);
        setDraftSavedLabel('임시저장 복원됨');
      } else {
        const defaultCat: LogCategory = '자서전';
        const initialBlock = createTextBlock();
        setStep(1);
        setCategory(defaultCat);
        setCodeManuallyEdited(false);
        setCode(getNextLogCode(defaultCat, currentLogs));
        setTitle('');
        setSubtitle('');
        setDate('');
        setYoutubeUrl('');
        setBlocks([initialBlock]);
        setActiveBlockId(initialBlock.id);
        setShowBgmInput(false);
        setDraftSavedLabel('');
      }
      setIsPreview(false);
      setError('');
      setConfirmClearDraft(false);
      setDraftLoaded(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, editingLog, initialMediaMap]);

  // Keep auto-code synchronized whenever category or existingLogs changes (new post only, unless manually edited)
  useEffect(() => {
    if (!isOpen || !draftLoaded || codeManuallyEdited || isEditMode) return;
    setCode(getNextLogCode(category, existingLogs));
  }, [category, existingLogs, isOpen, draftLoaded, codeManuallyEdited, isEditMode]);

  // Auto-save draft to IndexedDB + localStorage on every change (new post mode only)
  const hasMeaningfulContent =
    Boolean(title.trim()) ||
    Boolean(subtitle.trim()) ||
    Boolean(date.trim()) ||
    Boolean(youtubeUrl.trim()) ||
    blocks.some((b) => (b.type === 'text' && b.text?.trim()) || b.type === 'image');

  useEffect(() => {
    if (!isOpen || !draftLoaded || isEditMode) return;

    const timer = window.setTimeout(() => {
      const payload: LogDraftData = {
        step,
        category,
        code,
        codeManuallyEdited,
        title,
        subtitle,
        date,
        youtubeUrl,
        blocks,
        updatedAt: Date.now(),
      };
      saveLogDraft(payload).then(() => {
        if (hasMeaningfulContent) {
          setDraftSavedLabel('자동저장됨');
        }
      });
    }, 220);

    return () => window.clearTimeout(timer);
  }, [
    isOpen,
    draftLoaded,
    step,
    category,
    code,
    codeManuallyEdited,
    title,
    subtitle,
    date,
    youtubeUrl,
    blocks,
    hasMeaningfulContent,
  ]);

  // Prevent accidental reload/tab close while writing
  useEffect(() => {
    if (!isOpen || !hasMeaningfulContent) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isOpen, hasMeaningfulContent]);

  // Auto-resize textareas when switching to Step 2 or editing
  const autoResizeTextarea = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 96)}px`;
  }, []);

  useEffect(() => {
    if (step === 2 && !isPreview) {
      requestAnimationFrame(() => {
        Object.values(textareaRefs.current).forEach((el) => autoResizeTextarea(el));
      });
    }
  }, [step, isPreview, blocks.length, autoResizeTextarea]);

  if (!isOpen) return null;

  const activeTextBlock =
    blocks.find((b) => b.id === activeBlockId && b.type === 'text') ||
    blocks.find((b) => b.type === 'text') ||
    null;

  const youtubeVideoId = extractYouTubeId(youtubeUrl);

  const handleSelectCategory = (nextCat: LogCategory) => {
    setCategory(nextCat);
    setCodeManuallyEdited(false);
    setCode(getNextLogCode(nextCat, existingLogs));
  };

  const handleProceedToBody = () => {
    setError('');
    if (!title.trim()) {
      setError('로그 제목을 입력해 주세요.');
      return;
    }
    setStep(2);
    if (!activeBlockId) {
      const firstText = blocks.find((b) => b.type === 'text');
      if (firstText) setActiveBlockId(firstText.id);
    }
  };

  const handleCloseModal = () => {
    if (!isEditMode) {
      setLogDraftOpenFlag(false);
    }
    onClose();
  };

  const handleResetDraft = async () => {
    await clearLogDraft();
    setLogDraftOpenFlag(true);
    const initialBlock = createTextBlock();
    setStep(1);
    setCategory('자서전');
    setCodeManuallyEdited(false);
    setCode(getNextLogCode('자서전', existingLogs));
    setTitle('');
    setSubtitle('');
    setDate('');
    setYoutubeUrl('');
    setBlocks([initialBlock]);
    setActiveBlockId(initialBlock.id);
    setShowBgmInput(false);
    setIsPreview(false);
    setError('');
    setDraftSavedLabel('');
    setConfirmClearDraft(false);
  };

  const updateTextBlock = (blockId: string, updater: (prev: LogBlock) => LogBlock) => {
    setBlocks((prev) => prev.map((b) => (b.id === blockId ? updater(b) : b)));
  };

  const recordSelection = (blockId: string, el: HTMLTextAreaElement) => {
    setActiveBlockId(blockId);
    selectionRef.current = {
      blockId,
      start: el.selectionStart ?? 0,
      end: el.selectionEnd ?? 0,
    };
  };

  const applyInlineWrap = (prefix: string, suffix: string, placeholder: string) => {
    const target = activeTextBlock;
    if (!target) return;

    const textarea = textareaRefs.current[target.id];
    const currentText = target.text || '';
    const hasTracked = selectionRef.current.blockId === target.id;
    const start = textarea
      ? textarea.selectionStart ?? (hasTracked ? selectionRef.current.start : currentText.length)
      : currentText.length;
    const end = textarea
      ? textarea.selectionEnd ?? (hasTracked ? selectionRef.current.end : currentText.length)
      : currentText.length;

    const selected = currentText.slice(start, end);
    const inner = selected || placeholder;
    const nextText =
      currentText.slice(0, start) + prefix + inner + suffix + currentText.slice(end);

    updateTextBlock(target.id, (b) => ({ ...b, text: nextText }));

    requestAnimationFrame(() => {
      const el = textareaRefs.current[target.id];
      if (!el) return;
      el.focus();
      const selStart = start + prefix.length;
      const selEnd = selStart + inner.length;
      el.setSelectionRange(selStart, selEnd);
      selectionRef.current = { blockId: target.id, start: selStart, end: selEnd };
      autoResizeTextarea(el);
    });
  };

  const handleApplyFontSize = (size: LogBlockFontSize) => {
    const target = activeTextBlock;
    if (!target) return;

    const textarea = textareaRefs.current[target.id];
    const currentText = target.text || '';
    const start = textarea?.selectionStart ?? 0;
    const end = textarea?.selectionEnd ?? 0;

    // If text is highlighted, apply inline size tag to ONLY the highlighted text
    if (textarea && end > start) {
      const selected = currentText.slice(start, end);
      const unwrapped = selected.replace(/^\[(작게|크게|아주크게)\]([\s\S]*)\[\/\1\]$/, '$2');
      const opt = FONT_SIZE_OPTIONS.find((o) => o.value === size);
      const replacement = opt?.tag ? `[${opt.tag}]${unwrapped}[/${opt.tag}]` : unwrapped;
      const nextText = currentText.slice(0, start) + replacement + currentText.slice(end);
      updateTextBlock(target.id, (b) => ({ ...b, text: nextText }));
      requestAnimationFrame(() => {
        const el = textareaRefs.current[target.id];
        if (!el) return;
        el.focus();
        el.setSelectionRange(start, start + replacement.length);
        autoResizeTextarea(el);
      });
      return;
    }

    // Otherwise change the active text block's base font size
    updateTextBlock(target.id, (b) => ({ ...b, fontSize: size }));
  };

  const insertMediaBlocksAtCursor = (
    mediaItems: Array<{ url: string; mediaId?: string; caption?: string }>
  ) => {
    if (mediaItems.length === 0) return;

    setBlocks((prev) => {
      const targetIdx = prev.findIndex((b) => b.id === activeBlockId && b.type === 'text');
      const fallbackIdx =
        targetIdx !== -1
          ? targetIdx
          : [...prev].reverse().findIndex((b) => b.type === 'text') !== -1
            ? prev.length - 1 - [...prev].reverse().findIndex((b) => b.type === 'text')
            : -1;

      const imageBlocks: LogBlock[] = mediaItems.map((item) => ({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'image',
        mediaId: item.mediaId,
        url: item.url,
        caption: item.caption || '',
      }));

      if (fallbackIdx === -1) {
        const trailing = createTextBlock();
        setActiveBlockId(trailing.id);
        return [...prev, ...imageBlocks, trailing];
      }

      const targetBlock = prev[fallbackIdx];
      const text = targetBlock.text || '';
      const isTracked = selectionRef.current.blockId === targetBlock.id;
      const splitPos = isTracked
        ? Math.min(selectionRef.current.end, text.length)
        : text.length;

      const beforeText = text.slice(0, splitPos).replace(/\n+$/, '');
      const afterText = text.slice(splitPos).replace(/^\n+/, '');

      const nextList: LogBlock[] = [...prev.slice(0, fallbackIdx)];

      if (beforeText.trim().length > 0 || fallbackIdx === 0) {
        nextList.push({ ...targetBlock, text: beforeText });
      }

      nextList.push(...imageBlocks);

      const afterBlock = createTextBlock(afterText, targetBlock.fontSize || 'base');
      nextList.push(afterBlock);
      nextList.push(...prev.slice(fallbackIdx + 1));

      setActiveBlockId(afterBlock.id);
      return nextList;
    });
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    setError('');
    setIsUploadingMedia(true);

    try {
      const prepared: Array<{ url: string; mediaId: string }> = [];
      for (const file of files) {
        const { dataUrl } = await prepareLogMediaDataUrl(file);
        const mediaId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        prepared.push({ url: dataUrl, mediaId });
      }
      insertMediaBlocksAtCursor(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지/GIF를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReplaceBlockFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetBlockId = replacingBlockIdRef.current;
    if (!file || !targetBlockId) return;

    setError('');
    setIsUploadingMedia(true);
    try {
      const { dataUrl } = await prepareLogMediaDataUrl(file);
      const newMediaId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      setBlocks((prev) =>
        prev.map((b) =>
          b.id === targetBlockId
            ? {
                ...b,
                url: dataUrl,
                mediaId: newMediaId,
              }
            : b
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지/GIF를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsUploadingMedia(false);
      replacingBlockIdRef.current = null;
      if (replaceFileInputRef.current) replaceFileInputRef.current.value = '';
    }
  };

  const triggerReplaceBlockMedia = (blockId: string) => {
    replacingBlockIdRef.current = blockId;
    replaceFileInputRef.current?.click();
  };

  const handleInsertImageByUrl = () => {
    const trimmed = imageUrlDraft.trim();
    if (!trimmed) return;
    if (!/^https:\/\/[^\s]+$/i.test(trimmed)) {
      setError('이미지/GIF 주소는 https:// 로 시작하는 링크를 입력해 주세요.');
      return;
    }
    setError('');
    insertMediaBlocksAtCursor([{ url: trimmed }]);
    setImageUrlDraft('');
    setShowImageUrlInput(false);
  };

  const handleMoveBlock = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= blocks.length) return;
    setBlocks((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleDeleteBlock = (blockId: string) => {
    setBlocks((prev) => {
      const filtered = prev.filter((b) => b.id !== blockId);
      if (filtered.length === 0 || !filtered.some((b) => b.type === 'text')) {
        const fresh = createTextBlock();
        setActiveBlockId(fresh.id);
        return [...filtered, fresh];
      }
      return filtered;
    });
  };

  const handleAddTextBlockAfter = (index: number) => {
    const fresh = createTextBlock();
    setBlocks((prev) => [...prev.slice(0, index + 1), fresh, ...prev.slice(index + 1)]);
    setActiveBlockId(fresh.id);
  };

  const handlePublish = async () => {
    setError('');

    if (!title.trim()) {
      setStep(1);
      setError('로그 제목을 입력해 주세요.');
      return;
    }

    if (youtubeUrl.trim() && !extractYouTubeId(youtubeUrl)) {
      setError('올바른 유튜브 링크를 입력하거나 BGM 입력란을 비워 주세요.');
      return;
    }

    const cleanedBlocks = blocks.filter(
      (b) => (b.type === 'text' && b.text && b.text.trim().length > 0) || (b.type === 'image' && b.url)
    );

    if (cleanedBlocks.length === 0) {
      setError('본문 내용 또는 사진/GIF를 하나 이상 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const mediaMap: Record<string, { dataUrl: string; mimeType: string }> = {};
      const finalBlocks: LogBlock[] = cleanedBlocks.map((b) => {
        if (b.type === 'image' && b.url && b.url.startsWith('data:image/')) {
          const mediaId = b.mediaId || `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          const alreadyInCloud = isEditMode && existingCloudMediaIdsRef.current.has(mediaId);
          if (!alreadyInCloud) {
            const mimeMatch = b.url.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
            const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
            mediaMap[mediaId] = { dataUrl: b.url, mimeType };
          }
          return {
            id: b.id,
            type: 'image',
            mediaId,
            caption: (b.caption || '').trim(),
          };
        }
        if (b.type === 'image') {
          return {
            id: b.id,
            type: 'image',
            url: b.url,
            caption: (b.caption || '').trim(),
          };
        }
        return {
          id: b.id,
          type: 'text',
          text: b.text || '',
          fontSize: b.fontSize || 'base',
        };
      });

      const plainParagraphs = extractPlainTextFromBlocks(cleanedBlocks);
      const finalCode = code.trim() || getNextLogCode(category, existingLogs);
      const finalDate = date.trim() || '기록 일시 미상';
      const finalSubtitle = subtitle.trim();
      const previewText = finalSubtitle || plainParagraphs[0].slice(0, 120) || title.trim();

      const builtLog: LogEntry = {
        id: isEditMode && editingLog ? editingLog.id : `log-${Date.now()}`,
        code: finalCode,
        title: title.trim(),
        subtitle: finalSubtitle || undefined,
        date: finalDate,
        dateSortKey: parseLogDateSortKey(finalDate),
        category,
        classification: editingLog?.classification || 'ARCHIVAL',
        preview: previewText,
        content: plainParagraphs,
        blocks: finalBlocks,
        youtubeUrl: youtubeUrl.trim() || undefined,
        author: editingLog?.author || '김우석',
      };

      if (isEditMode && onUpdateLog) {
        await onUpdateLog(builtLog, mediaMap);
        onClose();
      } else {
        await onSubmitLog(builtLog, mediaMap);
        await clearLogDraft();
        onClose();
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      if (/quota|resource-exhausted/i.test(rawMsg)) {
        setError(
          '오늘 Firestore 무료 할당량을 초과하여 저장할 수 없습니다. 데이터베이스 등급 업그레이드 완료 후 다시 시도해 주세요.'
        );
      } else if (/permission|missing or insufficient/i.test(rawMsg)) {
        setError('관리자 인증이 만료되었거나 권한이 없습니다. 다시 로그인한 뒤 시도해 주세요.');
      } else {
        setError(rawMsg || '기록 저장 중 오류가 발생했습니다.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#06182c]/78 backdrop-blur-md p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl h-[94dvh] sm:h-auto sm:max-h-[90vh] rounded-t-3xl sm:rounded-3xl bg-[#f4faff] border border-sky-200 shadow-2xl overflow-hidden flex flex-col">
        {/* Top Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-sky-100 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#0b2d4d] truncate">
                  {isEditMode
                    ? step === 1
                      ? '로그 기본 정보 수정'
                      : '로그 본문 수정'
                    : step === 1
                      ? '로그 기본 정보'
                      : '로그 본문 작성'}
                </h2>
                <span className="text-[10px] font-mono-numbers font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 shrink-0">
                  {step} / 2
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] font-mono-numbers text-slate-500 truncate">
                  {code || getNextLogCode(category, existingLogs)}
                </span>
                {!isEditMode && draftSavedLabel && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700">
                    <Check size={10} />
                    {draftSavedLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!isEditMode && hasMeaningfulContent && !confirmClearDraft && (
              <button
                type="button"
                onClick={() => setConfirmClearDraft(true)}
                className="h-8 px-2.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="임시저장 비우기"
              >
                비우기
              </button>
            )}
            {confirmClearDraft && (
              <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                <span className="text-[10px] text-rose-700 font-semibold">초기화?</span>
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="text-[10px] font-bold text-rose-700 underline cursor-pointer px-1"
                >
                  확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearDraft(false)}
                  className="text-[10px] text-slate-500 cursor-pointer px-1"
                >
                  취소
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handleCloseModal}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-[#0b2d4d] hover:bg-sky-50 cursor-pointer"
              aria-label="임시저장하고 닫기"
              title="작성 중인 내용은 자동저장됩니다"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* STEP 1: Metadata Setup */}
        {step === 1 && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs text-[#0b2d4d]">
            {/* 1. 카테고리 */}
            <div className="space-y-1.5">
              <label className="block font-bold text-[#0b2d4d]">카테고리 *</label>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORIES.map((cat) => {
                  const isActive = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleSelectCategory(cat)}
                      className={`h-11 rounded-xl font-semibold text-xs border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#0b2d4d] text-white border-[#0b2d4d] shadow-sm'
                          : 'bg-white text-slate-700 border-sky-200 hover:border-sky-400 hover:bg-sky-50/50'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. 문서 코드 (자동 정렬 규칙) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-bold text-[#0b2d4d]">문서 코드</label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-sky-700 font-medium">
                    카테고리별 자동 순서 부여
                  </span>
                  {codeManuallyEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        setCodeManuallyEdited(false);
                        setCode(getNextLogCode(category, existingLogs));
                      }}
                      className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-sky-700 hover:underline cursor-pointer"
                    >
                      <RotateCcw size={10} />
                      자동 맞춤
                    </button>
                  )}
                </div>
              </div>
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setCodeManuallyEdited(true);
                }}
                placeholder="AUT-ATL-001"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-sky-200 text-sm font-mono-numbers font-semibold text-[#0b2d4d] focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* 3. 로그 제목 */}
            <div className="space-y-1.5">
              <label className="block font-bold text-[#0b2d4d]">로그 제목 *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="로그 문서의 제목을 입력하세요"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* 4. 로그 부제목 */}
            <div className="space-y-1.5">
              <label className="block font-bold text-[#0b2d4d]">로그 부제목</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="제목 아래 작게 표시될 부제목을 입력하세요 (선택)"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-sky-200 text-xs sm:text-sm text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* 5. 기록 일시 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-bold text-[#0b2d4d]">기록 일시</label>
                <span className="text-[10px] text-slate-500">
                  일시 순서대로 목록이 자동 정렬됩니다
                </span>
              </div>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="예: 3325년 03월 10일"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
          </div>
        )}

        {/* STEP 2: Rich Body Composer */}
        {step === 2 && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Step 2 Sub-Toolbar: Back, Preview Toggle, BGM Toggle */}
            <div className="px-3.5 sm:px-5 py-2.5 bg-sky-50/90 border-b border-sky-200/80 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsPreview(false);
                  setStep(1);
                }}
                className="h-8 px-2.5 rounded-lg bg-white border border-sky-200 text-[#0b2d4d] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-sky-50 cursor-pointer shrink-0"
              >
                <ArrowLeft size={13} />
                <span>기본 정보</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowBgmInput((prev) => !prev)}
                  className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors cursor-pointer ${
                    youtubeVideoId || showBgmInput
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                  }`}
                >
                  <Music size={12} />
                  <span>{youtubeVideoId ? 'BGM 연결됨' : '유튜브 BGM'}</span>
                </button>

                <div className="inline-flex rounded-lg bg-white border border-sky-200 p-0.5">
                  <button
                    type="button"
                    onClick={() => setIsPreview(false)}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      !isPreview ? 'bg-[#0b2d4d] text-white' : 'text-slate-600'
                    }`}
                  >
                    <PenLine size={11} />
                    <span>작성</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPreview(true)}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      isPreview ? 'bg-[#0b2d4d] text-white' : 'text-slate-600'
                    }`}
                  >
                    <Eye size={11} />
                    <span>미리보기</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Optional YouTube BGM Input Panel */}
            {showBgmInput && !isPreview && (
              <div className="px-3.5 sm:px-5 py-2.5 bg-white border-b border-sky-100 space-y-1.5 shrink-0">
                <div className="flex items-center gap-2">
                  <Music size={14} className="text-sky-600 shrink-0" />
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="유튜브 BGM 링크를 붙여넣으세요 (youtube.com / youtu.be)"
                    className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-sky-50/70 border border-sky-200 text-xs text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                  {youtubeUrl && (
                    <button
                      type="button"
                      onClick={() => setYoutubeUrl('')}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                      aria-label="BGM 삭제"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                {youtubeUrl.trim() && (
                  <p
                    className={`text-[11px] font-medium pl-5 ${
                      youtubeVideoId ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {youtubeVideoId
                      ? `유튜브 BGM이 연결되었습니다. (ID: ${youtubeVideoId})`
                      : '유튜브 동영상 주소를 인식하지 못했습니다. 링크를 확인해 주세요.'}
                  </p>
                )}
              </div>
            )}

            {/* Sticky Rich Formatting Toolbar (Edit Mode Only) */}
            {!isPreview && (
              <div className="px-3.5 sm:px-5 py-2 bg-white border-b border-sky-100 flex flex-wrap items-center gap-1.5 shrink-0">
                {/* Font Size Selector */}
                <div className="inline-flex items-center rounded-lg bg-sky-50/80 border border-sky-200/80 p-0.5">
                  <span className="px-1.5 text-sky-700" title="글씨 크기">
                    <Type size={12} />
                  </span>
                  {FONT_SIZE_OPTIONS.map((opt) => {
                    const isCurrentSize = (activeTextBlock?.fontSize || 'base') === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleApplyFontSize(opt.value)}
                        className={`h-7 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          isCurrentSize
                            ? 'bg-sky-700 text-white'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Bold & Italic */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyInlineWrap('**', '**', '강조할 내용')}
                  className="h-8 px-2.5 rounded-lg bg-sky-50/80 hover:bg-sky-100 border border-sky-200/80 text-[#0b2d4d] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="강조 (굵게)"
                >
                  <Bold size={13} />
                  <span className="text-[11px]">강조</span>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyInlineWrap('*', '*', '기울임 내용')}
                  className="h-8 px-2.5 rounded-lg bg-sky-50/80 hover:bg-sky-100 border border-sky-200/80 text-[#0b2d4d] text-xs italic font-semibold inline-flex items-center gap-1 cursor-pointer"
                  title="기울이기"
                >
                  <Italic size={13} />
                  <span className="text-[11px] not-italic">기울임</span>
                </button>

                {/* Photo / GIF Upload (Unlimited, inserts right at cursor) */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.gif"
                  multiple
                  onChange={handleUploadFiles}
                  className="hidden"
                />
                <input
                  ref={replaceFileInputRef}
                  type="file"
                  accept="image/*,.gif"
                  onChange={handleReplaceBlockFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingMedia}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 px-2.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                  title="커서 위치에 사진 또는 GIF 삽입 (여러 장 가능)"
                >
                  {isUploadingMedia ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <ImagePlus size={13} />
                  )}
                  <span>사진/GIF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowImageUrlInput((prev) => !prev)}
                  className={`h-8 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    showImageUrlInput
                      ? 'bg-sky-100 border-sky-400 text-sky-900'
                      : 'bg-white border-sky-200 text-slate-600 hover:bg-sky-50'
                  }`}
                  title="이미지/GIF 링크로 삽입"
                >
                  <Link2 size={12} />
                </button>
              </div>
            )}

            {/* Optional Image/GIF URL Input */}
            {showImageUrlInput && !isPreview && (
              <div className="px-3.5 sm:px-5 py-2 bg-sky-50/70 border-b border-sky-100 flex items-center gap-2 shrink-0">
                <input
                  type="url"
                  value={imageUrlDraft}
                  onChange={(e) => setImageUrlDraft(e.target.value)}
                  placeholder="https://... 사진 또는 GIF 주소 입력"
                  className="flex-1 min-w-0 h-8 px-3 rounded-lg bg-white border border-sky-200 text-xs text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={handleInsertImageByUrl}
                  className="h-8 px-3 rounded-lg bg-sky-700 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                >
                  삽입
                </button>
              </div>
            )}

            {/* Main Scrollable Writing Canvas OR Live Preview */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {!isPreview ? (
                <>
                  {/* Compact Title Summary Strip */}
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/80 border border-sky-200/70">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono-numbers text-slate-500">
                      <span className="font-bold text-sky-700">{code}</span>
                      <span>·</span>
                      <span className="text-cyan-700 font-semibold">{category}</span>
                      {date.trim() && (
                        <>
                          <span>·</span>
                          <span>{date.trim()}</span>
                        </>
                      )}
                    </div>
                    <p className="font-novel text-sm font-bold text-[#0b2d4d] mt-0.5 break-keep">{title}</p>
                    {subtitle.trim() && (
                      <p className="font-novel text-xs text-slate-500 mt-0.5 break-keep">{subtitle.trim()}</p>
                    )}
                  </div>

                  {/* Block List (Text & Inline Images/GIFs) */}
                  <div className="space-y-3">
                    {blocks.map((block, index) =>
                      block.type === 'text' ? (
                        <div
                          key={block.id}
                          className={`rounded-2xl bg-white border transition-colors ${
                            activeBlockId === block.id
                              ? 'border-sky-400 shadow-xs'
                              : 'border-sky-200/80'
                          }`}
                        >
                          <textarea
                            ref={(el) => {
                              textareaRefs.current[block.id] = el;
                            }}
                            value={block.text || ''}
                            onFocus={(e) => recordSelection(block.id, e.currentTarget)}
                            onSelect={(e) => recordSelection(block.id, e.currentTarget)}
                            onKeyUp={(e) => recordSelection(block.id, e.currentTarget)}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              updateTextBlock(block.id, (b) => ({ ...b, text: nextVal }));
                              recordSelection(block.id, e.currentTarget);
                              autoResizeTextarea(e.currentTarget);
                            }}
                            rows={4}
                            placeholder={
                              index === 0
                                ? '본문을 입력하세요. 드래그 후 위 도구로 글씨 크기·강조·기울임을 적용하거나, 커서 위치에 사진/GIF를 자유롭게 끼워 넣을 수 있습니다.'
                                : '이어서 본문을 작성하세요...'
                            }
                            className={`font-novel w-full p-4 bg-transparent text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none resize-none ${getBlockFontSizeClass(
                              block.fontSize
                            )}`}
                          />
                        </div>
                      ) : (
                        <div
                          key={block.id}
                          className={`rounded-2xl bg-white border overflow-hidden shadow-xs ${
                            !block.url ? 'border-amber-300' : 'border-sky-200'
                          }`}
                        >
                          <div className="px-3 py-1.5 bg-sky-50/70 border-b border-sky-100 flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-semibold ${
                                !block.url ? 'text-amber-700' : 'text-sky-800'
                              }`}
                            >
                              {!block.url
                                ? '누락된 사진/GIF'
                                : block.url.startsWith('data:image/gif') ||
                                    block.url.toLowerCase().endsWith('.gif')
                                  ? '첨부 GIF'
                                  : '첨부 사진'}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => triggerReplaceBlockMedia(block.id)}
                                disabled={isUploadingMedia}
                                className="px-2 h-6 rounded-md bg-white border border-sky-200 text-[10px] font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer disabled:opacity-50"
                              >
                                {!block.url ? '다시 첨부' : '교체'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(index, -1)}
                                disabled={index === 0}
                                className="w-6 h-6 rounded-md flex items-center justify-center text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                                aria-label="위로 이동"
                              >
                                <ChevronUp size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(index, 1)}
                                disabled={index === blocks.length - 1}
                                className="w-6 h-6 rounded-md flex items-center justify-center text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                                aria-label="아래로 이동"
                              >
                                <ChevronDown size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddTextBlockAfter(index)}
                                className="px-2 h-6 rounded-md bg-white border border-sky-200 text-[10px] font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
                              >
                                + 글 추가
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBlock(block.id)}
                                className="w-6 h-6 rounded-md flex items-center justify-center text-rose-500 hover:bg-rose-50 cursor-pointer"
                                aria-label="이미지 삭제"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                          <div className="p-2.5 bg-[#f8fcff]">
                            {block.url ? (
                              <img
                                src={block.url}
                                alt={block.caption || '첨부 이미지'}
                                referrerPolicy="no-referrer"
                                className="w-full max-h-[420px] object-contain rounded-xl bg-slate-900/5 mx-auto block"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => triggerReplaceBlockMedia(block.id)}
                                disabled={isUploadingMedia}
                                className="w-full py-8 px-4 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 hover:bg-amber-50 text-amber-800 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer"
                              >
                                <ImagePlus size={22} />
                                <span className="text-xs font-bold">
                                  누락된 사진/GIF 다시 첨부하기
                                </span>
                                <span className="text-[11px] text-amber-700/80">
                                  이 위치에 바로 다시 채워집니다
                                </span>
                              </button>
                            )}
                            <input
                              type="text"
                              value={block.caption || ''}
                              onChange={(e) =>
                                updateTextBlock(block.id, (b) => ({
                                  ...b,
                                  caption: e.target.value,
                                }))
                              }
                              placeholder="사진 설명 (선택)"
                              className="mt-2 w-full h-8 px-2.5 rounded-lg bg-white border border-sky-100 text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 text-center"
                            />
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </>
              ) : (
                /* Live Preview Mode */
                <div className="rounded-2xl bg-white border border-sky-200 p-4 sm:p-6 space-y-5 shadow-xs">
                  <div className="pb-3 border-b border-sky-100">
                    <h3 className="font-novel text-lg sm:text-xl font-bold text-[#0b2d4d] break-keep">
                      {title || '제목 없음'}
                    </h3>
                    {subtitle.trim() && (
                      <p className="font-novel text-xs sm:text-sm text-slate-500 mt-1 break-keep">
                        {subtitle.trim()}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="text-[11px] font-medium text-slate-400">문서코드</span>
                        <span className="font-mono-numbers font-bold text-sky-700">{code}</span>
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-cyan-700 font-semibold">{category}</span>
                      {date.trim() && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono-numbers">{date.trim()}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {youtubeVideoId && (
                    <div className="aspect-video w-full rounded-xl overflow-hidden border border-sky-200 bg-black">
                      <iframe
                        src={`https://www.youtube.com/embed/${youtubeVideoId}?rel=0`}
                        title="YouTube"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    </div>
                  )}

                  <div className="space-y-5">
                    {blocks.map((block) =>
                      block.type === 'text' ? (
                        block.text?.trim() ? (
                          <div
                            key={block.id}
                            className={`font-novel whitespace-pre-wrap text-slate-800 ${getBlockFontSizeClass(
                              block.fontSize
                            )}`}
                          >
                            {renderRichTextNodes(block.text, `pv-${block.id}`)}
                          </div>
                        ) : null
                      ) : block.url ? (
                        <figure key={block.id} className="space-y-1.5">
                          <img
                            src={block.url}
                            alt={block.caption || '첨부 이미지'}
                            referrerPolicy="no-referrer"
                            className="w-full rounded-xl border border-sky-100 shadow-xs block"
                          />
                          {block.caption?.trim() && (
                            <figcaption className="font-novel text-xs text-slate-500 text-center">
                              {block.caption.trim()}
                            </figcaption>
                          )}
                        </figure>
                      ) : null
                    )}
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="px-4 sm:px-5 py-3.5 bg-white border-t border-sky-100 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCloseModal}
            className="h-11 px-4 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-[#0b2d4d] text-xs font-semibold cursor-pointer shrink-0"
          >
            {isEditMode ? '취소' : '임시저장 후 닫기'}
          </button>

          {step === 1 ? (
            <button
              type="button"
              onClick={handleProceedToBody}
              className="flex-1 h-11 rounded-xl bg-[#0b2d4d] hover:bg-sky-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>{isEditMode ? '다음: 본문 수정하기' : '다음: 본문 작성하기'}</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting || isUploadingMedia}
              onClick={handlePublish}
              className="flex-1 h-11 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{isEditMode ? '수정 내용 저장 중...' : '기록실에 등록 중...'}</span>
                </>
              ) : (
                <span>{isEditMode ? '수정 내용 저장하기' : '기록실에 등록하기'}</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
