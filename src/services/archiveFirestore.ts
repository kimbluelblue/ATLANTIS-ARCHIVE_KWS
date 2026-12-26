import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Timestamp,
  getDoc,
  getDocs,
  limit,
} from 'firebase/firestore';
import { db, auth, ADMIN_EMAIL, OperationType, handleFirestoreError } from '../firebase';
import {
  ExperimentLogEntry,
  TimelineEvent,
  RelationNode,
  RelationEdge,
  LogEntry,
} from '../types/archive';
import { User } from 'firebase/auth';

export interface CloudArchiveDelta {
  experimentLogs: ExperimentLogEntry[];
  timelineEvents: TimelineEvent[];
  deletedTimelineIds: Set<string>;
  relationNodes: RelationNode[];
  relationEdges: RelationEdge[];
  archiveLogs: LogEntry[];
  cloudIds: {
    experiment: Set<string>;
    timeline: Set<string>;
    relation: Set<string>;
    log: Set<string>;
  };
}

function getCreatedMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  return 0;
}

export async function verifyIsAuthorizedAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === ADMIN_EMAIL) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export function subscribeCloudArchive(
  onUpdate: (delta: CloudArchiveDelta) => void,
  onError?: (err: Error) => void
): () => void {
  const state: CloudArchiveDelta = {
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
  };

  const emit = () => {
    onUpdate({
      ...state,
      deletedTimelineIds: new Set(state.deletedTimelineIds),
      cloudIds: {
        experiment: new Set(state.cloudIds.experiment),
        timeline: new Set(state.cloudIds.timeline),
        relation: new Set(state.cloudIds.relation),
        log: new Set(state.cloudIds.log),
      },
    });
  };

  const handleListenerError = (path: string, error: unknown) => {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch (wrapped) {
      if (onError && wrapped instanceof Error) {
        onError(wrapped);
      }
    }
  };

  const unsubExperiment = onSnapshot(
    query(collection(db, 'experimentLogs'), where('visibility', '==', 'public'), limit(200)),
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ data: d.data(), ms: getCreatedMillis(d.data().createdAt) }))
        .sort((a, b) => a.ms - b.ms)
        .map(({ data }) => ({
          id: String(data.id),
          title: String(data.title),
          date: String(data.date),
          author: data.author ? String(data.author) : '김우석',
          content: String(data.content),
        }));
      state.experimentLogs = items;
      state.cloudIds.experiment = new Set(items.map((i) => i.id));
      emit();
    },
    (error) => handleListenerError('experimentLogs', error)
  );

  const unsubTimeline = onSnapshot(
    query(
      collection(db, 'timelineEvents'),
      where('visibility', 'in', ['public', 'deleted']),
      limit(200)
    ),
    (snapshot) => {
      const items: TimelineEvent[] = [];
      const deletedIds = new Set<string>();
      const existingCloudIds = new Set<string>();

      snapshot.docs
        .map((d) => ({ data: d.data(), ms: getCreatedMillis(d.data().createdAt) }))
        .sort((a, b) => a.ms - b.ms)
        .forEach(({ data }) => {
          const id = String(data.id);
          existingCloudIds.add(id);
          if (data.visibility === 'deleted') {
            deletedIds.add(id);
            return;
          }
          items.push({
            id,
            depthMeters: Number(data.depthMeters) || 0,
            zoneName: String(data.zoneName),
            period: String(data.period),
            dateIdentifier: String(data.dateIdentifier),
            title: String(data.title),
            summary: String(data.summary || ''),
            details: String(data.details || ''),
            imageUrl:
              typeof data.imageUrl === 'string'
                ? data.imageUrl.trim()
                : undefined,
            relatedLogIds: Array.isArray(data.relatedLogIds)
              ? data.relatedLogIds.map(String).filter(Boolean).slice(0, 30)
              : undefined,
            isMilestone: Boolean(data.isMilestone),
          });
        });

      state.timelineEvents = items;
      state.deletedTimelineIds = deletedIds;
      state.cloudIds.timeline = existingCloudIds;
      emit();
    },
    (error) => handleListenerError('timelineEvents', error)
  );

  const unsubRelation = onSnapshot(
    query(collection(db, 'relationEntries'), where('visibility', '==', 'public'), limit(200)),
    (snapshot) => {
      const nodes: RelationNode[] = [];
      const edges: RelationEdge[] = [];
      snapshot.docs
        .map((d) => ({ data: d.data(), ms: getCreatedMillis(d.data().createdAt) }))
        .sort((a, b) => a.ms - b.ms)
        .forEach(({ data }) => {
          const nodeId = String(data.id);
          nodes.push({
            id: nodeId,
            name: String(data.name),
            nameEn: data.nameEn ? String(data.nameEn) : undefined,
            birth: typeof data.birth === 'string' ? data.birth : undefined,
            role: String(data.role),
            occupation: typeof data.occupation === 'string' ? data.occupation : undefined,
            relationToKim: String(data.relationToKim),
            affiliation: String(data.affiliation),
            stance: (data.stance as RelationNode['stance']) || 'neutral',
            description: String(data.description),
            innerThought: typeof data.innerThought === 'string' ? data.innerThought : undefined,
            innerThoughtLocked:
              typeof data.innerThoughtLocked === 'boolean' ? data.innerThoughtLocked : undefined,
            innerThoughtPasscode:
              typeof data.innerThoughtPasscode === 'string' ? data.innerThoughtPasscode : undefined,
            imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl.trim() : undefined,
            relatedLogIds: Array.isArray(data.relatedLogIds)
              ? data.relatedLogIds.map(String).filter(Boolean).slice(0, 30)
              : undefined,
            x: Number(data.x) || 50,
            y: Number(data.y) || 50,
            isKim: nodeId === 'rel-kim',
          });
          edges.push({
            id: `edge-${nodeId}`,
            source: String(data.edgeSource || 'rel-kim'),
            target: nodeId,
            label: String(data.edgeLabel || '연계'),
            type: (data.edgeType as RelationEdge['type']) || 'solid',
          });
        });
      state.relationNodes = nodes;
      state.relationEdges = edges;
      state.cloudIds.relation = new Set(nodes.map((n) => n.id));
      emit();
    },
    (error) => handleListenerError('relationEntries', error)
  );

  const unsubLogs = onSnapshot(
    query(collection(db, 'archiveLogs'), where('visibility', '==', 'public'), limit(200)),
    (snapshot) => {
      const items: LogEntry[] = snapshot.docs
        .map((d) => ({ data: d.data(), ms: getCreatedMillis(d.data().createdAt) }))
        .sort((a, b) => b.ms - a.ms)
        .map(({ data }) => ({
          id: String(data.id),
          code: String(data.code),
          title: String(data.title),
          subtitle: typeof data.subtitle === 'string' && data.subtitle.trim() ? data.subtitle : undefined,
          date: String(data.date),
          dateSortKey: typeof data.dateSortKey === 'number' ? data.dateSortKey : undefined,
          category:
            data.category === '인물 비망록'
              ? '인물 비망록'
              : data.category === '3325'
                ? '3325'
                : '자서전',
          classification: (data.classification as LogEntry['classification']) || 'ARCHIVAL',
          preview: String(data.preview),
          content: Array.isArray(data.content) ? data.content.map(String) : [''],
          blocks: Array.isArray(data.blocks) ? data.blocks : undefined,
          youtubeUrl:
            typeof data.youtubeUrl === 'string' && data.youtubeUrl.trim()
              ? data.youtubeUrl.trim()
              : undefined,
          depthRecorded: data.depthRecorded ? String(data.depthRecorded) : undefined,
          author: data.author ? String(data.author) : '김우석',
        }));
      state.archiveLogs = items;
      state.cloudIds.log = new Set(items.map((i) => i.id));
      emit();
    },
    (error) => handleListenerError('archiveLogs', error)
  );

  return () => {
    unsubExperiment();
    unsubTimeline();
    unsubRelation();
    unsubLogs();
  };
}

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('관리자 Google 인증 세션이 만료되었습니다. 다시 로그인해 주세요.');
  }
  return uid;
}

export async function createExperimentLogInCloud(entry: ExperimentLogEntry): Promise<void> {
  const path = `experimentLogs/${entry.id}`;
  try {
    const uid = requireUid();
    await setDoc(doc(db, 'experimentLogs', entry.id), {
      id: entry.id,
      title: entry.title.slice(0, 200),
      date: entry.date.slice(0, 100),
      author: (entry.author || '김우석').slice(0, 80),
      content: entry.content.slice(0, 20000),
      visibility: 'public',
      authorUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteExperimentLogInCloud(id: string): Promise<void> {
  const path = `experimentLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'experimentLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTimelineEventInCloud(
  event: TimelineEvent,
  existsInCloud: boolean
): Promise<void> {
  const path = `timelineEvents/${event.id}`;
  const rawImage = typeof event.imageUrl === 'string' ? event.imageUrl.trim() : '';
  if (rawImage.length > 500000) {
    throw new Error('첨부 이미지 용량이 너무 큽니다. 더 작은 이미지를 선택해 주세요.');
  }
  const safeImageUrl =
    rawImage === '' ||
    /^https:\/\/[^\s]+$/.test(rawImage) ||
    /^\/(src\/)?assets\/[a-zA-Z0-9_/.-]+\.(jpg|jpeg|png|webp|gif)$/.test(rawImage) ||
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(rawImage)
      ? rawImage
      : '';

  const mutableFields = {
    depthMeters: Math.max(0, Math.min(20000, Number(event.depthMeters) || 0)),
    zoneName: event.zoneName.slice(0, 150),
    period: event.period.slice(0, 120),
    dateIdentifier: event.dateIdentifier.slice(0, 120),
    title: event.title.slice(0, 200),
    summary: event.summary.slice(0, 500),
    details: event.details.slice(0, 20000),
    imageUrl: safeImageUrl,
    relatedLogIds: Array.isArray(event.relatedLogIds)
      ? Array.from(
          new Set(
            event.relatedLogIds
              .map((id) => String(id).trim())
              .filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id))
          )
        ).slice(0, 30)
      : [],
    isMilestone: Boolean(event.isMilestone),
    visibility: 'public',
  };

  if (existsInCloud) {
    try {
      requireUid();
      await updateDoc(doc(db, 'timelineEvents', event.id), mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  try {
    const uid = requireUid();
    await setDoc(doc(db, 'timelineEvents', event.id), {
      id: event.id,
      ...mutableFields,
      authorUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTimelineEventInCloud(
  id: string,
  isDefaultEntry: boolean,
  existsInCloud: boolean
): Promise<void> {
  const path = `timelineEvents/${id}`;
  if (!isDefaultEntry) {
    try {
      await deleteDoc(doc(db, 'timelineEvents', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return;
  }

  if (existsInCloud) {
    try {
      requireUid();
      await updateDoc(doc(db, 'timelineEvents', id), {
        visibility: 'deleted',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  try {
    const uid = requireUid();
    await setDoc(doc(db, 'timelineEvents', id), {
      id,
      depthMeters: 3295,
      zoneName: 'deleted',
      period: 'deleted',
      dateIdentifier: 'deleted',
      title: 'deleted',
      summary: '',
      details: '',
      isMilestone: false,
      visibility: 'deleted',
      authorUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveRelationInCloud(
  node: RelationNode,
  edge: RelationEdge,
  existsInCloud: boolean
): Promise<void> {
  const path = `relationEntries/${node.id}`;
  const rawImage = typeof node.imageUrl === 'string' ? node.imageUrl.trim() : '';
  if (rawImage.length > 500000) {
    throw new Error('첨부 이미지 용량이 너무 큽니다. 더 작은 이미지를 선택해 주세요.');
  }
  const safeImageUrl =
    rawImage === '' ||
    /^https:\/\/[^\s]+$/.test(rawImage) ||
    /^\/(src\/)?assets\/[a-zA-Z0-9_/.-]+\.(jpg|jpeg|png|webp|gif)$/.test(rawImage) ||
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(rawImage)
      ? rawImage
      : '';

  const mutableFields = {
    name: (node.name.trim() || '인물').slice(0, 100),
    nameEn: (node.nameEn || '').trim().slice(0, 100),
    birth: (node.birth || '').trim().slice(0, 100),
    role: ((node.occupation || node.role || '').trim() || '관련 인물').slice(0, 120),
    occupation: (node.occupation || '').trim().slice(0, 120),
    imageUrl: safeImageUrl,
    relationToKim: (node.relationToKim.trim() || '관계 기록').slice(0, 150),
    affiliation: (node.affiliation.trim() || '미상').slice(0, 120),
    stance: node.stance,
    description: (node.description.trim() || '기록 예정').slice(0, 10000),
    innerThought: (node.innerThought || '').trim().slice(0, 10000),
    innerThoughtLocked: Boolean(node.innerThoughtLocked),
    innerThoughtPasscode: (node.innerThoughtPasscode || '').trim().slice(0, 30),
    relatedLogIds: Array.isArray(node.relatedLogIds)
      ? Array.from(
          new Set(
            node.relatedLogIds
              .map((id) => String(id).trim())
              .filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id))
          )
        ).slice(0, 30)
      : [],
    x: Math.max(0, Math.min(100, Number(node.x) || 50)),
    y: Math.max(0, Math.min(100, Number(node.y) || 50)),
    edgeSource: (edge.source.trim() || 'rel-kim').slice(0, 128),
    edgeLabel: (edge.label.trim() || '연계').slice(0, 60),
    edgeType: edge.type || 'solid',
  };

  if (existsInCloud) {
    try {
      requireUid();
      await updateDoc(doc(db, 'relationEntries', node.id), mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  try {
    const uid = requireUid();
    await setDoc(doc(db, 'relationEntries', node.id), {
      id: node.id,
      ...mutableFields,
      visibility: 'public',
      authorUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRelationInCloud(id: string): Promise<void> {
  const path = `relationEntries/${id}`;
  try {
    await deleteDoc(doc(db, 'relationEntries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const MEDIA_CHUNK_SIZE = 650000;

export async function loadArchiveLogMedia(logId: string): Promise<Record<string, string>> {
  const path = `archiveLogs/${logId}/media`;
  try {
    const q = query(
      collection(db, 'archiveLogs', logId, 'media'),
      where('visibility', '==', 'public'),
      where('logId', '==', logId),
      limit(500)
    );
    const snap = await getDocs(q);
    const grouped: Record<string, Array<{ chunkIndex: number; data: string }>> = {};

    snap.docs.forEach((d) => {
      const data = d.data();
      const groupId = String(data.mediaGroupId || data.id);
      if (!grouped[groupId]) grouped[groupId] = [];
      grouped[groupId].push({
        chunkIndex: Number(data.chunkIndex) || 0,
        data: String(data.data || ''),
      });
    });

    const resolved: Record<string, string> = {};
    Object.entries(grouped).forEach(([groupId, chunks]) => {
      chunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
      resolved[groupId] = chunks.map((c) => c.data).join('');
    });
    return resolved;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildSanitizedArchiveLogFields(log: LogEntry) {
  const safeContent = (log.content.length > 0 ? log.content : [log.preview || log.title])
    .slice(0, 50)
    .map((p) => (p.trim() || ' ').slice(0, 10000));

  const safeBlocks = Array.isArray(log.blocks)
    ? log.blocks.slice(0, 200).map((b) => {
        if (b.type === 'image') {
          const safeUrl =
            b.url && /^https:\/\/[^\s]+$/.test(b.url.trim()) ? b.url.trim().slice(0, 1000) : '';
          return {
            id: String(b.id).slice(0, 80),
            type: 'image' as const,
            mediaId: b.mediaId ? String(b.mediaId).slice(0, 128) : '',
            url: safeUrl,
            caption: (b.caption || '').slice(0, 300),
          };
        }
        return {
          id: String(b.id).slice(0, 80),
          type: 'text' as const,
          text: (b.text || '').slice(0, 20000),
          fontSize: b.fontSize || 'base',
        };
      })
    : [];

  const fields: Record<string, unknown> = {
    code: log.code.slice(0, 60),
    title: log.title.slice(0, 200),
    subtitle: (log.subtitle || '').slice(0, 200),
    date: log.date.slice(0, 100),
    dateSortKey: typeof log.dateSortKey === 'number' ? log.dateSortKey : 0,
    category: log.category,
    classification: log.classification || 'ARCHIVAL',
    preview: (log.preview || log.title).slice(0, 300),
    content: safeContent,
    blocks: safeBlocks,
    youtubeUrl: (log.youtubeUrl || '').slice(0, 300),
    author: (log.author || '김우석').slice(0, 80),
  };
  if (log.depthRecorded) {
    fields.depthRecorded = log.depthRecorded.slice(0, 60);
  }
  return { fields, safeBlocks };
}

async function uploadArchiveLogMediaMap(
  logId: string,
  uid: string,
  mediaMap: Record<string, { dataUrl: string; mimeType: string }>
): Promise<void> {
  const mediaEntries = Object.entries(mediaMap);
  for (const [mediaGroupId, { dataUrl, mimeType }] of mediaEntries) {
    const normalizedMime = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
      mimeType
    )
      ? mimeType
      : 'image/jpeg';

    const totalChunks = Math.max(1, Math.ceil(dataUrl.length / MEDIA_CHUNK_SIZE));
    if (totalChunks > 50) {
      throw new Error('첨부한 GIF 용량이 너무 큽니다. 더 작은 파일을 선택해 주세요.');
    }

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const chunkData = dataUrl.slice(
        chunkIndex * MEDIA_CHUNK_SIZE,
        (chunkIndex + 1) * MEDIA_CHUNK_SIZE
      );
      const mediaDocId = `${mediaGroupId}_c${chunkIndex}`;
      await setDoc(doc(db, 'archiveLogs', logId, 'media', mediaDocId), {
        id: mediaDocId,
        logId,
        mediaGroupId,
        chunkIndex,
        totalChunks,
        mimeType: normalizedMime,
        data: chunkData,
        visibility: 'public',
        authorUid: uid,
        createdAt: serverTimestamp(),
      });
    }
  }
}

export async function createArchiveLogInCloud(
  log: LogEntry,
  mediaMap: Record<string, { dataUrl: string; mimeType: string }> = {}
): Promise<void> {
  const path = `archiveLogs/${log.id}`;
  try {
    const uid = requireUid();
    const { fields } = buildSanitizedArchiveLogFields(log);

    await setDoc(doc(db, 'archiveLogs', log.id), {
      id: log.id,
      ...fields,
      visibility: 'public',
      authorUid: uid,
      createdAt: serverTimestamp(),
    });

    await uploadArchiveLogMediaMap(log.id, uid, mediaMap);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateArchiveLogInCloud(
  log: LogEntry,
  newMediaMap: Record<string, { dataUrl: string; mimeType: string }> = {}
): Promise<void> {
  const path = `archiveLogs/${log.id}`;
  try {
    const uid = requireUid();
    const { fields, safeBlocks } = buildSanitizedArchiveLogFields(log);

    // 1. Upload any newly added or replaced photos/GIFs first so they're ready immediately
    await uploadArchiveLogMediaMap(log.id, uid, newMediaMap);

    // 2. Update the parent log document
    await updateDoc(doc(db, 'archiveLogs', log.id), fields);

    // 3. Best-effort cleanup of orphaned media chunks no longer referenced by any block
    try {
      const activeMediaIds = new Set(
        safeBlocks
          .filter((b) => b.type === 'image' && b.mediaId)
          .map((b) => String(b.mediaId))
      );
      const mediaSnap = await getDocs(
        query(
          collection(db, 'archiveLogs', log.id, 'media'),
          where('visibility', '==', 'public'),
          where('logId', '==', log.id),
          limit(500)
        )
      );
      for (const mDoc of mediaSnap.docs) {
        const groupId = String(mDoc.data().mediaGroupId || mDoc.id);
        if (!activeMediaIds.has(groupId)) {
          await deleteDoc(doc(db, 'archiveLogs', log.id, 'media', mDoc.id));
        }
      }
    } catch {
      // Non-critical cleanup
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteArchiveLogInCloud(id: string): Promise<void> {
  const path = `archiveLogs/${id}`;
  try {
    // Delete any attached media documents in subcollection first
    try {
      const mediaSnap = await getDocs(
        query(
          collection(db, 'archiveLogs', id, 'media'),
          where('visibility', '==', 'public'),
          where('logId', '==', id)
        )
      );
      for (const mDoc of mediaSnap.docs) {
        await deleteDoc(doc(db, 'archiveLogs', id, 'media', mDoc.id));
      }
    } catch {
      // Proceed to delete parent log even if no media exists
    }
    await deleteDoc(doc(db, 'archiveLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
