import { ArchiveStore } from '../types/archive';
import { DEFAULT_ARCHIVE_DATA } from '../data/archiveData';

const STORAGE_KEY = 'atlantis_archive_kim_wooseok_v1';

function getStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch (e) {
    // Storage access blocked by iframe policy
  }
  return null;
}

function pickValue(saved: string | undefined, fallback: string): string {
  if (!saved) return fallback;
  const trimmed = saved.trim();
  const placeholderRegex = /^\[[^\[\]]+\]$/;
  const isSavedPlaceholder = placeholderRegex.test(trimmed);
  const isFallbackCanonical = !placeholderRegex.test(fallback.trim());
  if (isSavedPlaceholder && isFallbackCanonical) {
    return fallback;
  }
  return saved;
}

export function loadArchiveData(): ArchiveStore {
  try {
    const storage = getStorageSafe();
    if (!storage) return DEFAULT_ARCHIVE_DATA;
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ARCHIVE_DATA;
    const parsed = JSON.parse(raw);
    const rawPortrait = parsed.profile?.portraitUrl;
    const isOldPlaceholder =
      !rawPortrait ||
      rawPortrait === '/src/assets/images/character_portrait_placeholder_1793268792025.jpg';

    const defSurf = DEFAULT_ARCHIVE_DATA.profile.surface;
    const savedSurf = parsed.profile?.surface;

    return {
      ...DEFAULT_ARCHIVE_DATA,
      ...parsed,
      profile: {
        ...DEFAULT_ARCHIVE_DATA.profile,
        ...(parsed.profile || {}),
        portraitUrl: isOldPlaceholder ? DEFAULT_ARCHIVE_DATA.profile.portraitUrl : rawPortrait,
        basicInfo: {
          ...DEFAULT_ARCHIVE_DATA.profile.basicInfo,
          ...(parsed.profile?.basicInfo || {}),
        },
        surface: {
          personal: {
            birthAndAge: pickValue(savedSurf?.personal?.birthAndAge, defSurf.personal.birthAndAge),
            heightAndBuild: pickValue(savedSurf?.personal?.heightAndBuild, defSurf.personal.heightAndBuild),
            origin:
              savedSurf?.personal?.origin === '화거환(和居環)'
                ? defSurf.personal.origin
                : pickValue(savedSurf?.personal?.origin, defSurf.personal.origin),
            occupation: pickValue(savedSurf?.personal?.occupation, defSurf.personal.occupation),
            family:
              savedSurf?.personal?.family ===
              '아버지 김문규 · 어머니 이혜령 · 장남 김우석 · 차남 김시헌 · 막내딸 김서아'
                ? defSurf.personal.family
                : pickValue(savedSurf?.personal?.family, defSurf.personal.family),
          },
          personalityAndHabits: {
            appearance: pickValue(
              savedSurf?.personalityAndHabits?.appearance,
              defSurf.personalityAndHabits.appearance
            ),
            personality:
              savedSurf?.personalityAndHabits?.personality ===
                '[김우석]에 대해 주변에게 묻는다면 가장 먼저 나오는 대답은 [성실함]일 것이다. 그만큼 김우석은 단정함과 성실함을 중요시한다. 무언가 뛰어나다 말할 정도로 특이점은 없지만, 어디든 쉽게 녹아들 수 있는 [다정하고 무난한 성격]을 지녔다. [책임감]이 강하고, [불의를 그냥 지나치지 못하는 성격]인 탓에 굳이 엮이지 않아도 될 일까지 떠맡게 되어 실수하는 경우도 많다. 자신이 [맡은 일과 직업]에 대해 [만족감과 프라이드]가 넘쳐나 열정이 넘치는 모습을 보인다. 또한, 어머니와 아버지 모두 교육자이기 때문에 항상 올바른 모습을 유지해야 한다는 강박이 조금 존재한다.' ||
              savedSurf?.personalityAndHabits?.personality ===
                '[김우석]에 대해 주변에게 묻는다면 가장 먼저 나오는 대답은 [성실함]일 것이다. 그만큼 김우석은 단정함과 성실함을 중요시한다. 무언가 뛰어나다 말할 정도로 특이점은 없지만, 어디든 쉽게 녹아들 수 있는 [다정하고 무난한 성격]을 지녔다. [책임감]이 강하고, [불의를 그냥 지나치지 못하는 성격]인 탓에 굳이 엮이지 않아도 될 일까지 떠맡게 되어 실수하는 경우도 많다. 자신이 [맡은 일과 직업]에 대해 [만족감과 프라이드]가 넘쳐나 열정이 넘치는 모습을 보인다. 또한, 어머니와 아버지 모두 [교육자]이기 때문에 항상 올바른 모습을 유지해야 한다는 [강박]이 조금 존재한다. [가족애]가 굉장히 깊기 때문인지 가정사에 대해 말하는 것을 꺼려 한다. [화를 잘 내지 않지만,] 누군가 가족에 대해 함부로 말을 하거나 화제를 꺼낸다면 그 순간이 유일하게 김우석이 화를 내는 순간이 될 것이다.'
                ? defSurf.personalityAndHabits.personality
                : pickValue(
                    savedSurf?.personalityAndHabits?.personality,
                    defSurf.personalityAndHabits.personality
                  ),
            habits: pickValue(
              savedSurf?.personalityAndHabits?.habits,
              defSurf.personalityAndHabits.habits
            ),
          },
          waterAbility: {
            weapon:
              savedSurf?.waterAbility?.weapon ===
                '[창류(蒼流)]\n‘깊고 푸른 물의 흐름’이라는 뜻을 지닌 [지팡이 형태의 지휘봉]으로, 어머니가 어릴 적에 김우석의 재능을 알고, 선물한 무기이다. 끝 쪽에는 [둥근 사파이어]가 박혀있고 [얼음이나 유리]를 연상하게 하는 하얗고 파란 나선형 조각 같은 디자인이 특징적이다.' ||
              savedSurf?.waterAbility?.weapon ===
                '[창류(蒼流)]\n‘깊고 푸른 물의 흐름’이라는 뜻을 지닌 [지팡이 형태의 지휘봉]으로, 어머니가 어릴 적에 김우석의 재능을 알고, 선물한 무기이다. 끝 쪽에는 [작게 세공된 각진 사파이어]가 정교하게 박혀 있고, 깊은 남빛에서 서릿빛 백색으로 이어지는 [날렵한 나선형 조각]과 얼음·유리처럼 [세련되고 예리한 선]이 특징적이다.' ||
              savedSurf?.waterAbility?.weapon ===
                '[창류(蒼流)]\n‘깊고 푸른 물의 흐름’이라는 뜻을 지닌 [지팡이 형태의 지휘봉]으로, 어머니가 어릴 적에 김우석의 재능을 알고, 선물한 무기이다. 끝 쪽에는 [작게 세공된 각진 사파이어]가 정교하게 박혀 있고, 차가운 청빛에서 투명한 서릿빛 백색으로 이어지는 [날렵한 나선형 조각]과 얼음·유리처럼 [세련되고 예리한 선]이 특징적이다.'
                ? defSurf.waterAbility.weapon
                : pickValue(savedSurf?.waterAbility?.weapon, defSurf.waterAbility.weapon),
            weaponImageUrl: defSurf.waterAbility.weaponImageUrl,
            affinity: pickValue(savedSurf?.waterAbility?.affinity, defSurf.waterAbility.affinity),
            usage: pickValue(savedSurf?.waterAbility?.usage, defSurf.waterAbility.usage),
          },
          changyeon: {
            rank: pickValue(savedSurf?.changyeon?.rank, defSurf.changyeon.rank),
            equipment: pickValue(savedSurf?.changyeon?.equipment, defSurf.changyeon.equipment),
            notes: pickValue(savedSurf?.changyeon?.notes, defSurf.changyeon.notes),
          },
        },
        shadow: {
          year3319:
            parsed.profile?.shadow?.year3319 ===
            '원래의 김우석은 외면적인 모습과 크게 다르지 않은 인격을 지니고 있었다. 하지만 [3319년,] 스물다섯이 되던 해에 일은 벌어졌다. 어머니와 아버지를 잃었어도 김우석은 버틸 수 있었다. [사랑하는 동생들을 보호하겠다는 마음 가짐]으로. 하지만 세상은 우석을 홀로 남게 했다. [도생] 그리고 [물 능력 폭주로 인한 사망,] 이는 [아틀란티스라는 세계를 원망]하게 만들었다.\n\n불행을 같이 받아주고, 감당해 줄 이가 없었다.\n정신이 바스러져 물에 흩어지는 감각을 겪었다. 무엇도 타고나지 않은 인간이 할 수 있는 것이라고는 오로지 공부뿐. [부서진 사랑]은 [학구열]로 전환되었다. [세계에 대한 숨겨진 진실, 진리, 이치]를 깨닫기 위해 [수단과 방법]을 가리지 않는다.\n이것이 [변화]의 시작이었다.'
              ? DEFAULT_ARCHIVE_DATA.profile.shadow.year3319
              : pickValue(
                  parsed.profile?.shadow?.year3319,
                  DEFAULT_ARCHIVE_DATA.profile.shadow.year3319
                ),
          pastConviction:
            parsed.profile?.shadow?.pastConviction ===
            '김우석은 어렸을 적부터 [남을 가르치는 것에 동경]을 가졌다. 이는 부모님이 모두 교육자였기 때문이기도 했지만, 자신이 [가르침]으로 인해 누군가에게 [구원]받았기 때문이었다. [배움]은 그 무엇도 특출나게 타고나지 않은 아이에게 [희망]을 주었고, 나아갈 길을 만들었다. 우석도 자신이 그러했던 것처럼 누군가에게 도움이 되고 싶었다. 또, 사랑하는 이들을 보호하고 싶었다.'
              ? DEFAULT_ARCHIVE_DATA.profile.shadow.pastConviction
              : pickValue(
                  parsed.profile?.shadow?.pastConviction,
                  DEFAULT_ARCHIVE_DATA.profile.shadow.pastConviction
                ),
          changedConviction:
            parsed.profile?.shadow?.changedConviction ===
            '김우석은 타고나길 [불의를 지나치지 못하는 성격]이었다. 도움이 필요한 사람이 있다면 손을 건네야 한다. 이는 어머니의 가르침이었다. 하지만 지킬 것이 모두 사라진 지금, 우석은 다른 곳으로 눈을 돌렸다.\n\n[【세계의 진실로 나와 같은 사람들이 구원받을 순 없을까?】]\n\n[수단과 방법을 가리지 않았다.] 어느새 넘어가선 안될 곳까지 와버린 것을 느꼈다. 그래서 우석이 가장 먼저 한 일은 [자신의 속내를 숨기는 것]이었고, 또 [내 사람의 범위를 정하는 것]이었다. [사소한 희생 없이는 그 무엇도 이루어내지 못하리라.] 그리 굳게 마음먹고, 심해 깊숙한 곳에서 눈을 감았다. 더 이상 [연민과 애도]를 느끼지 않기 위해.'
              ? DEFAULT_ARCHIVE_DATA.profile.shadow.changedConviction
              : pickValue(
                  parsed.profile?.shadow?.changedConviction,
                  DEFAULT_ARCHIVE_DATA.profile.shadow.changedConviction
                ),
          labOverview:
            parsed.profile?.shadow?.labOverview ===
            '구원의 [목표]를 이루기 위해서는 [세계에 대한 탐구]가 필요했다. 처음에는 자신의 집에서 자료를 모으는 것부터 시작했다. 밖에 나가지도 않고 1년간 방에 틀어박혀 수많은 [기록]으로 [세계]를 읽었다. 하지만 별 소득은 없었다. [양지]에 떠올라있는 자료들은 [심해]까지 비추지 않으니. 더 많은 [지식]이 필요했다. 지금은 멸망해버린 [무명의 심층]의 금지구역에 발을 들이고, 지식을 실험하기 위해 [자신의 몸에 손을 대었다.]\n\n몸이 갈기갈기 찢겨 죽을 것 같은 감각이 들었다. 상처 위에 상처가 덧대어져 갔다. 하지만 난 이대로 포기할 생각이 없었다. 3321년, [사록환(史錄環) 어딘가]에 [비밀 연구소]를 지었다. 더 많은 지식을 얻고, 공유하며, 내가 죽지 않고 목표를 이룰 [새로운 실험체]를 구하기 위해.'
              ? DEFAULT_ARCHIVE_DATA.profile.shadow.labOverview
              : pickValue(
                  parsed.profile?.shadow?.labOverview,
                  DEFAULT_ARCHIVE_DATA.profile.shadow.labOverview
                ),
          experimentLog: pickValue(
            parsed.profile?.shadow?.experimentLog,
            DEFAULT_ARCHIVE_DATA.profile.shadow.experimentLog
          ),
          experimentLogs: Array.isArray(parsed.profile?.shadow?.experimentLogs)
            ? parsed.profile.shadow.experimentLogs
            : DEFAULT_ARCHIVE_DATA.profile.shadow.experimentLogs || [],
        },
      },
      timeline: DEFAULT_ARCHIVE_DATA.timeline,
      relationNodes: DEFAULT_ARCHIVE_DATA.relationNodes,
      relationEdges: DEFAULT_ARCHIVE_DATA.relationEdges,
      logs: DEFAULT_ARCHIVE_DATA.logs,
      qna: {
        ...DEFAULT_ARCHIVE_DATA.qna,
        ...(parsed.qna || {}),
        boardUrl: parsed.qna?.boardUrl?.trim()
          ? parsed.qna.boardUrl
          : DEFAULT_ARCHIVE_DATA.qna.boardUrl,
      },
    };
  } catch (e) {
    console.warn('Could not read from storage, using default data:', e);
    return DEFAULT_ARCHIVE_DATA;
  }
}

export function saveArchiveData(data: ArchiveStore): void {
  try {
    const storage = getStorageSafe();
    if (!storage) return;
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Could not save to storage:', e);
  }
}

export function resetArchiveData(): ArchiveStore {
  try {
    const storage = getStorageSafe();
    if (storage) {
      storage.removeItem(STORAGE_KEY);
    }
  } catch (e) {
    console.warn('Could not reset storage:', e);
  }
  return DEFAULT_ARCHIVE_DATA;
}
