export interface SurfaceProfile {
  personal: {
    birthAndAge: string;
    heightAndBuild: string;
    origin: string;
    occupation: string;
    family: string;
  };
  personalityAndHabits: {
    appearance: string;
    personality: string;
    habits: string;
  };
  waterAbility: {
    weapon: string;
    weaponImageUrl?: string;
    affinity: string;
    usage: string;
  };
  changyeon: {
    rank: string;
    equipment: string;
    notes: string;
  };
}

export interface ExperimentLogEntry {
  id: string;
  title: string;
  date: string;
  author?: string;
  content: string;
}

export interface ShadowProfile {
  year3319: string;
  pastConviction: string;
  changedConviction: string;
  labOverview: string;
  experimentLog: string;
  experimentLogs?: ExperimentLogEntry[];
}

export interface CharacterProfile {
  name: string;
  nameEn: string;
  codename?: string;
  portraitUrl: string;
  basicInfo: {
    affiliation: string; // e.g. "[소속 연구소/기록관 입력 대기]"
    rank: string; // e.g. "[직위/직책 입력 대기]"
    clearanceLevel: string; // e.g. "[보안 등급 입력 대기]"
    origin: string; // e.g. "[출신 구역/도시 입력 대기]"
    age: string; // e.g. "[연령 또는 생년월일 입력 대기]"
    height: string; // e.g. "[신장/체격 입력 대기]"
    abyssAdaptability: string; // e.g. "[심해 적응률/심해 감응도 입력 대기]"
  };
  surface: SurfaceProfile;
  shadow: ShadowProfile;
  summary: string;
  sections: {
    id: string;
    title: string;
    subtitle?: string;
    content: string;
    placeholderNote?: string;
  }[];
  attributes: {
    label: string;
    value: string;
    category: string;
  }[];
}

export interface TimelineEvent {
  id: string;
  depthMeters: number; // e.g. 50, 450, 1200, 3800, 7200
  zoneName: string; // e.g. "표층대 (Epipelagic)", "점심해대 (Bathypelagic)"
  period: string; // e.g. "유년기", "아카데미 입학기", "제1차 심해 탐사기"
  dateIdentifier: string; // e.g. "ATL-YR 114.03" or "기록 일자 미상"
  title: string;
  summary: string;
  details: string;
  imageUrl?: string;
  relatedLogIds?: string[];
  isMilestone?: boolean;
}

export interface RelationNode {
  id: string;
  name: string;
  nameEn?: string;
  birth?: string; // 출생
  role: string; // e.g. "[역할/관계 분류]"
  occupation?: string; // 직업
  relationToKim: string; // 관계
  affiliation: string; // 창연 소속 및 직급
  stance: 'cooperative' | 'neutral' | 'guarded' | 'unknown'; // 우호 / 중립 / 경계 / 미상
  description: string; // 겉으로 보이는 관계
  innerThought?: string; // 실제 관계
  innerThoughtLocked?: boolean; // 실제 관계 잠금 여부
  innerThoughtPasscode?: string; // 실제 관계 잠금 비밀번호
  imageUrl?: string; // 인물 사진 (선택 · 1장)
  relatedLogIds?: string[]; // 첨부된 기록실 관련글 ID 목록
  x: number; // coordinate percentage (0-100) or px in virtual canvas
  y: number;
  isKim?: boolean;
}

export interface RelationEdge {
  id: string;
  source: string;
  target: string;
  label: string; // e.g. "학술 교류", "신뢰 관계", "경계 상태"
  type: 'solid' | 'dashed' | 'pulse';
}

export type LogCategory = '자서전' | '인물 비망록' | '3325';

export type LogBlockFontSize = 'sm' | 'base' | 'lg' | 'xl';

export interface LogBlock {
  id: string;
  type: 'text' | 'image';
  text?: string;
  fontSize?: LogBlockFontSize;
  mediaId?: string;
  url?: string;
  caption?: string;
}

export interface LogEntry {
  id: string;
  code: string; // e.g. "AUT-ATL-001"
  title: string;
  subtitle?: string;
  date: string; // e.g. "3325년 03월 10일"
  dateSortKey?: number;
  category: LogCategory;
  classification?: 'PUBLIC' | 'RESTRICTED' | 'CONFIDENTIAL' | 'ARCHIVAL';
  preview: string;
  content: string[];
  blocks?: LogBlock[];
  youtubeUrl?: string;
  depthRecorded?: string;
  author?: string;
}

export interface QnASettings {
  boardUrl: string; // URL to external ask box (Wavebox, Peing, Ask, Postype, etc.)
  boardName: string; // e.g. "익명 질문 게시판"
  description: string;
  rules: string[];
}

export interface ArchiveStore {
  profile: CharacterProfile;
  timeline: TimelineEvent[];
  relationNodes: RelationNode[];
  relationEdges: RelationEdge[];
  logs: LogEntry[];
  qna: QnASettings;
}

export type ActiveTab = 'HOME' | 'PROFILE' | 'TIMELINE' | 'RELATION' | 'LOG' | 'QNA';
