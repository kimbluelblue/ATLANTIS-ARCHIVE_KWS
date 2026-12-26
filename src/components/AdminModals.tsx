import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  X,
  FlaskConical,
  Clock,
  Network,
  FileText,
  Plus,
  AlertCircle,
  Loader2,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { verifyIsAuthorizedAdmin } from '../services/archiveFirestore';
import {
  ExperimentLogEntry,
  TimelineEvent,
  RelationNode,
  RelationEdge,
  LogEntry,
} from '../types/archive';

const MAX_TIMELINE_IMAGE_CHARS = 460000;

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
      image.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error('올바른 이미지 파일이 아닙니다.');
    }

    const targetAspect = 16 / 9;
    const srcAspect = srcW / srcH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcAspect > targetAspect) {
      sw = srcH * targetAspect;
      sx = (srcW - sw) / 2;
    } else if (srcAspect < targetAspect) {
      sh = srcW / targetAspect;
      sy = (srcH - sh) / 2;
    }

    const attempts: Array<[number, number, number]> = [
      [1280, 720, 0.84],
      [1024, 576, 0.78],
      [896, 504, 0.70],
      [768, 432, 0.62],
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('이미지 변환을 지원하지 않는 브라우저입니다.');
    }

    for (const [maxW, maxH, quality] of attempts) {
      const scale = Math.min(1, maxW / sw, maxH / sh);
      const targetW = Math.max(16, Math.round((sw * scale) / 16) * 16);
      const targetH = Math.max(9, Math.round((targetW * 9) / 16));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

      const webpUrl = canvas.toDataURL('image/webp', quality);
      if (webpUrl.startsWith('data:image/webp;base64,') && webpUrl.length <= MAX_TIMELINE_IMAGE_CHARS) {
        return webpUrl;
      }

      const jpegUrl = canvas.toDataURL('image/jpeg', quality);
      if (jpegUrl.startsWith('data:image/jpeg;base64,') && jpegUrl.length <= MAX_TIMELINE_IMAGE_CHARS) {
        return jpegUrl;
      }
    }

    throw new Error('이미지 용량이 너무 큽니다. 더 작은 이미지를 선택해 주세요.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function compressPortraitFileToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
      image.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error('올바른 이미지 파일이 아닙니다.');
    }

    const targetAspect = 3 / 4;
    const srcAspect = srcW / srcH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcAspect > targetAspect) {
      sw = srcH * targetAspect;
      sx = (srcW - sw) / 2;
    } else if (srcAspect < targetAspect) {
      sh = srcW / targetAspect;
      sy = (srcH - sh) * 0.25;
    }

    const attempts: Array<[number, number, number]> = [
      [600, 800, 0.86],
      [480, 640, 0.80],
      [390, 520, 0.74],
      [300, 400, 0.66],
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('이미지 변환을 지원하지 않는 브라우저입니다.');
    }

    for (const [maxW, maxH, quality] of attempts) {
      const scale = Math.min(1, maxW / sw, maxH / sh);
      const targetW = Math.max(12, Math.round((sw * scale) / 3) * 3);
      const targetH = Math.max(16, Math.round((targetW * 4) / 3));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

      const webpUrl = canvas.toDataURL('image/webp', quality);
      if (webpUrl.startsWith('data:image/webp;base64,') && webpUrl.length <= MAX_TIMELINE_IMAGE_CHARS) {
        return webpUrl;
      }

      const jpegUrl = canvas.toDataURL('image/jpeg', quality);
      if (jpegUrl.startsWith('data:image/jpeg;base64,') && jpegUrl.length <= MAX_TIMELINE_IMAGE_CHARS) {
        return jpegUrl;
      }
    }

    throw new Error('이미지 용량이 너무 큽니다. 더 작은 이미지를 선택해 주세요.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export type AdminAddMode = 'experiment' | 'timeline' | 'relation' | 'log';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ADMIN_PASSCODE = 'kws1356';

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setErrorMsg('');
      setShowPassword(false);
      setIsAuthenticating(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthenticating) return;

    if (password.trim() !== ADMIN_PASSCODE) {
      setErrorMsg('비밀번호가 일치하지 않습니다.');
      return;
    }

    setIsAuthenticating(true);
    setErrorMsg('');

    try {
      let user = auth.currentUser;
      const alreadyVerified = await verifyIsAuthorizedAdmin(user);

      if (!alreadyVerified) {
        const result = await signInWithPopup(auth, googleProvider);
        user = result.user;
        const ok = await verifyIsAuthorizedAdmin(user);
        if (!ok) {
          await signOut(auth);
          setErrorMsg('등록된 관리자 Google 계정으로 로그인해 주세요.');
          setIsAuthenticating(false);
          return;
        }
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg('Google 인증 창이 닫혔습니다. 다시 시도해 주세요.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('브라우저에서 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.');
      } else {
        setErrorMsg('관리자 Google 인증 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#031326]/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[#f4faff] border border-sky-200/90 shadow-2xl overflow-hidden text-[#0b2d4d]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-white border-b border-sky-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
              <Lock size={15} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0b2d4d]">관리자 로그인</h2>
              <p className="text-[10px] font-mono-numbers text-sky-700/80 uppercase tracking-[0.02em]">
                ADMIN CLOUD AUTHENTICATION
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-sky-50 transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            관리자 비밀번호 입력 후 Google 계정 인증을 완료하면, 작성한 글이 클라우드에 저장되어 모든 방문자에게 공유됩니다.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-xs font-semibold text-[#0b2d4d]">
              비밀번호
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                autoFocus
                placeholder="비밀번호 입력"
                className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-white border border-sky-200 text-sm text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-sky-700 cursor-pointer"
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errorMsg && (
              <div className="flex items-center gap-1.5 text-xs text-rose-600 pt-1">
                <AlertCircle size={13} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isAuthenticating}
              className="flex-1 h-10 rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-xs font-semibold text-slate-600 transition-colors cursor-pointer disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isAuthenticating}
              className="flex-[1.5] h-10 rounded-xl bg-[#0b2d4d] hover:bg-sky-800 text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isAuthenticating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>인증 중...</span>
                </>
              ) : (
                <span>Google 인증 및 로그인</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdminAddModalProps {
  mode: AdminAddMode | null;
  editingTimelineEvent?: TimelineEvent | null;
  editingRelationNode?: RelationNode | null;
  existingNodes: RelationNode[];
  existingEdges?: RelationEdge[];
  existingLogs?: LogEntry[];
  nextLogIndex: number;
  onClose: () => void;
  onAddExperimentLog: (entry: ExperimentLogEntry) => Promise<void>;
  onSaveTimelineEvent: (event: TimelineEvent) => Promise<void>;
  onSaveRelation: (node: RelationNode, edge: RelationEdge) => Promise<void>;
  onAddLog: (log: LogEntry) => Promise<void>;
}

const ZONE_PRESETS = [
  '표층 · 유년기 (3295 ~ 3307년)',
  '중상층 · 성장기 (3308 ~ 3318년)',
  '심해층 · 균열 (3319 ~ 3324년)',
  '최심 해연 · 현재 (3325년)',
];

function getDefaultZoneForYear(year: number): string {
  if (year <= 3307) return ZONE_PRESETS[0];
  if (year <= 3318) return ZONE_PRESETS[1];
  if (year <= 3324) return ZONE_PRESETS[2];
  return ZONE_PRESETS[3];
}

export const AdminAddModal: React.FC<AdminAddModalProps> = ({
  mode,
  editingTimelineEvent = null,
  editingRelationNode = null,
  existingNodes,
  existingEdges = [],
  existingLogs = [],
  nextLogIndex,
  onClose,
  onAddExperimentLog,
  onSaveTimelineEvent,
  onSaveRelation,
  onAddLog,
}) => {
  // 1. Experiment Log state
  const [expTitle, setExpTitle] = useState('');
  const [expDate, setExpDate] = useState('');
  const [expAuthor, setExpAuthor] = useState('김우석');
  const [expContent, setExpContent] = useState('');

  // 2. Timeline Event state
  const [tlDepth, setTlDepth] = useState('3319');
  const [tlZone, setTlZone] = useState(ZONE_PRESETS[2]);
  const [tlDateId, setTlDateId] = useState('');
  const [tlTitle, setTlTitle] = useState('');
  const [tlDetails, setTlDetails] = useState('');
  const [tlImageUrl, setTlImageUrl] = useState('');
  const [tlRelatedLogIds, setTlRelatedLogIds] = useState<string[]>([]);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const tlFileInputRef = useRef<HTMLInputElement | null>(null);

  // 3. Relation Node & Edge state
  const [relName, setRelName] = useState('');
  const [relNameEn, setRelNameEn] = useState('');
  const [relBirth, setRelBirth] = useState('');
  const [relOccupation, setRelOccupation] = useState('');
  const [relToKim, setRelToKim] = useState('');
  const [relAffiliation, setRelAffiliation] = useState('');
  const [relStance, setRelStance] = useState<'cooperative' | 'neutral' | 'guarded' | 'unknown'>('neutral');
  const [relEdgeLabel, setRelEdgeLabel] = useState('');
  const [relEdgeType, setRelEdgeType] = useState<'solid' | 'dashed' | 'pulse'>('solid');
  const [relTargetId, setRelTargetId] = useState('rel-kim');
  const [relDescription, setRelDescription] = useState('');
  const [relInnerThought, setRelInnerThought] = useState('');
  const [relInnerLocked, setRelInnerLocked] = useState(false);
  const [relInnerPasscode, setRelInnerPasscode] = useState('');
  const [showRelPasscode, setShowRelPasscode] = useState(false);
  const [relImageUrl, setRelImageUrl] = useState('');
  const [relRelatedLogIds, setRelRelatedLogIds] = useState<string[]>([]);
  const [isCompressingRelImage, setIsCompressingRelImage] = useState(false);
  const relFileInputRef = useRef<HTMLInputElement | null>(null);

  // 4. Archive Log state
  const [logCode, setLogCode] = useState('');
  const [logTitle, setLogTitle] = useState('');
  const [logDate, setLogDate] = useState('');
  const [logCategory, setLogCategory] = useState<'자서전' | '인물 비망록' | '3325'>('자서전');
  const [logClassification, setLogClassification] = useState<'PUBLIC' | 'RESTRICTED' | 'CONFIDENTIAL' | 'ARCHIVAL'>('ARCHIVAL');
  const [logDepth, setLogDepth] = useState('');
  const [logAuthor, setLogAuthor] = useState('김우석');
  const [logPreview, setLogPreview] = useState('');
  const [logContent, setLogContent] = useState('');

  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!mode) return;
    setFormError('');
    setIsSubmitting(false);
    if (mode === 'experiment') {
      setExpTitle('');
      setExpDate('');
      setExpAuthor('김우석');
      setExpContent('');
    } else if (mode === 'timeline') {
      if (editingTimelineEvent) {
        const legacyZone = editingTimelineEvent.zoneName;
        const normalizedZone =
          legacyZone === '심해층 · 3319년의 균열 (3319 ~ 3320년)' ||
          legacyZone === '심해저 · 비밀 연구소 (3321 ~ 3324년)'
            ? '심해층 · 균열 (3319 ~ 3324년)'
            : legacyZone;
        setTlDepth(String(editingTimelineEvent.depthMeters));
        setTlZone(
          normalizedZone ||
            getDefaultZoneForYear(editingTimelineEvent.depthMeters)
        );
        setTlDateId(editingTimelineEvent.dateIdentifier);
        setTlTitle(editingTimelineEvent.title);
        setTlDetails(editingTimelineEvent.details);
        setTlImageUrl(editingTimelineEvent.imageUrl || '');
        setTlRelatedLogIds(editingTimelineEvent.relatedLogIds || []);
      } else {
        setTlDepth('3319');
        setTlZone(ZONE_PRESETS[2]);
        setTlDateId('');
        setTlTitle('');
        setTlDetails('');
        setTlImageUrl('');
        setTlRelatedLogIds([]);
      }
      setIsCompressingImage(false);
    } else if (mode === 'relation') {
      if (editingRelationNode) {
        setRelName(editingRelationNode.name);
        setRelNameEn(editingRelationNode.nameEn || '');
        setRelBirth(editingRelationNode.birth || '');
        setRelOccupation(editingRelationNode.occupation || '');
        setRelToKim(editingRelationNode.relationToKim);
        setRelAffiliation(editingRelationNode.affiliation);
        setRelStance(editingRelationNode.stance);
        setRelDescription(editingRelationNode.description);
        setRelInnerThought(editingRelationNode.innerThought || '');
        setRelInnerLocked(Boolean(editingRelationNode.innerThoughtLocked));
        setRelInnerPasscode(editingRelationNode.innerThoughtPasscode || '');
        setRelImageUrl(editingRelationNode.imageUrl || '');
        setRelRelatedLogIds(editingRelationNode.relatedLogIds || []);
        setShowRelPasscode(false);
        const linkedEdge = existingEdges.find((e) => e.target === editingRelationNode.id);
        setRelTargetId(linkedEdge?.source || 'rel-kim');
        setRelEdgeLabel(linkedEdge?.label || editingRelationNode.relationToKim || '연계');
        setRelEdgeType(linkedEdge?.type || 'solid');
      } else {
        setRelName('');
        setRelNameEn('');
        setRelBirth('');
        setRelOccupation('');
        setRelToKim('');
        setRelAffiliation('');
        setRelStance('neutral');
        setRelEdgeLabel('');
        setRelEdgeType('solid');
        setRelTargetId(existingNodes[0]?.id || 'rel-kim');
        setRelDescription('');
        setRelInnerThought('');
        setRelInnerLocked(false);
        setRelInnerPasscode('');
        setRelImageUrl('');
        setRelRelatedLogIds([]);
        setShowRelPasscode(false);
      }
      setIsCompressingRelImage(false);
    } else if (mode === 'log') {
      setLogCode(`DOC-ATL-${String(nextLogIndex).padStart(3, '0')}`);
      setLogTitle('');
      setLogDate('');
      setLogCategory('자서전');
      setLogClassification('ARCHIVAL');
      setLogDepth('');
      setLogAuthor('김우석');
      setLogPreview('');
      setLogContent('');
    }
  }, [mode, editingTimelineEvent, editingRelationNode, existingNodes, existingEdges, nextLogIndex]);

  if (!mode) return null;

  const computeNextNodePosition = () => {
    const nonCenterCount = existingNodes.filter((n) => !n.isKim).length;
    const angle = (nonCenterCount * 137.5 * Math.PI) / 180;
    const radius = 28 + (nonCenterCount % 2) * 8;
    const x = Math.round(Math.max(14, Math.min(86, 50 + Math.cos(angle) * radius)));
    const y = Math.round(Math.max(16, Math.min(84, 50 + Math.sin(angle) * radius)));
    return { x, y };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setFormError('');

    try {
      if (mode === 'experiment') {
        if (!expTitle.trim() || !expContent.trim()) {
          setFormError('제목과 실험일지 내용을 입력해 주세요.');
          return;
        }
        setIsSubmitting(true);
        await onAddExperimentLog({
          id: `exp-${uid}`,
          title: expTitle.trim(),
          date: expDate.trim() || '기록 일시 미상',
          author: expAuthor.trim() || '김우석',
          content: expContent.trim(),
        });
        onClose();
        return;
      }

      if (mode === 'timeline') {
        if (isCompressingImage) {
          setFormError('사진을 처리하는 중입니다. 잠시만 기다려 주세요.');
          return;
        }
        if (!tlTitle.trim()) {
          setFormError('사건 제목을 입력해 주세요.');
          return;
        }
        setIsSubmitting(true);
        const parsedYear = Math.max(3295, Math.min(3400, Number(tlDepth) || 3295));
        const computedAgeLabel = `${parsedYear - 3295 + 1}세`;
        const resolvedPeriod =
          editingTimelineEvent && editingTimelineEvent.depthMeters === parsedYear
            ? editingTimelineEvent.period || computedAgeLabel
            : computedAgeLabel;
        await onSaveTimelineEvent({
          id: editingTimelineEvent ? editingTimelineEvent.id : `time-${uid}`,
          depthMeters: parsedYear,
          zoneName: tlZone.trim() || getDefaultZoneForYear(parsedYear),
          period: resolvedPeriod,
          dateIdentifier: tlDateId.trim() || `${parsedYear}년`,
          title: tlTitle.trim(),
          summary: '',
          details: tlDetails.trim(),
          imageUrl: tlImageUrl.trim() || undefined,
          relatedLogIds: tlRelatedLogIds,
          isMilestone: true,
        });
        onClose();
        return;
      }

      if (mode === 'relation') {
        if (isCompressingRelImage) {
          setFormError('사진을 처리하는 중입니다. 잠시만 기다려 주세요.');
          return;
        }
        if (!relName.trim()) {
          setFormError('이름을 입력해 주세요.');
          return;
        }
        setIsSubmitting(true);
        if (editingRelationNode) {
          const linkedEdge = existingEdges.find((e) => e.target === editingRelationNode.id);
          await onSaveRelation(
            {
              id: editingRelationNode.id,
              name: relName.trim(),
              nameEn: relNameEn.trim() || undefined,
              birth: relBirth.trim() || '미상',
              role: relOccupation.trim() || editingRelationNode.role || '관련 인물',
              occupation: relOccupation.trim() || '미상',
              relationToKim: relToKim.trim() || '관계 기록',
              affiliation: relAffiliation.trim() || '미상',
              stance: relStance,
              description: relDescription.trim() || '기록 예정',
              innerThought: relInnerThought.trim(),
              innerThoughtLocked: relInnerLocked,
              innerThoughtPasscode: relInnerLocked ? relInnerPasscode.trim() : '',
              imageUrl: relImageUrl.trim(),
              relatedLogIds: relRelatedLogIds,
              x: editingRelationNode.x,
              y: editingRelationNode.y,
              isKim: editingRelationNode.isKim,
            },
            linkedEdge || {
              id: `edge-${editingRelationNode.id}`,
              source: 'rel-kim',
              target: editingRelationNode.id,
              label: (relToKim.trim() || '연계').slice(0, 60),
              type: 'solid',
            }
          );
          onClose();
          return;
        }

        const pos = computeNextNodePosition();
        const newNodeId = `rel-${uid}`;
        await onSaveRelation(
          {
            id: newNodeId,
            name: relName.trim(),
            nameEn: relNameEn.trim() || undefined,
            birth: relBirth.trim() || '미상',
            role: relOccupation.trim() || '관련 인물',
            occupation: relOccupation.trim() || '미상',
            relationToKim: relToKim.trim() || relEdgeLabel.trim() || '관계 기록',
            affiliation: relAffiliation.trim() || '미상',
            stance: relStance,
            description: relDescription.trim() || '추가된 인물 관계 기록입니다.',
            innerThought: relInnerThought.trim(),
            innerThoughtLocked: relInnerLocked,
            innerThoughtPasscode: relInnerLocked ? relInnerPasscode.trim() : '',
            imageUrl: relImageUrl.trim(),
            relatedLogIds: relRelatedLogIds,
            x: pos.x,
            y: pos.y,
            isKim: false,
          },
          {
            id: `edge-${uid}`,
            source: relTargetId || 'rel-kim',
            target: newNodeId,
            label: relEdgeLabel.trim() || relToKim.trim() || '연계',
            type: relEdgeType,
          }
        );
        onClose();
        return;
      }

      if (mode === 'log') {
        if (!logTitle.trim() || !logContent.trim()) {
          setFormError('로그 제목과 본문 내용을 입력해 주세요.');
          return;
        }
        setIsSubmitting(true);
        const paragraphs = logContent
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        const fallbackPreview = paragraphs[0]?.slice(0, 90) || logTitle.trim();
        await onAddLog({
          id: `log-${uid}`,
          code: logCode.trim() || `DOC-ATL-${String(nextLogIndex).padStart(3, '0')}`,
          title: logTitle.trim(),
          date: logDate.trim() || '기록 일시 미상',
          category: logCategory,
          classification: logClassification,
          preview: logPreview.trim() || fallbackPreview,
          depthRecorded: logDepth.trim() || undefined,
          author: logAuthor.trim() || '김우석',
          content: paragraphs.length > 0 ? paragraphs : [logContent.trim()],
        });
        onClose();
      }
    } catch {
      setFormError('저장 중 오류가 발생했습니다. 관리자 인증 상태를 확인 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAbyss = mode === 'experiment';

  const headerMeta: Record<
    AdminAddMode,
    { title: string; sub: string; icon: React.ReactNode }
  > = {
    experiment: {
      title: '어비스 실험일지 추가',
      sub: 'ABBYS // EXPERIMENT LOG',
      icon: <FlaskConical size={16} />,
    },
    timeline: {
      title: editingTimelineEvent ? '연대기 사건 수정' : '연대기 사건 추가',
      sub: editingTimelineEvent ? 'TIMELINE // EDIT EVENT' : 'TIMELINE // NEW EVENT',
      icon: <Clock size={16} />,
    },
    relation: {
      title: editingRelationNode ? '인물 정보 수정' : '인물 관계도 추가',
      sub: editingRelationNode ? 'RELATION // EDIT NODE' : 'RELATION // NEW NODE',
      icon: <Network size={16} />,
    },
    log: {
      title: '로그 기록 추가',
      sub: 'ARCHIVE LOG // NEW RECORD',
      icon: <FileText size={16} />,
    },
  };

  const meta = headerMeta[mode];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#020c1b]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-2xl border overflow-hidden flex flex-col shadow-2xl ${
          isAbyss
            ? 'bg-[#07111e] border-slate-500/45 text-slate-100'
            : 'bg-[#f4faff] border-sky-200 text-[#0b2d4d]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            isAbyss
              ? 'bg-[#0b182b] border-slate-700/80'
              : 'bg-white border-sky-100'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                isAbyss
                  ? 'bg-slate-800/90 border-slate-600/60 text-sky-300'
                  : 'bg-sky-50 border-sky-200 text-sky-700'
              }`}
            >
              {meta.icon}
            </div>
            <div>
              <h2 className={`text-sm font-bold ${isAbyss ? 'text-white' : 'text-[#0b2d4d]'}`}>
                {meta.title}
              </h2>
              <p
                className={`text-[10px] font-mono-numbers uppercase tracking-[0.02em] ${
                  isAbyss ? 'text-slate-400' : 'text-sky-700/80'
                }`}
              >
                {meta.sub}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              isAbyss
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-400 hover:text-slate-700 hover:bg-sky-50'
            }`}
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {mode === 'experiment' && (
            <>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-200">일지 제목 *</label>
                <input
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="예: 실험 기록 #01"
                  className="w-full h-10 px-3 rounded-xl bg-[#0c1a2e] border border-slate-600/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-200">작성자</label>
                  <input
                    type="text"
                    value={expAuthor}
                    onChange={(e) => setExpAuthor(e.target.value)}
                    placeholder="김우석"
                    className="w-full h-10 px-3 rounded-xl bg-[#0c1a2e] border border-slate-600/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-200">기록 시점 / 날짜</label>
                  <input
                    type="text"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    placeholder="예: 3321년 04월 18일"
                    className="w-full h-10 px-3 rounded-xl bg-[#0c1a2e] border border-slate-600/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-slate-200">실험일지 본문 *</label>
                  <span className="text-[10px] text-slate-400">[푸른 강조] · {'{하얀 강조}'} 지원</span>
                </div>
                <textarea
                  rows={6}
                  value={expContent}
                  onChange={(e) => setExpContent(e.target.value)}
                  placeholder="실험 경과, 관찰 내용, 특이사항을 입력하세요."
                  className="w-full p-3 rounded-xl bg-[#0c1a2e] border border-slate-600/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400 leading-relaxed resize-y"
                />
              </div>
            </>
          )}

          {mode === 'timeline' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold">연도 (3295~3325) *</label>
                  <input
                    type="number"
                    min={3295}
                    max={3400}
                    value={tlDepth}
                    onChange={(e) => setTlDepth(e.target.value)}
                    placeholder="예: 3319"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">날짜</label>
                  <input
                    type="text"
                    value={tlDateId}
                    onChange={(e) => setTlDateId(e.target.value)}
                    placeholder="예: 3295.10.27"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block font-semibold">심도 · 시기 구간</label>
                <select
                  value={
                    ZONE_PRESETS.includes(tlZone)
                      ? tlZone
                      : getDefaultZoneForYear(Number(tlDepth) || 3319)
                  }
                  onChange={(e) => setTlZone(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                >
                  {ZONE_PRESETS.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-semibold">사건 제목 *</label>
                <input
                  type="text"
                  value={tlTitle}
                  onChange={(e) => setTlTitle(e.target.value)}
                  placeholder="예: 창연 입단"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold">사건 요약 (사건 아래 칸에 표시)</label>
                <textarea
                  rows={4}
                  value={tlDetails}
                  onChange={(e) => setTlDetails(e.target.value)}
                  placeholder="사건 아래에 들어갈 요약 내용을 자유롭게 작성하세요."
                  className="w-full p-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500 leading-relaxed"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block font-semibold">사건 사진 (선택 · 1장 · 16:9)</label>
                <input
                  ref={tlFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (!file.type.startsWith('image/')) {
                      setFormError('이미지 파일(JPG, PNG, WEBP 등)만 첨부할 수 있습니다.');
                      return;
                    }
                    setFormError('');
                    setIsCompressingImage(true);
                    try {
                      const compressed = await compressImageFileToDataUrl(file);
                      setTlImageUrl(compressed);
                    } catch (err) {
                      setFormError(
                        err instanceof Error ? err.message : '사진을 불러오는 중 오류가 발생했습니다.'
                      );
                    } finally {
                      setIsCompressingImage(false);
                    }
                  }}
                  className="hidden"
                />
                {tlImageUrl ? (
                  <div className="rounded-xl border border-sky-200 bg-white overflow-hidden">
                    <div className="w-full aspect-video bg-slate-900/5 overflow-hidden">
                      <img
                        src={tlImageUrl}
                        alt="첨부된 사건 사진 미리보기"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover block"
                      />
                    </div>
                    <div className="px-3 py-2 border-t border-sky-100 flex items-center justify-end gap-2 bg-white">
                      <button
                        type="button"
                        disabled={isCompressingImage}
                        onClick={() => tlFileInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        사진 변경
                      </button>
                      <button
                        type="button"
                        disabled={isCompressingImage}
                        onClick={() => setTlImageUrl('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 size={11} />
                        <span>사진 삭제</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isCompressingImage}
                    onClick={() => tlFileInputRef.current?.click()}
                    className="w-full py-4 px-3 rounded-xl border border-dashed border-sky-300 bg-white/85 hover:bg-sky-50/90 text-sky-700 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isCompressingImage ? (
                      <>
                        <Loader2 size={18} className="animate-spin text-sky-600" />
                        <span className="text-xs font-semibold">16:9 비율 맞춤 및 최적화 중...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus size={18} className="text-sky-600" />
                        <span className="text-xs font-semibold">사진 첨부하기</span>
                        <span className="text-[10px] text-slate-500">
                          선택한 사진은 16:9 비율로 자동 맞춤되어 저장됩니다
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-semibold">관련글 첨부 (기록실)</label>
                  <span className="text-[10px] text-slate-500 font-mono-numbers">
                    {tlRelatedLogIds.length}개 선택됨
                  </span>
                </div>
                {existingLogs.length === 0 ? (
                  <div className="p-3 rounded-xl bg-white/80 border border-sky-200/80 text-[11px] text-slate-500">
                    기록실에 등록된 글이 아직 없습니다.
                  </div>
                ) : (
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-sky-200 bg-white p-1.5 space-y-1">
                    {existingLogs.map((log) => {
                      const checked = tlRelatedLogIds.includes(log.id);
                      return (
                        <label
                          key={log.id}
                          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                            checked
                              ? 'bg-sky-50 border border-sky-200/90'
                              : 'hover:bg-slate-50 border border-transparent'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setTlRelatedLogIds((prev) =>
                                prev.includes(log.id)
                                  ? prev.filter((id) => id !== log.id)
                                  : [...prev, log.id].slice(0, 30)
                              )
                            }
                            className="w-4 h-4 rounded border-sky-300 text-sky-700 focus:ring-sky-400 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-[#0b2d4d] truncate">
                              {log.title}
                            </span>
                            <span className="block text-[10px] text-slate-500 font-mono-numbers truncate">
                              {log.code} · {log.category} · {log.date}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {mode === 'relation' && (
            <>
              <div className="space-y-1.5">
                <label className="block font-semibold">인물 사진 (선택 · 증명사진 3:4 비율 · 1장)</label>
                <input
                  ref={relFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (!file.type.startsWith('image/')) {
                      setFormError('이미지 파일(JPG, PNG, WEBP 등)만 첨부할 수 있습니다.');
                      return;
                    }
                    setFormError('');
                    setIsCompressingRelImage(true);
                    try {
                      const compressed = await compressPortraitFileToDataUrl(file);
                      setRelImageUrl(compressed);
                    } catch (err) {
                      setFormError(
                        err instanceof Error ? err.message : '사진을 불러오는 중 오류가 발생했습니다.'
                      );
                    } finally {
                      setIsCompressingRelImage(false);
                    }
                  }}
                  className="hidden"
                />
                {relImageUrl ? (
                  <div className="p-3 rounded-xl border border-sky-200 bg-white flex items-center gap-3.5">
                    <div className="w-[84px] aspect-[3/4] rounded-lg overflow-hidden border border-sky-200 bg-slate-100 shrink-0">
                      <img
                        src={relImageUrl}
                        alt="첨부된 인물 증명사진 미리보기"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top block"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        증명사진 크기(3:4 비율)에 빈 공간 없이 맞춰져 표시됩니다.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isCompressingRelImage}
                          onClick={() => relFileInputRef.current?.click()}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          사진 변경
                        </button>
                        <button
                          type="button"
                          disabled={isCompressingRelImage}
                          onClick={() => setRelImageUrl('')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 size={11} />
                          <span>사진 삭제</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isCompressingRelImage}
                    onClick={() => relFileInputRef.current?.click()}
                    className="w-full py-3.5 px-3 rounded-xl border border-dashed border-sky-300 bg-white/85 hover:bg-sky-50/90 text-sky-700 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isCompressingRelImage ? (
                      <>
                        <Loader2 size={18} className="animate-spin text-sky-600" />
                        <span className="text-xs font-semibold">증명사진 비율(3:4) 맞춤 중...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus size={18} className="text-sky-600" />
                        <span className="text-xs font-semibold">증명사진 첨부하기</span>
                        <span className="text-[10px] text-slate-500">
                          선택한 사진은 증명사진 비율(3:4)로 자동 맞춤되어 저장됩니다
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold">이름 *</label>
                  <input
                    type="text"
                    value={relName}
                    onChange={(e) => setRelName(e.target.value)}
                    placeholder="예: 강동호"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">영문명 (선택)</label>
                  <input
                    type="text"
                    value={relNameEn}
                    onChange={(e) => setRelNameEn(e.target.value)}
                    placeholder="예: Kang Dong-ho"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold">출생 (생년월일 · 나이)</label>
                  <input
                    type="text"
                    value={relBirth}
                    onChange={(e) => setRelBirth(e.target.value)}
                    placeholder="예: 3295년 10월 27일 · 31세"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">관계</label>
                  <input
                    type="text"
                    value={relToKim}
                    onChange={(e) => setRelToKim(e.target.value)}
                    placeholder="예: 소꿉친구 / 직장상사"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold">직업</label>
                  <input
                    type="text"
                    value={relOccupation}
                    onChange={(e) => setRelOccupation(e.target.value)}
                    placeholder="예: 선생님 / 교육자"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">창연 소속 및 직급</label>
                  <input
                    type="text"
                    value={relAffiliation}
                    onChange={(e) => setRelAffiliation(e.target.value)}
                    placeholder="예: 창연 · 전위 / 무소속"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">관계 성향</label>
                <select
                  value={relStance}
                  onChange={(e) =>
                    setRelStance(
                      e.target.value as 'cooperative' | 'neutral' | 'guarded' | 'unknown'
                    )
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                >
                  <option value="cooperative">우호적 관계</option>
                  <option value="neutral">중립적 상태</option>
                  <option value="guarded">경계 / 주의</option>
                  <option value="unknown">미상</option>
                </select>
              </div>

              {!editingRelationNode && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block font-semibold">연결 대상 노드</label>
                    <select
                      value={relTargetId}
                      onChange={(e) => setRelTargetId(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                    >
                      {existingNodes.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold">관계선 라벨</label>
                    <input
                      type="text"
                      value={relEdgeLabel}
                      onChange={(e) => setRelEdgeLabel(e.target.value)}
                      placeholder="예: 가족 / 신뢰"
                      className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold">선 형태</label>
                    <select
                      value={relEdgeType}
                      onChange={(e) => setRelEdgeType(e.target.value as 'solid' | 'dashed' | 'pulse')}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                    >
                      <option value="solid">실선</option>
                      <option value="dashed">점선</option>
                      <option value="pulse">강조</option>
                    </select>
                  </div>
                </div>
              )}

              {!editingRelationNode?.isKim && (
                <>
                  <div className="space-y-1">
                    <label className="block font-semibold">겉으로 보이는 관계</label>
                    <textarea
                      rows={3}
                      value={relDescription}
                      onChange={(e) => setRelDescription(e.target.value)}
                      placeholder="남들에게 드러나는 공식적인 관계나 겉모습을 입력하세요."
                      className="w-full p-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500 leading-relaxed"
                    />
                  </div>

                  <div className="space-y-2 p-3.5 rounded-xl bg-slate-900/[0.04] border border-sky-200/80">
                    <div className="space-y-1">
                      <label className="block font-semibold text-[#0b2d4d]">
                        실제 관계
                      </label>
                      <textarea
                        rows={3}
                        value={relInnerThought}
                        onChange={(e) => setRelInnerThought(e.target.value)}
                        placeholder="숨겨진 실제 관계나 속마음을 입력하세요."
                        className="w-full p-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500 leading-relaxed"
                      />
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={relInnerLocked}
                        onChange={(e) => setRelInnerLocked(e.target.checked)}
                        className="w-4 h-4 rounded border-sky-300 text-[#0b2d4d] focus:ring-sky-400 cursor-pointer"
                      />
                      <span className="font-semibold text-[#0b2d4d] inline-flex items-center gap-1">
                        <Lock size={12} className="text-sky-700" />
                        <span>실제 관계 잠금 기능 사용</span>
                      </span>
                    </label>

                    {relInnerLocked && (
                      <div className="space-y-1 pt-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          잠금 비밀번호 (비워두면 기본 비밀번호 3319 적용)
                        </label>
                        <div className="relative">
                          <input
                            type={showRelPasscode ? 'text' : 'password'}
                            maxLength={30}
                            value={relInnerPasscode}
                            onChange={(e) => setRelInnerPasscode(e.target.value)}
                            placeholder="예: 3321"
                            className="w-full h-9 pl-3 pr-10 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRelPasscode((prev) => !prev)}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-sky-700 cursor-pointer"
                            aria-label={showRelPasscode ? '비밀번호 숨기기' : '비밀번호 보기'}
                          >
                            {showRelPasscode ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Related Archive Logs Picker */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold">관련글 첨부 (기록실)</label>
                  <span className="text-[10px] text-slate-500 font-mono-numbers">
                    {relRelatedLogIds.length}개 선택됨
                  </span>
                </div>
                {existingLogs.length === 0 ? (
                  <div className="p-3 rounded-xl bg-white/80 border border-sky-200/80 text-[11px] text-slate-500">
                    기록실에 등록된 글이 아직 없습니다.
                  </div>
                ) : (
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-sky-200 bg-white p-1.5 space-y-1">
                    {existingLogs.map((log) => {
                      const checked = relRelatedLogIds.includes(log.id);
                      return (
                        <label
                          key={log.id}
                          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                            checked
                              ? 'bg-sky-50 border border-sky-200/90'
                              : 'hover:bg-slate-50 border border-transparent'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setRelRelatedLogIds((prev) =>
                                prev.includes(log.id)
                                  ? prev.filter((id) => id !== log.id)
                                  : [...prev, log.id].slice(0, 30)
                              )
                            }
                            className="w-4 h-4 rounded border-sky-300 text-sky-700 focus:ring-sky-400 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-[#0b2d4d] truncate">
                              {log.title}
                            </span>
                            <span className="block text-[10px] text-slate-500 font-mono-numbers truncate">
                              {log.code} · {log.category} · {log.date}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {mode === 'log' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold">문서 코드</label>
                  <input
                    type="text"
                    value={logCode}
                    onChange={(e) => setLogCode(e.target.value)}
                    placeholder="DOC-ATL-005"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">기록 일시</label>
                  <input
                    type="text"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    placeholder="예: 3322년 03월 10일"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block font-semibold">로그 제목 *</label>
                <input
                  type="text"
                  value={logTitle}
                  onChange={(e) => setLogTitle(e.target.value)}
                  placeholder="로그 문서의 제목을 입력하세요"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold">카테고리</label>
                  <select
                    value={logCategory}
                    onChange={(e) =>
                      setLogCategory(e.target.value as '자서전' | '인물 비망록' | '3325')
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  >
                    <option value="자서전">자서전</option>
                    <option value="인물 비망록">인물 비망록</option>
                    <option value="3325">3325</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">보안 등급</label>
                  <select
                    value={logClassification}
                    onChange={(e) =>
                      setLogClassification(
                        e.target.value as 'PUBLIC' | 'RESTRICTED' | 'CONFIDENTIAL' | 'ARCHIVAL'
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  >
                    <option value="ARCHIVAL">ARCHIVAL</option>
                    <option value="PUBLIC">PUBLIC</option>
                    <option value="RESTRICTED">RESTRICTED</option>
                    <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                  </select>
                </div>
                <div className="space-y-1 col-span-2 sm:col-span-1">
                  <label className="block font-semibold">기록 심도</label>
                  <input
                    type="text"
                    value={logDepth}
                    onChange={(e) => setLogDepth(e.target.value)}
                    placeholder="예: -2,400m"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold">작성자</label>
                  <input
                    type="text"
                    value={logAuthor}
                    onChange={(e) => setLogAuthor(e.target.value)}
                    placeholder="김우석"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">목록 요약 (선택)</label>
                  <input
                    type="text"
                    value={logPreview}
                    onChange={(e) => setLogPreview(e.target.value)}
                    placeholder="비워두면 본문 앞부분이 표시됩니다"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block font-semibold">본문 내용 * (빈 줄로 문단 구분)</label>
                <textarea
                  rows={5}
                  value={logContent}
                  onChange={(e) => setLogContent(e.target.value)}
                  placeholder="로그 본문을 입력하세요. 문단을 나누려면 엔터를 두 번 입력하세요."
                  className="w-full p-3 rounded-xl bg-white border border-sky-200 text-[#0b2d4d] focus:outline-none focus:border-sky-500 leading-relaxed"
                />
              </div>
            </>
          )}

          {formError && (
            <div className="flex items-center gap-1.5 text-xs text-rose-500 font-medium">
              <AlertCircle size={14} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div
            className={`pt-2 flex items-center gap-2 border-t ${
              isAbyss ? 'border-slate-700/80' : 'border-sky-100'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className={`flex-1 h-10 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                isAbyss
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  : 'bg-white hover:bg-sky-50 text-slate-600 border border-sky-200'
              }`}
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex-1 h-10 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-60 ${
                isAbyss
                  ? 'bg-sky-700 hover:bg-sky-600 text-white'
                  : 'bg-[#0b2d4d] hover:bg-sky-800 text-white'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>저장 중...</span>
                </>
              ) : (
                <>
                  <Plus size={14} />
                  <span>{editingTimelineEvent || editingRelationNode ? '수정 저장' : '등록하기'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
