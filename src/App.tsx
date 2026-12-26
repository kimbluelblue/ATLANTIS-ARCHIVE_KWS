import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  ActiveTab,
  ArchiveStore,
  ExperimentLogEntry,
  TimelineEvent,
  RelationNode,
  RelationEdge,
  LogEntry,
} from './types/archive';
import { loadArchiveData, saveArchiveData } from './utils/archiveStorage';
import { auth } from './firebase';
import {
  CloudArchiveDelta,
  subscribeCloudArchive,
  verifyIsAuthorizedAdmin,
  createExperimentLogInCloud,
  deleteExperimentLogInCloud,
  saveTimelineEventInCloud,
  deleteTimelineEventInCloud,
  saveRelationInCloud,
  deleteRelationInCloud,
  createArchiveLogInCloud,
  updateArchiveLogInCloud,
  deleteArchiveLogInCloud,
} from './services/archiveFirestore';
import { WaterBackground } from './components/WaterBackground';
import { LoadingScreen } from './components/LoadingScreen';
import { Navigation } from './components/Navigation';
import { HomeView } from './components/HomeView';
import { ProfileView } from './components/ProfileView';
import { TimelineView } from './components/TimelineView';
import { RelationView } from './components/RelationView';
import { LogView } from './components/LogView';
import { QnAView } from './components/QnAView';
import { AdminLoginModal, AdminAddModal, AdminAddMode } from './components/AdminModals';
import { LogEditorModal } from './components/LogEditorModal';
import { hasOpenLogDraftFlag } from './utils/logDraftStorage';

const ADMIN_SESSION_KEY = 'atlantis_admin_auth_v1';
const SITE_BGM_URL = '/assets/aistudio/____BGM_OST___6.0________________________________2__c11b935b.mp3';
const SITE_BGM_VOLUME = 0.42;

function hasPasscodeSession(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      (window.sessionStorage?.getItem(ADMIN_SESSION_KEY) === '1' ||
        window.localStorage?.getItem(ADMIN_SESSION_KEY) === '1')
    );
  } catch {
    return false;
  }
}

function getInitialSharedLogParam(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('log');
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [initialSharedLogParam, setInitialSharedLogParam] = useState<string | null>(() =>
    getInitialSharedLogParam()
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => !getInitialSharedLogParam() && !hasOpenLogDraftFlag()
  );
  const [baseData, setBaseData] = useState<ArchiveStore>(() => loadArchiveData());
  const [cloudDelta, setCloudDelta] = useState<CloudArchiveDelta>({
    experimentLogs: [],
    timelineEvents: [],
    deletedTimelineIds: new Set(),
    relationNodes: [],
    relationEdges: [],
    archiveLogs: [],
    cloudIds: {
      experiment: new Set(),
      timeline: new Set(),
      relation: new Set(),
      log: new Set(),
    },
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    getInitialSharedLogParam() || hasOpenLogDraftFlag() ? 'LOG' : 'HOME'
  );
  const [depthRatio, setDepthRatio] = useState<number>(0.04);
  const [crimsonRatio, setCrimsonRatio] = useState<number>(0);
  const [profileSide, setProfileSide] = useState<'image' | 'shadow' | null>(null);
  const [isChangyeonOpen, setIsChangyeonOpen] = useState(false);

  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isBgmEnabled, setIsBgmEnabled] = useState<boolean>(true);
  const [isBgmPlaying, setIsBgmPlaying] = useState<boolean>(false);
  const [isLogReaderOpen, setIsLogReaderOpen] = useState<boolean>(() =>
    Boolean(getInitialSharedLogParam())
  );

  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [addModalMode, setAddModalMode] = useState<AdminAddMode | null>(null);
  const [showLogEditor, setShowLogEditor] = useState<boolean>(() => hasOpenLogDraftFlag());
  const [editingLog, setEditingLog] = useState<LogEntry | null>(null);
  const [editingLogMedia, setEditingLogMedia] = useState<Record<string, string>>({});
  const [logMediaRefreshKey, setLogMediaRefreshKey] = useState<number>(0);
  const [editingTimelineEvent, setEditingTimelineEvent] = useState<TimelineEvent | null>(null);
  const [editingRelationNode, setEditingRelationNode] = useState<RelationNode | null>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user && hasPasscodeSession()) {
        const ok = await verifyIsAuthorizedAdmin(user);
        setIsAdmin(ok);
        if (ok && hasOpenLogDraftFlag()) {
          setActiveTab('LOG');
          setShowLogEditor(true);
        }
      } else {
        setIsAdmin(false);
      }
    });

    const unsubscribeCloud = subscribeCloudArchive(
      (delta) => {
        setCloudDelta(delta);
      },
      (err) => {
        console.error('Archive cloud sync error:', err.message);
      }
    );

    return () => {
      unsubscribeAuth();
      unsubscribeCloud();
    };
  }, []);

  const defaultTimelineIdSet = useMemo(
    () => new Set(baseData.timeline.map((t) => t.id)),
    [baseData.timeline]
  );

  const defaultRelationIdSet = useMemo(
    () => new Set(baseData.relationNodes.map((n) => n.id)),
    [baseData.relationNodes]
  );

  const customCloudRelationIds = useMemo(() => {
    const ids = new Set<string>();
    cloudDelta.cloudIds.relation.forEach((id) => {
      if (!defaultRelationIdSet.has(id)) {
        ids.add(id);
      }
    });
    return ids;
  }, [cloudDelta.cloudIds.relation, defaultRelationIdSet]);

  const mergedArchiveData: ArchiveStore = useMemo(() => {
    const cloudTimelineById = new Map(cloudDelta.timelineEvents.map((t) => [t.id, t]));
    const overriddenDefaults = baseData.timeline
      .filter((t) => !cloudDelta.deletedTimelineIds.has(t.id))
      .map((t) => {
        const cloud = cloudTimelineById.get(t.id);
        if (!cloud) return t;
        const isRemovedGeneratedImg =
          !!cloud.imageUrl &&
          (cloud.imageUrl.includes('sapphire_pendant_') ||
            cloud.imageUrl.includes('longsword_siheon_') ||
            cloud.imageUrl.includes('ribbon_hairpin_seoa_') ||
            cloud.imageUrl.includes('children_holding_hands_'));
        return {
          ...cloud,
          title:
            t.id === 'tl-3314-3' && cloud.title === '정은채와의 첫만남'
              ? t.title
              : cloud.title,
          imageUrl: !cloud.imageUrl || isRemovedGeneratedImg ? t.imageUrl : cloud.imageUrl,
        };
      });
    const customCloudTimeline = cloudDelta.timelineEvents
      .filter((t) => !defaultTimelineIdSet.has(t.id))
      .map((t) => ({
        ...t,
        imageUrl: t.imageUrl || undefined,
      }));
    const mergedTimeline = [...overriddenDefaults, ...customCloudTimeline].sort(
      (a, b) => a.depthMeters - b.depthMeters
    );
    const idx3321Lab = mergedTimeline.findIndex(
      (t) => t.depthMeters === 3321 && t.title.includes('비밀 연구소')
    );
    const idx3321Minjeong = mergedTimeline.findIndex(
      (t) => t.depthMeters === 3321 && t.title.includes('김민정')
    );
    if (idx3321Lab !== -1 && idx3321Minjeong !== -1 && idx3321Lab < idx3321Minjeong) {
      const temp = mergedTimeline[idx3321Lab];
      mergedTimeline[idx3321Lab] = mergedTimeline[idx3321Minjeong];
      mergedTimeline[idx3321Minjeong] = temp;
    }
    const mergedExperimentLogs = [
      ...(baseData.profile.shadow.experimentLogs || []),
      ...cloudDelta.experimentLogs,
    ];

    const cloudRelationById = new Map(cloudDelta.relationNodes.map((n) => [n.id, n]));
    const overriddenRelationDefaults = baseData.relationNodes.map((n) => {
      const cloud = cloudRelationById.get(n.id);
      if (!cloud) return n;
      return {
        ...n,
        ...cloud,
        name: n.id === 'rel-eunchae' && cloud.name === '정은채' ? n.name : cloud.name,
        nameEn:
          n.id === 'rel-eunchae' && cloud.nameEn === 'Jung Eun-chae' ? n.nameEn : cloud.nameEn,
        birth:
          (n.id === 'rel-kim' && cloud.birth === '3295년 10월 27일') ||
          (n.id === 'rel-siheon' && cloud.birth === '3296년') ||
          (n.id === 'rel-seoa' && cloud.birth === '3299년') ||
          ((!cloud.birth || cloud.birth === '미상') && n.birth && n.birth !== '미상')
            ? n.birth
            : cloud.birth !== undefined
              ? cloud.birth
              : n.birth,
        affiliation:
          (n.id === 'rel-father' && cloud.affiliation === '무소속') ||
          (n.id === 'rel-mother' && cloud.affiliation === '무소속') ||
          (n.id === 'rel-seoa' && cloud.affiliation === '무소속') ||
          (n.id === 'rel-siheon' && cloud.affiliation === '창연') ||
          (n.id === 'rel-hyunbin' && cloud.affiliation === '창연 · 총령') ||
          (n.id === 'rel-sungil' && cloud.affiliation === '창연 · 교무총관') ||
          (n.id === 'rel-eunchae' && cloud.affiliation === '창연 · 청안') ||
          (n.id === 'rel-dongho' && cloud.affiliation === '창연 · 전위') ||
          (n.id === 'rel-minjeong' && cloud.affiliation === '창연 · 청안') ||
          ((!cloud.affiliation || cloud.affiliation === '미상') &&
            n.affiliation &&
            n.affiliation !== '미상')
            ? n.affiliation
            : cloud.affiliation,
        relationToKim:
          (n.id === 'rel-father' && cloud.relationToKim === '아버지 (불화)') ||
          (n.id === 'rel-hyunbin' &&
            (cloud.relationToKim === '직장상사' ||
              cloud.relationToKim === '친남동생과 엮여있는 직장상사')) ||
          (n.id === 'rel-eunchae' && cloud.relationToKim === '직장상사') ||
          (n.id === 'rel-minjeong' && cloud.relationToKim === '청안 선후배') ||
          (n.id === 'rel-siheon' &&
            (cloud.relationToKim === '형제' || cloud.relationToKim === '친남동생 (차남)')) ||
          (n.id === 'rel-seoa' &&
            (cloud.relationToKim === '친여동생 (막내딸)' ||
              cloud.relationToKim === '친여동생(막내딸)')) ||
          ((n.id === 'rel-seongwu' || n.id === 'rel-minhyun') &&
            cloud.relationToKim === '소꿉친구')
            ? n.relationToKim
            : cloud.relationToKim,
        stance:
          (n.id === 'rel-father' && cloud.stance === 'cooperative') ||
          (n.id === 'rel-hyunbin' && cloud.stance === 'neutral') ||
          (n.id === 'rel-dongho' && cloud.stance === 'cooperative') ||
          ((n.id === 'rel-seongwu' || n.id === 'rel-minhyun') && cloud.stance === 'neutral')
            ? n.stance
            : cloud.stance,
        description:
          (cloud.description?.includes('[세부 관계 설정 기록 예정]') &&
            !n.description.includes('[세부 관계 설정 기록 예정]')) ||
          (n.id === 'rel-father' &&
            (cloud.description ===
              '김우석의 아버지이자 교육자. 3315년 도생 후 실종되었다.\n\n[세부 관계 설정 기록 예정]' ||
              cloud.description ===
                '김우석의 아버지이자 교육자. 유일하게 김우석과 사이가 좋지 않았던 인물로, 3315년 도생 후 실종되었다.\n\n[세부 관계 설정 기록 예정]')) ||
          (n.id === 'rel-dongho' &&
            cloud.description ===
              '3301년, 7세 때 처음 만난 소꿉친구. 김우석, 옹성우, 황민현과 함께 어린 시절을 보낸 넷 중 한 명으로 현재 창연의 전위로 활동하고 있다.\n\n[세부 관계 설정 기록 예정]') ||
          (n.id === 'rel-seongwu' &&
            cloud.description ===
              '김우석, 강동호, 황민현과 함께 어린 시절을 보낸 넷 중 한 명인 소꿉친구.\n\n[세부 관계 설정 기록 예정]') ||
          (n.id === 'rel-minhyun' &&
            cloud.description ===
              '김우석, 강동호, 옹성우와 함께 어린 시절을 보낸 넷 중 한 명인 소꿉친구.\n\n[세부 관계 설정 기록 예정]') ||
          (n.id === 'rel-minjeong' &&
            cloud.description ===
              '창연 청안 소속의 직속 선후배 사이. 겉으로는 업무와 훈련 평가를 함께 수행하는 평범한 동료 관계처럼 보인다.')
            ? n.description
            : cloud.description,
        occupation:
          (n.id === 'rel-mother' && cloud.occupation === '교육자') ||
          ((!cloud.occupation || cloud.occupation === '미상') &&
            n.occupation &&
            n.occupation !== '미상')
            ? n.occupation
            : cloud.occupation !== undefined
              ? cloud.occupation
              : n.occupation,
        imageUrl: cloud.imageUrl ? cloud.imageUrl : n.imageUrl,
        innerThought:
          (!cloud.innerThought?.trim() && n.innerThought) ||
          (n.id === 'rel-father' &&
            cloud.innerThought ===
              '장남인 김우석에게 걸었던 기대가 컸던 탓인지 김우석이 어릴 때부터 혹독한 엘리트 교육을 받게 했다. 자신이 원하는 수준까지 따라오지 못해 폭언까지 하였기 때문에 끝까지 서먹한 사이가 되었지만, 김우석의 마음 한편에는 여전히 미워하면서도 존경하는 마음이 일부 남아 있다.') ||
          (n.id === 'rel-minjeong' &&
            cloud.innerThought ===
              '실제로는 김우석의 비밀 연구소 협력자. 양지에서는 철저히 직속 선후배 관계로 위장한 채, 비밀 연구소의 계획을 함께 이어가고 있다.')
            ? n.innerThought
            : cloud.innerThought !== undefined
              ? cloud.innerThought
              : n.innerThought,
        innerThoughtLocked:
          !cloud.innerThought?.trim() && n.innerThought
            ? n.innerThoughtLocked
            : cloud.innerThoughtLocked !== undefined
              ? cloud.innerThoughtLocked
              : n.innerThoughtLocked,
        innerThoughtPasscode:
          (!cloud.innerThought?.trim() && n.innerThought) ||
          (n.id === 'rel-minjeong' && cloud.innerThoughtPasscode === '3321')
            ? n.innerThoughtPasscode
            : cloud.innerThoughtPasscode !== undefined
              ? cloud.innerThoughtPasscode
              : n.innerThoughtPasscode,
        relatedLogIds:
          cloud.relatedLogIds !== undefined ? cloud.relatedLogIds : n.relatedLogIds,
        x: n.x,
        y: n.y,
        isKim: n.isKim,
      };
    });
    const customCloudRelationNodes = cloudDelta.relationNodes.filter(
      (n) => !defaultRelationIdSet.has(n.id)
    );
    const mergedRelationNodes = [...overriddenRelationDefaults, ...customCloudRelationNodes];
    const customCloudRelationEdges = cloudDelta.relationEdges.filter(
      (e) => !defaultRelationIdSet.has(e.target)
    );
    const mergedRelationEdges = [...baseData.relationEdges, ...customCloudRelationEdges];
    const mergedLogs = [...cloudDelta.archiveLogs, ...baseData.logs];

    return {
      ...baseData,
      profile: {
        ...baseData.profile,
        shadow: {
          ...baseData.profile.shadow,
          experimentLogs: mergedExperimentLogs,
        },
      },
      timeline: mergedTimeline,
      relationNodes: mergedRelationNodes,
      relationEdges: mergedRelationEdges,
      logs: mergedLogs,
    };
  }, [baseData, cloudDelta, defaultTimelineIdSet, defaultRelationIdSet]);

  const shouldPlayBgm = !isLoading && isBgmEnabled && !isLogReaderOpen;

  const tryPlayBgm = useCallback(() => {
    const audio = bgmAudioRef.current;
    if (!audio) return;
    audio.volume = SITE_BGM_VOLUME;
    if (!audio.paused) {
      setIsBgmPlaying(true);
      return;
    }
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsBgmPlaying(true);
        })
        .catch(() => {
          setIsBgmPlaying(false);
        });
    }
  }, []);

  // Sync actual <audio> playback state with reactive controls
  useEffect(() => {
    const audio = bgmAudioRef.current;
    if (!audio) return;
    const handlePlay = () => setIsBgmPlaying(true);
    const handlePause = () => setIsBgmPlaying(false);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, []);

  // Play when site is ready & BGM is enabled; automatically pause whenever reading a 기록실 article
  useEffect(() => {
    const audio = bgmAudioRef.current;
    if (!audio) return;
    if (shouldPlayBgm) {
      tryPlayBgm();
    } else {
      audio.pause();
    }
  }, [shouldPlayBgm, tryPlayBgm]);

  // If browser autoplay policy blocked automatic playback, start smoothly on first user interaction
  useEffect(() => {
    if (!shouldPlayBgm || isBgmPlaying) return;
    const handleFirstInteraction = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-bgm-toggle="true"]')) return;
      tryPlayBgm();
    };
    window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
    window.addEventListener('keydown', handleFirstInteraction);
    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, [shouldPlayBgm, isBgmPlaying, tryPlayBgm]);

  const handleLoadingTapUnlock = useCallback(() => {
    if (isBgmEnabled && !isLogReaderOpen) {
      tryPlayBgm();
    }
  }, [isBgmEnabled, isLogReaderOpen, tryPlayBgm]);

  const handleToggleBgm = useCallback(() => {
    const audio = bgmAudioRef.current;
    if (isBgmPlaying) {
      setIsBgmEnabled(false);
      audio?.pause();
    } else {
      setIsBgmEnabled(true);
      if (!isLogReaderOpen) {
        tryPlayBgm();
      }
    }
  }, [isBgmPlaying, isLogReaderOpen, tryPlayBgm]);

  const handleLoaded = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (tab !== 'TIMELINE') {
      setDepthRatio(0.04);
      setCrimsonRatio(0);
    }
    if (tab !== 'PROFILE') {
      setProfileSide(null);
      setIsChangyeonOpen(false);
    }
  }, []);

  const isShadowAbyss = activeTab === 'PROFILE' && profileSide === 'shadow';
  const isChangyeonDeepBlue = activeTab === 'PROFILE' && profileSide === 'image' && isChangyeonOpen;
  const isRelationNightSky = activeTab === 'RELATION';

  const handleAdminLoginSuccess = () => {
    setIsAdmin(true);
    try {
      window.sessionStorage?.setItem(ADMIN_SESSION_KEY, '1');
      window.localStorage?.setItem(ADMIN_SESSION_KEY, '1');
    } catch {}
  };

  const handleAdminLogout = async () => {
    setIsAdmin(false);
    setAddModalMode(null);
    setShowLogEditor(false);
    try {
      window.sessionStorage?.removeItem(ADMIN_SESSION_KEY);
      window.localStorage?.removeItem(ADMIN_SESSION_KEY);
      await signOut(auth);
    } catch {}
  };

  const handleAddExperimentLog = async (entry: ExperimentLogEntry) => {
    await createExperimentLogInCloud(entry);
  };

  const handleDeleteExperimentLog = async (id: string) => {
    await deleteExperimentLogInCloud(id);
  };

  const handleSaveTimelineEvent = async (event: TimelineEvent) => {
    const existsInCloud = cloudDelta.cloudIds.timeline.has(event.id);
    await saveTimelineEventInCloud(event, existsInCloud);
  };

  const handleUpdateTimelineEventLogs = async (event: TimelineEvent, relatedLogIds: string[]) => {
    const existsInCloud = cloudDelta.cloudIds.timeline.has(event.id);
    await saveTimelineEventInCloud({ ...event, relatedLogIds }, existsInCloud);
  };

  const handleDeleteTimelineEvent = async (id: string) => {
    const isDefaultEntry = defaultTimelineIdSet.has(id);
    const existsInCloud = cloudDelta.cloudIds.timeline.has(id);
    await deleteTimelineEventInCloud(id, isDefaultEntry, existsInCloud);
  };

  const handleSaveRelation = async (node: RelationNode, edge: RelationEdge) => {
    const existsInCloud = cloudDelta.cloudIds.relation.has(node.id);
    await saveRelationInCloud(node, edge, existsInCloud);
  };

  const handleUpdateRelationLogs = async (node: RelationNode, relatedLogIds: string[]) => {
    const linkedEdge = mergedArchiveData.relationEdges.find((e) => e.target === node.id) || {
      id: `edge-${node.id}`,
      source: 'rel-kim',
      target: node.id,
      label: (node.relationToKim?.trim() || '연계').slice(0, 60),
      type: 'solid' as const,
    };
    const existsInCloud = cloudDelta.cloudIds.relation.has(node.id);
    await saveRelationInCloud({ ...node, relatedLogIds }, linkedEdge, existsInCloud);
  };

  const handleOpenLogFromRelation = useCallback((logId: string) => {
    setInitialSharedLogParam(logId);
    setActiveTab('LOG');
    setDepthRatio(0.04);
    setCrimsonRatio(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleDeleteRelationNode = async (nodeId: string) => {
    await deleteRelationInCloud(nodeId);
  };

  const handleAddLog = async (
    log: LogEntry,
    mediaMap: Record<string, { dataUrl: string; mimeType: string }> = {}
  ) => {
    await createArchiveLogInCloud(log, mediaMap);
    setLogMediaRefreshKey((k) => k + 1);
  };

  const handleUpdateLog = async (
    log: LogEntry,
    newMediaMap: Record<string, { dataUrl: string; mimeType: string }> = {}
  ) => {
    await updateArchiveLogInCloud(log, newMediaMap);
    setLogMediaRefreshKey((k) => k + 1);
  };

  const handleDeleteLog = async (id: string) => {
    await deleteArchiveLogInCloud(id);
  };

  const handleUpdateQnaUrl = (newUrl: string) => {
    const updated: ArchiveStore = {
      ...baseData,
      qna: {
        ...baseData.qna,
        boardUrl: newUrl,
      },
    };
    setBaseData(updated);
    saveArchiveData(updated);
  };

  return (
    <div
      className={`min-h-screen text-[#0b2d4d] relative selection:bg-sky-300/40 selection:text-sky-950 transition-colors duration-700 ${
        isRelationNightSky
          ? 'bg-[#030917]'
          : isShadowAbyss
            ? 'bg-[#030b17]'
            : isChangyeonDeepBlue
              ? 'bg-[#0a3066]'
              : 'bg-[#0e7bc4]'
      }`}
    >
      {/* Site-wide ambient BGM (auto-pauses when reading 기록실 articles) */}
      <audio ref={bgmAudioRef} src={SITE_BGM_URL} loop preload="auto" playsInline />

      {/* 1. Loading Screen (5s smooth progress, tap to bypass) */}
      {isLoading && (
        <LoadingScreen onLoaded={handleLoaded} onTapUnlock={handleLoadingTapUnlock} />
      )}

      {/* 2. Interactive Bright Ocean Background / Deep Blue Changyeon / Deep Shadow Abyss / Starry Night Sky */}
      <WaterBackground
        depthRatio={activeTab === 'TIMELINE' ? depthRatio : isShadowAbyss ? 1 : 0.04}
        crimsonRatio={activeTab === 'TIMELINE' ? crimsonRatio : 0}
        isShadowAbyss={isShadowAbyss}
        isDeepBlue={isChangyeonDeepBlue}
        isNightSky={isRelationNightSky}
      />

      {/* 3. Navigation (Desktop Top Bar + Mobile Top Bar) */}
      <Navigation
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isAbyssal={isShadowAbyss || isRelationNightSky}
        isAdmin={isAdmin}
        showBgmToggle={!isLoading}
        isBgmPlaying={isBgmPlaying}
        onToggleBgm={handleToggleBgm}
        onOpenLogin={() => setShowLoginModal(true)}
        onLogout={handleAdminLogout}
      />

      {/* 4. Main Scrollable Content Area */}
      <main className="relative z-10 pt-14 md:pt-20 min-h-screen">
        {activeTab === 'HOME' && (
          <HomeView
            data={mergedArchiveData}
            onSelectTab={handleSelectTab}
          />
        )}

        {activeTab === 'PROFILE' && (
          <ProfileView
            profile={mergedArchiveData.profile}
            onSideChange={setProfileSide}
            onChangyeonToggle={setIsChangyeonOpen}
            isAdmin={isAdmin}
            onAddExperimentLog={() => setAddModalMode('experiment')}
            onDeleteExperimentLog={handleDeleteExperimentLog}
          />
        )}

        {activeTab === 'TIMELINE' && (
          <TimelineView
            timeline={mergedArchiveData.timeline}
            logs={mergedArchiveData.logs}
            onDepthChange={(ratio) => setDepthRatio(ratio)}
            onCrimsonChange={(ratio) => setCrimsonRatio(ratio)}
            isAdmin={isAdmin}
            onAddEvent={() => {
              setEditingTimelineEvent(null);
              setAddModalMode('timeline');
            }}
            onEditEvent={(event) => {
              setEditingTimelineEvent(event);
              setAddModalMode('timeline');
            }}
            onDeleteEvent={handleDeleteTimelineEvent}
            onOpenLog={handleOpenLogFromRelation}
            onUpdateEventLogs={handleUpdateTimelineEventLogs}
          />
        )}

        {activeTab === 'RELATION' && (
          <RelationView
            nodes={mergedArchiveData.relationNodes}
            edges={mergedArchiveData.relationEdges}
            logs={mergedArchiveData.logs}
            isAdmin={isAdmin}
            deletableIds={customCloudRelationIds}
            onAddRelation={() => {
              setEditingRelationNode(null);
              setAddModalMode('relation');
            }}
            onEditRelation={(node) => {
              setEditingRelationNode(node);
              setAddModalMode('relation');
            }}
            onDeleteRelation={handleDeleteRelationNode}
            onOpenLog={handleOpenLogFromRelation}
            onUpdateRelatedLogs={handleUpdateRelationLogs}
          />
        )}

        {activeTab === 'LOG' && (
          <LogView
            logs={mergedArchiveData.logs}
            isAdmin={isAdmin}
            deletableIds={cloudDelta.cloudIds.log}
            mediaRefreshKey={logMediaRefreshKey}
            initialSharedLogParam={initialSharedLogParam}
            onClearSharedLogParam={() => setInitialSharedLogParam(null)}
            onReaderOpenChange={setIsLogReaderOpen}
            onAddLog={() => {
              setEditingLog(null);
              setEditingLogMedia({});
              setShowLogEditor(true);
            }}
            onEditLog={(log, resolvedMedia) => {
              setEditingLog(log);
              setEditingLogMedia(resolvedMedia);
              setShowLogEditor(true);
            }}
            onDeleteLog={handleDeleteLog}
          />
        )}

        {activeTab === 'QNA' && (
          <QnAView
            qna={mergedArchiveData.qna}
            onUpdateUrl={handleUpdateQnaUrl}
          />
        )}
      </main>

      {/* Admin Modals */}
      <AdminLoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={handleAdminLoginSuccess}
      />

      <AdminAddModal
        mode={addModalMode}
        editingTimelineEvent={editingTimelineEvent}
        editingRelationNode={editingRelationNode}
        existingNodes={mergedArchiveData.relationNodes}
        existingEdges={mergedArchiveData.relationEdges}
        existingLogs={mergedArchiveData.logs}
        nextLogIndex={mergedArchiveData.logs.length + 1}
        onClose={() => {
          setAddModalMode(null);
          setEditingTimelineEvent(null);
          setEditingRelationNode(null);
        }}
        onAddExperimentLog={handleAddExperimentLog}
        onSaveTimelineEvent={handleSaveTimelineEvent}
        onSaveRelation={handleSaveRelation}
        onAddLog={handleAddLog}
      />

      <LogEditorModal
        isOpen={showLogEditor && isAdmin}
        existingLogs={mergedArchiveData.logs}
        editingLog={editingLog}
        initialMediaMap={editingLogMedia}
        onClose={() => {
          setShowLogEditor(false);
          setEditingLog(null);
          setEditingLogMedia({});
        }}
        onSubmitLog={handleAddLog}
        onUpdateLog={handleUpdateLog}
      />
    </div>
  );
}
