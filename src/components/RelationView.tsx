import React, { useState, useRef, useMemo, useEffect } from 'react';
import { RelationNode, RelationEdge, LogEntry } from '../types/archive';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowRight,
  Plus,
  Trash2,
  Sparkles,
  Pencil,
  Lock,
  Unlock,
  FileText,
  Check,
  Loader2,
  X,
} from 'lucide-react';

interface RelationViewProps {
  nodes: RelationNode[];
  edges: RelationEdge[];
  logs?: LogEntry[];
  isAdmin?: boolean;
  deletableIds?: Set<string>;
  onAddRelation?: () => void;
  onEditRelation?: (node: RelationNode) => void;
  onDeleteRelation?: (nodeId: string) => void;
  onOpenLog?: (logId: string) => void;
  onUpdateRelatedLogs?: (node: RelationNode, relatedLogIds: string[]) => Promise<void>;
}

interface BackgroundStar {
  x: number;
  y: number;
  r: number;
  opacity: number;
  fill: string;
  twinkle?: boolean;
}

function buildFourPointStarPath(outerR: number, innerR: number): string {
  return [
    `M 0 ${-outerR}`,
    `L ${innerR} ${-innerR}`,
    `L ${outerR} 0`,
    `L ${innerR} ${innerR}`,
    `L 0 ${outerR}`,
    `L ${-innerR} ${innerR}`,
    `L ${-outerR} 0`,
    `L ${-innerR} ${-innerR}`,
    'Z',
  ].join(' ');
}

function generateChartStarfield(width: number, height: number, count: number): BackgroundStar[] {
  const tints = ['#ffffff', '#dbeafe', '#bae6fd', '#fef3c7', '#e0f2fe'];
  const stars: BackgroundStar[] = [];
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const x = 10 + nextRand() * (width - 20);
    const y = 10 + nextRand() * (height - 20);
    const tier = nextRand();
    stars.push({
      x,
      y,
      r: tier > 0.94 ? 1.15 : tier > 0.7 ? 0.75 : 0.45,
      opacity: 0.16 + nextRand() * 0.52,
      fill: tints[Math.floor(nextRand() * tints.length)],
      twinkle: tier > 0.94,
    });
  }
  return stars;
}

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 480;
const CHART_STARFIELD = generateChartStarfield(CANVAS_WIDTH, CANVAS_HEIGHT, 110);

export const RelationView: React.FC<RelationViewProps> = ({
  nodes,
  edges,
  logs = [],
  isAdmin = false,
  deletableIds,
  onAddRelation,
  onEditRelation,
  onDeleteRelation,
  onOpenLog,
  onUpdateRelatedLogs,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('rel-kim');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [unlockedInnerIds, setUnlockedInnerIds] = useState<Record<string, boolean>>({});
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [isPickingLogs, setIsPickingLogs] = useState(false);
  const [draftRelatedLogIds, setDraftRelatedLogIds] = useState<string[]>([]);
  const [logPickerQuery, setLogPickerQuery] = useState('');
  const [isSavingRelatedLogs, setIsSavingRelatedLogs] = useState(false);
  const [relatedLogsError, setRelatedLogsError] = useState('');
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const detailPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPasscodeInput('');
    setPasscodeError('');
    setIsPickingLogs(false);
    setLogPickerQuery('');
    setRelatedLogsError('');
  }, [selectedNodeId]);

  const handleSelectStar = (nodeId: string, scrollToDetails = false) => {
    setSelectedNodeId(nodeId);
    if (!scrollToDetails) return;

    requestAnimationFrame(() => {
      const el = detailPanelRef.current;
      if (!el) return;
      const topOffset = window.innerWidth >= 768 ? 84 : 68;
      const rect = el.getBoundingClientRect();
      if (rect.top > topOffset + 8 || rect.bottom > window.innerHeight) {
        const targetY = Math.max(0, rect.top + window.scrollY - topOffset);
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    });
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || nodes[0],
    [nodes, selectedNodeId]
  );

  const attachedLogs = useMemo(() => {
    const ids = selectedNode?.relatedLogIds || [];
    if (ids.length === 0) return [];
    const logById = new Map(logs.map((l) => [l.id, l]));
    return ids.map((id) => logById.get(id)).filter((l): l is LogEntry => Boolean(l));
  }, [selectedNode?.relatedLogIds, logs]);

  const pickerLogs = useMemo(() => {
    const q = logPickerQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        (l.subtitle || '').toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q)
    );
  }, [logs, logPickerQuery]);

  const handleOpenLogPicker = () => {
    setDraftRelatedLogIds(selectedNode?.relatedLogIds || []);
    setLogPickerQuery('');
    setRelatedLogsError('');
    setIsPickingLogs(true);
  };

  const handleToggleDraftLogId = (logId: string) => {
    setDraftRelatedLogIds((prev) =>
      prev.includes(logId) ? prev.filter((id) => id !== logId) : [...prev, logId].slice(0, 30)
    );
  };

  const handleSaveRelatedLogs = async () => {
    if (!selectedNode || !onUpdateRelatedLogs || isSavingRelatedLogs) return;
    setIsSavingRelatedLogs(true);
    setRelatedLogsError('');
    try {
      await onUpdateRelatedLogs(selectedNode, draftRelatedLogIds);
      setIsPickingLogs(false);
    } catch {
      setRelatedLogsError('관련글 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSavingRelatedLogs(false);
    }
  };

  const isInnerThoughtLocked = Boolean(
    selectedNode?.innerThoughtLocked && !unlockedInnerIds[selectedNode.id]
  );

  const handleUnlockInnerThought = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNode) return;
    const expected = (selectedNode.innerThoughtPasscode || '').trim() || '3319';
    if (passcodeInput.trim() === expected) {
      setUnlockedInnerIds((prev) => ({ ...prev, [selectedNode.id]: true }));
      setPasscodeInput('');
      setPasscodeError('');
    } else {
      setPasscodeError('비밀번호가 일치하지 않습니다.');
    }
  };

  const handleRelockInnerThought = () => {
    if (!selectedNode) return;
    setUnlockedInnerIds((prev) => {
      const next = { ...prev };
      delete next[selectedNode.id];
      return next;
    });
    setPasscodeInput('');
    setPasscodeError('');
  };

  const activeEdges = useMemo(() => {
    return edges.filter(
      (e) => e.source === selectedNodeId || e.target === selectedNodeId
    );
  }, [edges, selectedNodeId]);

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    set.add(selectedNodeId);
    activeEdges.forEach((e) => {
      set.add(e.source);
      set.add(e.target);
    });
    return set;
  }, [selectedNodeId, activeEdges]);

  const connectedStarItems = useMemo(() => {
    const items: Array<{
      key: string;
      nodeId: string;
      name: string;
      label: string;
      isDistant?: boolean;
      isStrained?: boolean;
      isIndirect?: boolean;
    }> = [];
    const seenIds = new Set<string>();

    const appendIndirectStar = (
      targetId: string,
      key: string,
      fallbackLabel: string,
      isDistant = false,
      isStrained = false
    ) => {
      if (seenIds.has(targetId)) return;
      const targetNode = nodes.find((n) => n.id === targetId);
      if (!targetNode) return;
      seenIds.add(targetId);
      items.push({
        key,
        nodeId: targetId,
        name: targetNode.name,
        label: targetNode.relationToKim?.trim() || fallbackLabel,
        isDistant,
        isStrained: isStrained || targetNode.stance === 'guarded',
        isIndirect: true,
      });
    };

    const appendEstrangedFriends = () => {
      appendIndirectStar('rel-seongwu', 'distant-kim-rel-seongwu', '멀어진 소꿉친구', true);
      appendIndirectStar('rel-minhyun', 'distant-kim-rel-minhyun', '멀어진 소꿉친구', true);
    };

    if (selectedNode.id === 'rel-kim') {
      appendIndirectStar('rel-father', 'family-kim-rel-father', '아버지', false, true);
    }

    activeEdges.forEach((e) => {
      const otherId = e.source === selectedNode.id ? e.target : e.source;
      const otherNode = nodes.find((n) => n.id === otherId);
      if (!otherNode || seenIds.has(otherId)) return;
      seenIds.add(otherId);
      items.push({
        key: e.id,
        nodeId: otherId,
        name: otherNode.name,
        label: e.label,
        isStrained:
          (otherNode.stance === 'guarded' && selectedNode.id === 'rel-kim') ||
          (selectedNode.stance === 'guarded' && otherNode.id === 'rel-kim'),
      });

      if (selectedNode.id === 'rel-kim' && otherId === 'rel-siheon') {
        appendIndirectStar('rel-seoa', 'family-kim-rel-seoa', '여동생(막내)', false);
      }
      if (selectedNode.id === 'rel-kim' && otherId === 'rel-dongho') {
        appendEstrangedFriends();
      }
    });

    if (selectedNode.id === 'rel-kim') {
      appendIndirectStar('rel-seoa', 'family-kim-rel-seoa', '여동생(막내)', false);
      appendEstrangedFriends();
    }

    if (
      (selectedNode.id === 'rel-father' || selectedNode.id === 'rel-seoa') &&
      !seenIds.has('rel-kim')
    ) {
      const kimNode = nodes.find((n) => n.id === 'rel-kim');
      if (kimNode) {
        seenIds.add('rel-kim');
        items.push({
          key: `family-${selectedNode.id}-kim`,
          nodeId: kimNode.id,
          name: kimNode.name,
          label: selectedNode.id === 'rel-father' ? '가족' : '남매',
          isStrained: selectedNode.id === 'rel-father',
          isIndirect: true,
        });
      }
    }

    if (
      (selectedNode.id === 'rel-seongwu' || selectedNode.id === 'rel-minhyun') &&
      !seenIds.has('rel-kim')
    ) {
      const kimNode = nodes.find((n) => n.id === 'rel-kim');
      if (kimNode) {
        seenIds.add('rel-kim');
        items.push({
          key: `distant-${selectedNode.id}-kim`,
          nodeId: kimNode.id,
          name: kimNode.name,
          label: selectedNode.relationToKim?.trim() || '멀어진 소꿉친구',
          isDistant: true,
          isStrained: selectedNode.stance === 'guarded',
          isIndirect: true,
        });
      }
    }

    return items;
  }, [activeEdges, nodes, selectedNode]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button, [data-star-node="true"]')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {}
  };

  const handleZoomIn = () => setZoom((z) => Math.min(2.0, z + 0.2));
  const handleZoomOut = () => setZoom((z) => Math.max(0.6, z - 0.2));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedNodeId('rel-kim');
  };

  const getNodeCoords = (node: RelationNode) => {
    return {
      cx: CANVAS_WIDTH / 2 + (node.x - 50) * 4.1,
      cy: CANVAS_HEIGHT / 2 + (node.y - 50) * 3.3,
    };
  };

  const getStarPalette = (node: RelationNode) => {
    if (node.isKim) {
      return {
        ray: '#f8fafc',
        secondaryRay: '#bae6fd',
        core: '#ffffff',
        haloId: 'starHaloKim',
        ring: '#bae6fd',
      };
    }
    if (node.stance === 'guarded') {
      return {
        ray: '#7f1d1d',
        secondaryRay: '#4c0d14',
        core: '#c97a7e',
        haloId: 'starHaloGuarded',
        ring: '#6b1820',
      };
    }
    if (node.stance === 'neutral') {
      return {
        ray: '#e2e8f0',
        secondaryRay: '#94a3b8',
        core: '#ffffff',
        haloId: 'starHaloNeutral',
        ring: '#cbd5e1',
      };
    }
    return {
      ray: '#dbeafe',
      secondaryRay: '#7dd3fc',
      core: '#ffffff',
      haloId: 'starHaloCoop',
      ring: '#7dd3fc',
    };
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 pt-4 md:pt-8 pb-32 flex flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6 pb-3.5 border-b border-sky-200/18">
        <div>
          <span className="text-[11px] font-mono-numbers tracking-[0.02em] text-sky-300/85 uppercase block">
            CELESTIAL CONSTELLATION MAP
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-heading mt-1">
            인물 별자리 관계도
          </h1>
          <p className="mt-1.5 text-xs text-sky-200/80 flex items-center gap-1.5">
            <Lock size={11} className="text-sky-300/80 shrink-0" />
            <span>전개에 따라 잠금된 설정이 조금씩 풀립니다.</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-300 font-mono-numbers tabular-nums">
            별 {nodes.length}개 · 연결선 {edges.length}개
          </span>
          {isAdmin && onAddRelation && (
            <button
              type="button"
              onClick={onAddRelation}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-300/40 text-sky-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus size={14} />
              <span>인물 추가</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Interactive Star-Chart Stage & Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Constellation Map Box (lg:col-span-8) */}
        <div className="lg:col-span-8 flex flex-col shadow-[0_18px_50px_rgba(0,0,0,0.55)] rounded-2xl overflow-hidden border border-sky-200/20 bg-[#050e1f]/90">
          {/* Controls Bar */}
          <div className="flex items-center justify-between px-3 py-2.5 bg-[#071329]/95 border-b border-sky-200/15 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs text-slate-300 pl-1.5 font-medium">
              <Sparkles size={13} className="text-sky-300 shrink-0" />
              <span className="hidden sm:inline">별을 선택하거나 드래그하여 밤하늘을 탐색하세요</span>
              <span className="sm:hidden">드래그 이동 · 별 선택</span>
            </div>

            {/* Zoom / Pan Action Buttons */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleZoomIn}
                className="min-h-[42px] min-w-[42px] rounded-lg bg-slate-800/75 hover:bg-slate-700/85 text-sky-100 border border-sky-200/18 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="별자리 지도 확대"
              >
                <ZoomIn size={17} />
              </button>
              <button
                type="button"
                onClick={handleZoomOut}
                className="min-h-[42px] min-w-[42px] rounded-lg bg-slate-800/75 hover:bg-slate-700/85 text-sky-100 border border-sky-200/18 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="별자리 지도 축소"
              >
                <ZoomOut size={17} />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[42px] min-w-[42px] rounded-lg bg-slate-800/75 hover:bg-slate-700/85 text-sky-100 border border-sky-200/18 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="별자리 지도 초기화"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          {/* Constellation Star-Chart Viewport Canvas */}
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative w-full h-[380px] sm:h-[460px] overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
            style={{
              background:
                'radial-gradient(ellipse 75% 65% at 50% 48%, rgba(22, 60, 118, 0.38) 0%, rgba(7, 22, 48, 0.92) 56%, #020816 100%)',
            }}
          >
            {/* Subtle Milky Way / Celestial Nebula Wash */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(128deg, transparent 22%, rgba(56, 130, 214, 0.10) 46%, rgba(125, 211, 252, 0.06) 54%, transparent 78%)',
              }}
            />

            {/* Transform Layer for Pan & Zoom */}
            <div
              className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none transition-transform duration-75 ease-out"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            >
              <svg
                viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
                className="w-full h-full overflow-visible pointer-events-auto"
                style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
              >
                <defs>
                  {/* Whisper-fine Starlight Glow Filter */}
                  <filter id="starlightGlow" x="-120%" y="-120%" width="340%" height="340%">
                    <feGaussianBlur stdDeviation="1.4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  {/* Soft Line Glow Filter */}
                  <filter id="constellationLineGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="1.6" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  {/* Soft Dark Shadow for Star Text Readability */}
                  <filter id="starLabelShadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#020816" floodOpacity="0.92" />
                  </filter>

                  {/* Radial Star Halos */}
                  <radialGradient id="starHaloKim" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                    <stop offset="30%" stopColor="#bae6fd" stopOpacity="0.48" />
                    <stop offset="70%" stopColor="#38bdf8" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="starHaloCoop" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                    <stop offset="32%" stopColor="#7dd3fc" stopOpacity="0.4" />
                    <stop offset="72%" stopColor="#0ea5e9" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#0369a1" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="starHaloGuarded" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#b55d63" stopOpacity="0.72" />
                    <stop offset="32%" stopColor="#7f1d1d" stopOpacity="0.48" />
                    <stop offset="72%" stopColor="#450a0a" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#1f0407" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="starHaloNeutral" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                    <stop offset="35%" stopColor="#cbd5e1" stopOpacity="0.34" />
                    <stop offset="75%" stopColor="#64748b" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#475569" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Astronomical Celestial Coordinate Rings & Axes */}
                <g pointerEvents="none" opacity="0.9">
                  <circle
                    cx={CANVAS_WIDTH / 2}
                    cy={CANVAS_HEIGHT / 2}
                    r="72"
                    fill="none"
                    stroke="rgba(186, 230, 253, 0.08)"
                    strokeWidth="0.9"
                  />
                  <circle
                    cx={CANVAS_WIDTH / 2}
                    cy={CANVAS_HEIGHT / 2}
                    r="138"
                    fill="none"
                    stroke="rgba(186, 230, 253, 0.08)"
                    strokeWidth="0.9"
                    strokeDasharray="2,5"
                  />
                  <circle
                    cx={CANVAS_WIDTH / 2}
                    cy={CANVAS_HEIGHT / 2}
                    r="204"
                    fill="none"
                    stroke="rgba(186, 230, 253, 0.06)"
                    strokeWidth="0.9"
                  />
                  <line
                    x1="28"
                    y1={CANVAS_HEIGHT / 2}
                    x2={CANVAS_WIDTH - 28}
                    y2={CANVAS_HEIGHT / 2}
                    stroke="rgba(186, 230, 253, 0.06)"
                    strokeWidth="0.8"
                  />
                  <line
                    x1={CANVAS_WIDTH / 2}
                    y1="20"
                    x2={CANVAS_WIDTH / 2}
                    y2={CANVAS_HEIGHT - 20}
                    stroke="rgba(186, 230, 253, 0.06)"
                    strokeWidth="0.8"
                  />
                </g>

                {/* Ambient Starfield inside the Chart */}
                <g pointerEvents="none">
                  {CHART_STARFIELD.map((star, idx) => (
                    <g key={idx} opacity={star.opacity}>
                      <circle cx={star.x} cy={star.y} r={star.r} fill={star.fill} />
                      {star.twinkle && (
                        <path
                          d={`M ${star.x - star.r * 2.8} ${star.y} L ${star.x + star.r * 2.8} ${star.y} M ${star.x} ${star.y - star.r * 2.8} L ${star.x} ${star.y + star.r * 2.8}`}
                          stroke={star.fill}
                          strokeWidth="0.55"
                          opacity="0.55"
                        />
                      )}
                    </g>
                  ))}
                </g>

                {/* Constellation Connecting Lines (Edges) */}
                {edges.map((edge) => {
                  const srcNode = nodes.find((n) => n.id === edge.source);
                  const tgtNode = nodes.find((n) => n.id === edge.target);
                  if (!srcNode || !tgtNode) return null;

                  const p1 = getNodeCoords(srcNode);
                  const p2 = getNodeCoords(tgtNode);
                  const isEdgeActive =
                    edge.source === selectedNodeId || edge.target === selectedNodeId;

                  const edgeLabelLayout: Record<
                    string,
                    { t: number; dx: number; dy: number; anchor?: 'start' | 'middle' | 'end' }
                  > = {
                    'edge-siheon-hyunbin': { t: 0.54, dx: -8, dy: 0, anchor: 'end' },
                    'edge-kim-hyunbin': { t: 0.5, dx: -12, dy: -4, anchor: 'middle' },
                    'edge-kim-sungil': { t: 0.72, dx: 0, dy: 0, anchor: 'middle' },
                    'edge-kim-minjeong': { t: 0.5, dx: 12, dy: -4, anchor: 'middle' },
                  };
                  const layout = edgeLabelLayout[edge.id] || {
                    t: 0.5,
                    dx: 0,
                    dy: -5,
                    anchor: 'middle' as const,
                  };
                  const labelX = p1.cx + (p2.cx - p1.cx) * layout.t + layout.dx;
                  const labelY = p1.cy + (p2.cy - p1.cy) * layout.t + layout.dy;

                  return (
                    <g key={edge.id} className="transition-opacity duration-300">
                      {/* Soft outer starlight glow when active */}
                      {isEdgeActive && (
                        <line
                          x1={p1.cx}
                          y1={p1.cy}
                          x2={p2.cx}
                          y2={p2.cy}
                          stroke="rgba(186, 230, 253, 0.36)"
                          strokeWidth={2.4}
                          strokeDasharray={edge.type === 'dashed' ? '4,4' : undefined}
                          filter="url(#constellationLineGlow)"
                        />
                      )}

                      {/* Ultra-fine Constellation Filament */}
                      <line
                        x1={p1.cx}
                        y1={p1.cy}
                        x2={p2.cx}
                        y2={p2.cy}
                        stroke={isEdgeActive ? '#e0f2fe' : '#93c5fd'}
                        strokeWidth={isEdgeActive ? 1.1 : 0.75}
                        strokeDasharray={edge.type === 'dashed' ? '3.5,3.5' : undefined}
                        opacity={isEdgeActive ? 0.85 : 0.3}
                      />

                      {/* Unboxed Floating Relationship Text */}
                      <text
                        x={labelX}
                        y={labelY}
                        textAnchor={layout.anchor || 'middle'}
                        fill={isEdgeActive ? '#e0f2fe' : '#93c5fd'}
                        fillOpacity={isEdgeActive ? 0.88 : 0.45}
                        fontSize="8.5"
                        fontWeight="500"
                        letterSpacing="0.02em"
                        fontFamily="sans-serif"
                        filter="url(#starLabelShadow)"
                        pointerEvents="none"
                      >
                        {edge.label}
                      </text>
                    </g>
                  );
                })}

                {/* People Rendered as Tiny Pinpoint Luminous Stars (Nodes) */}
                {nodes.map((node) => {
                  const { cx, cy } = getNodeCoords(node);
                  const isSelected = node.id === selectedNodeId;
                  const isKim = !!node.isKim;
                  const isConnected = connectedNodeIds.has(node.id);
                  const palette = getStarPalette(node);

                  const spikeLength = isKim ? 12 : isSelected ? 9.5 : 7.4;
                  const spikeWaist = isKim ? 1.05 : isSelected ? 0.82 : 0.65;
                  const diagLength = isKim ? 5.8 : isSelected ? 4.5 : 3.3;
                  const diagWaist = isKim ? 0.6 : 0.45;
                  const haloRadius = isKim ? 18 : isSelected ? 14.5 : 11.5;
                  const coreRadius = isKim ? 3.2 : isSelected ? 2.6 : 2.1;
                  const ringRadius = isKim ? 15 : 11.5;

                  return (
                    <g
                      key={node.id}
                      data-star-node="true"
                      transform={`translate(${cx}, ${cy})`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectStar(node.id, true);
                      }}
                      className="cursor-pointer group"
                      role="button"
                      aria-label={`${node.name} 별 선택`}
                      opacity={isConnected || isSelected ? 1 : 0.78}
                    >
                      {/* Generous invisible hit area for effortless touch/click */}
                      <circle r="30" fill="transparent" />

                      {/* Delicate Starlight Glow Aura */}
                      <circle
                        r={haloRadius}
                        fill={`url(#${palette.haloId})`}
                        opacity={isSelected || isKim ? 0.92 : 0.68}
                        className="transition-opacity duration-200 group-hover:opacity-100"
                      />

                      {/* Subtle Hover Ring */}
                      {!isSelected && (
                        <circle
                          r={ringRadius}
                          fill="none"
                          stroke={palette.ring}
                          strokeWidth="0.7"
                          opacity="0"
                          className="transition-opacity duration-200 group-hover:opacity-45"
                          pointerEvents="none"
                        />
                      )}

                      {/* Whisper-thin Selection Ring */}
                      {isSelected && (
                        <circle
                          r={ringRadius}
                          fill="none"
                          stroke={palette.ring}
                          strokeWidth="0.85"
                          opacity="0.78"
                          pointerEvents="none"
                        />
                      )}

                      {/* Tiny Diagonal Glint */}
                      <path
                        d={buildFourPointStarPath(diagLength, diagWaist)}
                        transform="rotate(45)"
                        fill={palette.secondaryRay}
                        opacity={isKim || isSelected ? 0.76 : 0.48}
                      />

                      {/* Slender 4-Point Diffraction Glint */}
                      <path
                        d={buildFourPointStarPath(spikeLength, spikeWaist)}
                        fill={palette.ray}
                        filter="url(#starlightGlow)"
                        className="transition-transform duration-200 group-hover:scale-120"
                      />

                      {/* Crisp Pinpoint Star Core */}
                      <circle
                        r={coreRadius}
                        fill={palette.core}
                      />

                      {/* Clean Single-Line Star Name (Also Clickable) */}
                      <text
                        textAnchor="middle"
                        dy={isKim ? 23 : 19.5}
                        fill={isSelected || isKim ? '#ffffff' : '#dbeafe'}
                        fontSize={isKim ? '11' : '10'}
                        fontWeight={isSelected || isKim ? '600' : '500'}
                        letterSpacing="0.01em"
                        fontFamily="sans-serif"
                        filter="url(#starLabelShadow)"
                      >
                        {node.name.length > 12 ? `${node.name.slice(0, 11)}...` : node.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Quiet Zoom Magnification Indicator */}
            <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-[#040d1e]/85 border border-sky-200/20 text-[10px] font-mono-numbers tabular-nums font-medium text-sky-200/90 backdrop-blur-sm">
              배율 {Math.round(zoom * 100)}%
            </div>
          </div>
        </div>

        {/* Selected Star Details Panel (lg:col-span-4) */}
        <div ref={detailPanelRef} className="lg:col-span-4 w-full scroll-mt-20">
          <div className="rounded-2xl bg-[#061226]/90 border border-sky-200/20 p-5 backdrop-blur-md shadow-[0_18px_48px_rgba(0,0,0,0.48)] flex flex-col text-slate-100">
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-sky-200/15">
              <div className="min-w-0">
                <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-300/85 font-semibold uppercase block">
                  {selectedNode.isKim ? 'PRIMARY STAR' : 'CONSTELLATION STAR'}
                </span>
                <h2 className="text-lg font-bold text-white mt-0.5 break-keep">
                  {selectedNode.name}
                </h2>
                {selectedNode.nameEn && (
                  <span className="text-xs text-slate-400 font-mono-numbers tracking-[0.02em] block mt-0.5">
                    {selectedNode.nameEn}
                  </span>
                )}
              </div>

              {/* Stance text & Admin Edit Trigger */}
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap ${
                    selectedNode.stance === 'cooperative'
                      ? 'text-sky-300'
                      : selectedNode.stance === 'guarded'
                        ? 'text-[#b95860]'
                        : 'text-slate-300'
                  }`}
                >
                  {selectedNode.stance === 'cooperative'
                    ? '✦ 우호적 관계'
                    : selectedNode.stance === 'guarded'
                      ? '✦ 경계 / 주의'
                      : selectedNode.stance === 'unknown'
                        ? '✦ 미상'
                        : '✦ 중립적 상태'}
                </span>
                {isAdmin && onEditRelation && (
                  <button
                    type="button"
                    onClick={() => onEditRelation(selectedNode)}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-300/35 text-sky-100 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pencil size={11} />
                    <span>내용 수정</span>
                  </button>
                )}
              </div>
            </div>

            {/* Key Information Fields + Optional 3:4 ID Photo (증명사진) */}
            <div className="mt-4 space-y-3.5 text-xs">
              <div className="p-3.5 rounded-xl bg-[#091a34]/65 border border-sky-200/14">
                {selectedNode.imageUrl ? (
                  <>
                    <div className="flex items-stretch gap-3">
                      <div className="w-[104px] sm:w-[112px] min-h-[140px] shrink-0 relative rounded-lg overflow-hidden border border-sky-200/25 bg-[#040d1e] shadow-md">
                        <img
                          src={selectedNode.imageUrl}
                          alt={`${selectedNode.name} 증명사진`}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover object-top scale-[1.03] block"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="min-w-0">
                          <span className="text-slate-400 block text-[10px] leading-tight mb-0.5">이름</span>
                          <span className="text-white font-semibold break-keep block leading-snug">
                            {selectedNode.name}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <span className="text-slate-400 block text-[10px] leading-tight mb-0.5">관계</span>
                          <span className="text-sky-200 font-semibold break-keep block leading-snug">
                            {selectedNode.relationToKim}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <span className="text-slate-400 block text-[10px] leading-tight mb-0.5">직업</span>
                          <span className="text-slate-100 font-medium break-keep block leading-snug">
                            {selectedNode.occupation?.trim() || '미상'}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <span className="text-slate-400 block text-[10px] leading-tight mb-0.5">
                            창연 소속 및 직급
                          </span>
                          <span className="text-slate-100 font-semibold text-[11px] tracking-[-0.03em] whitespace-nowrap block leading-snug">
                            {selectedNode.affiliation}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-sky-200/12 min-w-0">
                      <span className="text-slate-400 block text-[10px] leading-tight mb-1">출생</span>
                      <span className="text-slate-100 font-medium text-[10.5px] sm:text-[11px] tracking-[-0.035em] block break-keep leading-normal">
                        {selectedNode.birth?.trim() || '미상'}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                      <div className="min-w-0">
                        <span className="text-slate-400 block text-[11px] mb-0.5">이름</span>
                        <span className="text-white font-semibold break-keep">{selectedNode.name}</span>
                      </div>

                      <div className="min-w-0">
                        <span className="text-slate-400 block text-[11px] mb-0.5">관계</span>
                        <span className="text-sky-200 font-semibold break-keep">
                          {selectedNode.relationToKim}
                        </span>
                      </div>

                      <div className="col-span-2 min-w-0 pt-2 border-t border-sky-200/10">
                        <span className="text-slate-400 block text-[11px] mb-0.5">출생</span>
                        <span className="text-slate-100 font-medium text-[11px] tracking-[-0.03em] block break-keep leading-normal">
                          {selectedNode.birth?.trim() || '미상'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2.5 border-t border-sky-200/12 grid grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] gap-x-3">
                      <div className="min-w-0">
                        <span className="text-slate-400 block text-[11px] mb-0.5">직업</span>
                        <span className="text-slate-100 font-medium break-keep">
                          {selectedNode.occupation?.trim() || '미상'}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <span className="text-slate-400 block text-[11px] mb-0.5">창연 소속 및 직급</span>
                        <span className="text-slate-100 font-semibold text-[11px] sm:text-xs tracking-[-0.03em] whitespace-nowrap block">
                          {selectedNode.affiliation}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {!selectedNode.isKim && (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-slate-200 font-semibold text-[11px]">
                        겉으로 보이는 관계
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#091a34]/90 border border-sky-200/14 text-slate-200 leading-relaxed whitespace-pre-line text-xs">
                      {selectedNode.description}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-indigo-200/95 font-semibold text-[11px] inline-flex items-center gap-1.5">
                        {selectedNode.innerThoughtLocked ? (
                          isInnerThoughtLocked ? (
                            <Lock size={11} className="text-indigo-300/90" />
                          ) : (
                            <Unlock size={11} className="text-sky-300" />
                          )
                        ) : null}
                        <span>실제 관계</span>
                      </span>
                      {selectedNode.innerThoughtLocked && !isInnerThoughtLocked ? (
                        <button
                          type="button"
                          onClick={handleRelockInnerThought}
                          className="px-2 py-0.5 rounded-md bg-slate-800/80 hover:bg-slate-700/90 border border-indigo-300/25 text-indigo-200 text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Lock size={10} />
                          <span>잠금</span>
                        </button>
                      ) : selectedNode.innerThoughtLocked ? (
                        <span className="text-[10px] text-slate-400">접근 제한</span>
                      ) : null}
                    </div>

                    {isInnerThoughtLocked ? (
                      <div className="relative rounded-xl bg-[#040b18]/95 border border-indigo-300/22 overflow-hidden p-4">
                        <div
                          aria-hidden="true"
                          className="blur-[6px] opacity-25 select-none pointer-events-none text-slate-400 leading-relaxed text-xs space-y-1.5"
                        >
                          <p>인가되지 않은 열람자에게는 실제 관계와 내면 기록이 비공개 처리됩니다.</p>
                          <p>권한 확인 후 숨겨진 진실을 열람할 수 있습니다.</p>
                        </div>
                        <div className="absolute inset-0 bg-[#030916]/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-3.5 text-center">
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-100 mb-2">
                            <Lock size={12} className="text-indigo-300" />
                            <span>접근할 권한이 없습니다.</span>
                          </div>
                          <form
                            onSubmit={handleUnlockInnerThought}
                            className="w-full max-w-[230px] flex items-center gap-1.5"
                          >
                            <input
                              type="password"
                              value={passcodeInput}
                              onChange={(e) => {
                                setPasscodeInput(e.target.value);
                                if (passcodeError) setPasscodeError('');
                              }}
                              placeholder="비밀번호 입력"
                              aria-label="실제 관계 잠금 비밀번호"
                              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#091529] border border-indigo-300/30 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                            />
                            <button
                              type="submit"
                              className="h-8 px-3 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-300/35 text-sky-100 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                            >
                              확인
                            </button>
                          </form>
                          {passcodeError && (
                            <p className="text-[10px] text-rose-300 mt-1.5 font-medium">
                              {passcodeError}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-[#050d1e]/95 border border-indigo-300/20 text-slate-200 leading-relaxed whitespace-pre-line text-xs">
                        {selectedNode.innerThought?.trim() ? (
                          selectedNode.innerThought
                        ) : (
                          <span className="text-slate-500">기록된 실제 관계가 없습니다.</span>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Connected Stars */}
              <div className="pt-1.5">
                <span className="text-slate-400 block text-[11px] mb-2 font-mono-numbers tabular-nums font-medium">
                  연결된 별 ({connectedStarItems.length}개)
                </span>
                <div className="space-y-1.5">
                  {connectedStarItems.map((item) => (
                    <button
                      type="button"
                      key={item.key}
                      onClick={() => setSelectedNodeId(item.nodeId)}
                      className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-2 cursor-pointer transition-colors text-left ${
                        item.isStrained
                          ? `bg-[#14070a]/85 hover:bg-[#200a0f]/90 border ${item.isIndirect ? 'border-dashed' : ''} border-[#5c1a22]/80 hover:border-[#7f2430]`
                          : item.isDistant
                            ? 'bg-[#071428]/70 hover:bg-[#0d2242] border border-dashed border-sky-200/20 hover:border-sky-300/35'
                            : 'bg-[#091a34]/80 hover:bg-[#0f274c] border border-sky-200/15 hover:border-sky-300/35'
                      }`}
                    >
                      <span className="text-slate-100 text-xs font-semibold truncate">
                        <span
                          className={
                            item.isStrained
                              ? 'text-[#9e333c] mr-1.5'
                              : item.isDistant
                                ? 'text-slate-400 mr-1.5'
                                : 'text-sky-300/85 mr-1.5'
                          }
                          aria-hidden="true"
                        >
                          {item.isDistant ? '✧' : '✦'}
                        </span>
                        {item.name}
                      </span>
                      <div
                        className={`flex items-center gap-1 text-[11px] font-medium shrink-0 whitespace-nowrap ${
                          item.isStrained
                            ? 'text-[#b95860]'
                            : item.isDistant
                              ? 'text-slate-300'
                              : 'text-sky-300'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ArrowRight
                          size={12}
                          className={
                            item.isStrained
                              ? 'text-[#9e333c]'
                              : item.isDistant
                                ? 'text-slate-400'
                                : 'text-sky-400'
                          }
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Related Logs (기록실 관련글) */}
              <div className="pt-2.5 border-t border-sky-200/12">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-slate-400 text-[11px] font-mono-numbers tabular-nums font-medium">
                    관련글 ({attachedLogs.length}개)
                  </span>
                  {isAdmin && onUpdateRelatedLogs && (
                    <button
                      type="button"
                      onClick={() => (isPickingLogs ? setIsPickingLogs(false) : handleOpenLogPicker())}
                      className="px-2 py-0.5 rounded-md bg-sky-500/18 hover:bg-sky-500/28 border border-sky-300/30 text-sky-200 text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {isPickingLogs ? (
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

                {isPickingLogs && isAdmin && onUpdateRelatedLogs && (
                  <div className="mb-2.5 p-3 rounded-xl bg-[#050d1e]/95 border border-sky-300/25 space-y-2.5">
                    {logs.length > 5 && (
                      <input
                        type="text"
                        value={logPickerQuery}
                        onChange={(e) => setLogPickerQuery(e.target.value)}
                        placeholder="기록실 글 제목, 문서코드 검색..."
                        className="w-full h-8 px-2.5 rounded-lg bg-[#091830] border border-sky-200/20 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                      />
                    )}
                    {pickerLogs.length === 0 ? (
                      <p className="text-[11px] text-slate-400 py-2 text-center">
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
                                  ? 'bg-sky-500/20 border-sky-300/45 text-white'
                                  : 'bg-[#091a34]/65 border-sky-200/12 text-slate-300 hover:bg-[#0f274c]/80'
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="block text-[11px] font-semibold truncate">
                                  {log.title}
                                </span>
                                <span className="block text-[10px] text-slate-400 font-mono-numbers truncate mt-0.5">
                                  {log.code} · {log.category} · {log.date}
                                </span>
                              </div>
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                  isChecked
                                    ? 'bg-sky-400 border-sky-300 text-[#041225]'
                                    : 'border-slate-500/70 bg-transparent'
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
                      <p className="text-[10px] text-rose-300 font-medium">{relatedLogsError}</p>
                    )}
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={isSavingRelatedLogs}
                        onClick={() => setIsPickingLogs(false)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600/50 text-slate-300 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        disabled={isSavingRelatedLogs}
                        onClick={handleSaveRelatedLogs}
                        className="px-3 py-1 rounded-lg bg-sky-500/30 hover:bg-sky-500/40 border border-sky-300/45 text-sky-100 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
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

                {attachedLogs.length === 0 ? (
                  <div className="p-3 rounded-xl bg-[#071428]/65 border border-sky-200/12 text-[11px] text-slate-500">
                    첨부된 관련글이 없습니다.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {attachedLogs.map((log) => (
                      <button
                        type="button"
                        key={log.id}
                        onClick={() => onOpenLog?.(log.id)}
                        className="w-full p-2.5 rounded-xl bg-[#091a34]/80 hover:bg-[#0f274c] border border-sky-200/15 hover:border-sky-300/40 flex items-center justify-between gap-2.5 cursor-pointer transition-colors text-left group"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText size={13} className="text-sky-300/85 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-slate-100 text-xs font-semibold truncate block group-hover:text-white">
                              {log.title}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono-numbers truncate block mt-0.5">
                              {log.code} · {log.category} · {log.date}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-medium text-sky-300 shrink-0 whitespace-nowrap">
                          <span>열람</span>
                          <ArrowRight size={12} className="text-sky-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isAdmin && onDeleteRelation && !selectedNode.isKim && deletableIds?.has(selectedNode.id) && (
                <div className="pt-3 mt-1 border-t border-sky-200/15">
                  <button
                    type="button"
                    onClick={() => {
                      const deletingId = selectedNode.id;
                      setSelectedNodeId('rel-kim');
                      onDeleteRelation(deletingId);
                    }}
                    className="w-full h-9 rounded-xl border border-rose-400/35 bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>이 인물 별 삭제</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
