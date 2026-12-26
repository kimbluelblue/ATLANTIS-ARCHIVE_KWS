import React from 'react';
import { LogBlock, LogBlockFontSize, LogCategory, LogEntry } from '../types/archive';

export const LOG_CODE_PREFIX: Record<LogCategory, string> = {
  자서전: 'AUT-ATL-',
  '인물 비망록': 'MEM-ATL-',
  '3325': '325-ATL-',
};

/**
 * Compute the next sequential document code for a given category.
 * 자서전: AUT-ATL-001 -> 002 ...
 * 인물 비망록: MEM-ATL-001 -> 002 ...
 * 3325: 325-ATL-001 -> 002 ...
 */
export function getNextLogCode(category: LogCategory, existingLogs: LogEntry[]): string {
  const prefix = LOG_CODE_PREFIX[category];
  let maxNum = 0;

  for (const log of existingLogs) {
    if (log.category !== category) continue;
    const trimmed = (log.code || '').trim().toUpperCase();
    if (trimmed.startsWith(prefix)) {
      const suffix = trimmed.slice(prefix.length);
      const parsed = parseInt(suffix, 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }

  const sameCatCount = existingLogs.filter((l) => l.category === category).length;
  const nextNum = Math.max(maxNum, sameCatCount) + 1;
  return `${prefix}${String(nextNum).padStart(3, '0')}`;
}

/**
 * Parse Korean or numeric date strings like:
 * - "3325년 03월 10일"
 * - "3325년 3월 1일 14:30"
 * - "3325.03.10"
 * - "3325-3-10"
 * - "3325년"
 * Returns a sortable numeric key (YYYYMMDDHHMM).
 */
export function parseLogDateSortKey(dateStr: string): number {
  const clean = (dateStr || '').trim();
  if (!clean) return 999999999999;

  const nums = clean.match(/\d+/g)?.map((n) => parseInt(n, 10)) || [];
  if (nums.length === 0) return 999999999999;

  const year = nums[0] ?? 0;
  const month = nums[1] ?? 0;
  const day = nums[2] ?? 0;
  const hour = nums[3] ?? 0;
  const minute = nums[4] ?? 0;

  return year * 100000000 + month * 1000000 + day * 10000 + hour * 100 + minute;
}

/**
 * Safely extract an 11-character YouTube video ID from common YouTube URLs.
 */
export function extractYouTubeId(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    let candidate: string | null = null;
    if (host === 'youtu.be') {
      candidate = url.pathname.split('/').filter(Boolean)[0] || null;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (url.pathname === '/watch') {
        candidate = url.searchParams.get('v');
      } else {
        const parts = url.pathname.split('/').filter(Boolean);
        if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
          candidate = parts[1];
        }
      }
    }

    if (candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
      return candidate;
    }
  } catch {
    const match = trimmed.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  return null;
}

/**
 * Convert an uploaded image or animated GIF into a Data URL.
 * - Animated GIFs are preserved raw (never drawn onto canvas) so animation stays intact.
 * - Static photos (JPG/PNG/WebP) are smoothly resized/compressed to keep loading snappy.
 */
export async function prepareLogMediaDataUrl(file: File): Promise<{ dataUrl: string; mimeType: string }> {
  const mime = (file.type || '').toLowerCase();

  if (mime === 'image/gif' || file.name.toLowerCase().endsWith('.gif')) {
    if (file.size > 15 * 1024 * 1024) {
      throw new Error('GIF 파일은 15MB 이하만 첨부할 수 있습니다.');
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('GIF 파일을 읽지 못했습니다.'));
      reader.readAsDataURL(file);
    });
    return { dataUrl, mimeType: 'image/gif' };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('지원하지 않는 이미지 형식입니다.'));
      img.onload = () => {
        const maxWidth = 1080;
        const maxHeight = 1440;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('이미지를 처리할 수 없습니다.'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 240000 && quality > 0.48) {
          quality -= 0.08;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve({ dataUrl, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function getBlockFontSizeClass(size?: LogBlockFontSize): string {
  switch (size) {
    case 'sm':
      return 'text-[12px] sm:text-[12.5px] leading-[1.85]';
    case 'lg':
      return 'text-[15.5px] sm:text-[16.5px] leading-[1.85]';
    case 'xl':
      return 'text-[17.5px] sm:text-[19px] leading-[1.7] font-bold';
    default:
      return 'text-[13.5px] sm:text-[14.5px] leading-[1.9]';
  }
}

export const READER_FONT_STEP_LABELS = ['1단계', '2단계', '3단계', '4단계', '5단계'] as const;

export function getReaderBlockFontSizeClass(
  stepIndex: number,
  size?: LogBlockFontSize
): string {
  const clamped = Math.max(0, Math.min(4, stepIndex));
  const table: Record<number, Record<LogBlockFontSize, string>> = {
    0: {
      sm: 'text-[11px] leading-[1.85]',
      base: 'text-[12px] leading-[1.9]',
      lg: 'text-[14px] leading-[1.85]',
      xl: 'text-[16px] leading-[1.7] font-bold',
    },
    1: {
      sm: 'text-[11.5px] leading-[1.85]',
      base: 'text-[13px] leading-[1.9]',
      lg: 'text-[15px] leading-[1.85]',
      xl: 'text-[17px] leading-[1.7] font-bold',
    },
    2: {
      sm: 'text-[12.5px] leading-[1.85]',
      base: 'text-[14.5px] leading-[1.95]',
      lg: 'text-[16.5px] leading-[1.85]',
      xl: 'text-[19px] leading-[1.7] font-bold',
    },
    3: {
      sm: 'text-[14px] leading-[1.85]',
      base: 'text-[16px] leading-[1.95]',
      lg: 'text-[18.5px] leading-[1.85]',
      xl: 'text-[21px] leading-[1.7] font-bold',
    },
    4: {
      sm: 'text-[15.5px] leading-[1.85]',
      base: 'text-[18px] leading-[1.95]',
      lg: 'text-[20.5px] leading-[1.85]',
      xl: 'text-[23px] leading-[1.7] font-bold',
    },
  };
  return table[clamped][size || 'base'];
}

/**
 * Strip inline formatting tags for clean plain-text search/preview excerpts.
 */
export function stripRichFormatting(text: string): string {
  return (text || '')
    .replace(/\[(작게|크게|아주크게)\]([\s\S]*?)\[\/\1\]/g, '$2')
    .replace(/\*\*\*([\s\S]*?)\*\*\*/g, '$1')
    .replace(/\*\*([\s\S]*?)\*\*/g, '$1')
    .replace(/\*([\s\S]*?)\*/g, '$1')
    .trim();
}

export function extractPlainTextFromBlocks(blocks: LogBlock[]): string[] {
  const paragraphs = blocks
    .filter((b) => b.type === 'text' && b.text && b.text.trim())
    .map((b) => stripRichFormatting(b.text || ''))
    .filter(Boolean);
  return paragraphs.length > 0 ? paragraphs : ['[미디어 기록]'];
}

/**
 * Safely parse and render rich inline formatting into React nodes (no dangerouslySetInnerHTML).
 * Supports nested combinations of:
 * - [작게]...[/작게], [크게]...[/크게], [아주크게]...[/아주크게]
 * - ***강조+기울임***
 * - **강조(굵게)** (including inside *기울임*)
 * - *기울임* (including inside **강조**)
 */
export function renderRichTextNodes(
  input: string,
  keyPrefix = 'rt',
  isDark = false
): React.ReactNode[] {
  if (!input) return [];

  const boldClass = isDark ? 'font-bold text-[#f8fafc]' : 'font-bold text-[#071d36]';
  const italicClass = isDark ? 'italic text-[#b6c0cc]' : 'italic text-slate-700';

  const nodes: React.ReactNode[] = [];
  let textBuffer = '';
  let i = 0;
  let idx = 0;

  const flushText = () => {
    if (textBuffer) {
      nodes.push(textBuffer);
      textBuffer = '';
    }
  };

  while (i < input.length) {
    // 1. Inline size tags: [작게]...[/작게], [크게]...[/크게], [아주크게]...[/아주크게]
    if (input[i] === '[') {
      const sizeMatch = input.slice(i).match(/^\[(작게|크게|아주크게)\]([\s\S]*?)\[\/\1\]/);
      if (sizeMatch) {
        flushText();
        const tag = sizeMatch[1];
        const inner = sizeMatch[2];
        const tokenKey = `${keyPrefix}-${idx++}`;
        const sizeClass =
          tag === '작게'
            ? 'text-[0.84em] opacity-90'
            : tag === '크게'
              ? 'text-[1.18em] leading-snug'
              : 'text-[1.38em] leading-snug font-semibold';
        nodes.push(
          <span key={tokenKey} className={sizeClass}>
            {renderRichTextNodes(inner, `${tokenKey}-s`, isDark)}
          </span>
        );
        i += sizeMatch[0].length;
        continue;
      }
    }

    // 2. Triple asterisk: ***bold + italic***
    if (input.startsWith('***', i)) {
      const end = input.indexOf('***', i + 3);
      if (end !== -1 && end > i + 3) {
        flushText();
        const tokenKey = `${keyPrefix}-${idx++}`;
        nodes.push(
          <strong key={tokenKey} className={boldClass}>
            <em className="italic">
              {renderRichTextNodes(input.slice(i + 3, end), `${tokenKey}-bi`, isDark)}
            </em>
          </strong>
        );
        i = end + 3;
        continue;
      }
    }

    // 3. Italic: *...* (skips over balanced **...** bold spans inside, also handles ***bold** italic*)
    const isSingleItalicStart =
      input[i] === '*' &&
      ((!input.startsWith('**', i) && i + 1 < input.length && !/\s/.test(input[i + 1])) ||
        (input.startsWith('***', i) && input.indexOf('***', i + 3) === -1));

    if (isSingleItalicStart) {
      let j = i + 1;
      let closeIdx = -1;
      while (j < input.length) {
        if (input.startsWith('**', j)) {
          const boldEnd = input.indexOf('**', j + 2);
          if (boldEnd !== -1) {
            j = boldEnd + 2;
            continue;
          }
        }
        if (input[j] === '*') {
          closeIdx = j;
          break;
        }
        j++;
      }

      if (closeIdx !== -1 && closeIdx > i + 1) {
        flushText();
        const tokenKey = `${keyPrefix}-${idx++}`;
        nodes.push(
          <em key={tokenKey} className={italicClass}>
            {renderRichTextNodes(input.slice(i + 1, closeIdx), `${tokenKey}-i`, isDark)}
          </em>
        );
        i = closeIdx + 1;
        continue;
      }
    }

    // 4. Bold: **...**
    if (input.startsWith('**', i)) {
      const end = input.indexOf('**', i + 2);
      if (end !== -1 && end > i + 2) {
        flushText();
        const tokenKey = `${keyPrefix}-${idx++}`;
        nodes.push(
          <strong key={tokenKey} className={boldClass}>
            {renderRichTextNodes(input.slice(i + 2, end), `${tokenKey}-b`, isDark)}
          </strong>
        );
        i = end + 2;
        continue;
      }
    }

    textBuffer += input[i];
    i++;
  }

  flushText();
  return nodes;
}
