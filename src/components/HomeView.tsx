import React, { useState, useRef } from 'react';
import { ActiveTab, ArchiveStore } from '../types/archive';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { WaveLogo } from './WaveLogo';
import { JellyfishOverlay } from './JellyfishOverlay';
import { NightOceanOverlay } from './NightOceanOverlay';
import { LogDeskOverlay } from './LogDeskOverlay';
import { BottleOceanOverlay } from './BottleOceanOverlay';
import cardProfileImg from '../assets/images/card_profile_sanctuary_1794759074670.jpg';
import cardTimelineImg from '../assets/images/card_timeline_gem_abyss_1794760660529.jpg';
import cardRelationImg from '../assets/images/card_relation_nightsea_1794761354997.jpg';
import cardLogImg from '../assets/images/card_log_desk_rich_1794763291504.jpg';
import cardQnaImg from '../assets/images/card_qna_underwater_1794822685054.jpg';

interface HomeViewProps {
  data: ArchiveStore;
  onSelectTab: (tab: ActiveTab) => void;
}

interface ArchiveCardItem {
  key: ActiveTab;
  enTitle: string;
  koTitle: string;
  desc: string;
  meta: string;
  image: string;
  fallbackGradient: string;
}

interface PetalSpec {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  color: 'white' | 'sky' | 'cobalt';
  rotation: number;
}

const PROFILE_PETALS: PetalSpec[] = [
  { left: '12%', top: '-4%', size: 12, duration: '7.8s', delay: '0s', color: 'white', rotation: 24 },
  { left: '28%', top: '6%', size: 9, duration: '9.2s', delay: '-2.1s', color: 'sky', rotation: -35 },
  { left: '46%', top: '-6%', size: 13, duration: '8.4s', delay: '-4.5s', color: 'cobalt', rotation: 48 },
  { left: '64%', top: '3%', size: 10, duration: '7.4s', delay: '-1.3s', color: 'white', rotation: -18 },
  { left: '82%', top: '-5%', size: 11, duration: '9.6s', delay: '-5.8s', color: 'sky', rotation: 62 },
  { left: '20%', top: '18%', size: 8, duration: '8.9s', delay: '-3.4s', color: 'cobalt', rotation: -50 },
  { left: '54%', top: '12%', size: 11, duration: '10.2s', delay: '-6.7s', color: 'white', rotation: 15 },
  { left: '74%', top: '20%', size: 9, duration: '8.1s', delay: '-2.9s', color: 'cobalt', rotation: -28 },
  { left: '38%', top: '24%', size: 10, duration: '9.0s', delay: '-7.2s', color: 'sky', rotation: 40 },
];

const ProfilePetalsOverlay: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]" aria-hidden="true">
    {PROFILE_PETALS.map((petal, idx) => {
      const fill =
        petal.color === 'white'
          ? 'rgba(248, 252, 255, 0.92)'
          : petal.color === 'sky'
            ? 'rgba(147, 213, 255, 0.88)'
            : 'rgba(59, 130, 246, 0.82)';

      return (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="animate-petal-drift absolute drop-shadow-[0_0_6px_rgba(224,242,254,0.65)]"
          style={{
            left: petal.left,
            top: petal.top,
            width: petal.size,
            height: petal.size,
            animationDuration: petal.duration,
            animationDelay: petal.delay,
          }}
        >
          <path
            d="M12 2C15.8 5.2 18.5 9.8 17.8 14.5C17.2 18.5 14.2 21.2 11.4 21.8C8.4 20.6 6.2 17.6 6.4 13.4C6.6 9.1 9.1 5 12 2Z"
            fill={fill}
            transform={`rotate(${petal.rotation} 12 12)`}
          />
        </svg>
      );
    })}
  </div>
);

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  onSelectTab,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const mobileDeckRef = useRef<HTMLDivElement | null>(null);

  const menuCards: ArchiveCardItem[] = [
    {
      key: 'PROFILE',
      enTitle: 'PROFILE',
      koTitle: '프로필',
      desc: '"물에 비치는 것은 진실된 나를 보는 것이다."',
      meta: '인물 정보',
      image: cardProfileImg,
      fallbackGradient: 'from-indigo-500 via-blue-800 to-slate-950',
    },
    {
      key: 'TIMELINE',
      enTitle: 'TIMELINE',
      koTitle: '연대기',
      desc: '"심연을 들여다보면, 심연도 나를 들여다본다."',
      meta: `${data.timeline.length}개 사건`,
      image: cardTimelineImg,
      fallbackGradient: 'from-slate-900 via-blue-950 to-[#020b1c]',
    },
    {
      key: 'RELATION',
      enTitle: 'RELATION',
      koTitle: '인물 관계도',
      desc: '"별들은 지는 법이 없다."',
      meta: `${data.relationNodes.length}명 연계`,
      image: cardRelationImg,
      fallbackGradient: 'from-blue-700 via-indigo-900 to-[#03122b]',
    },
    {
      key: 'LOG',
      enTitle: 'LOG',
      koTitle: '로그',
      desc: '"기록만이 세계가 존재함을 증명한다."',
      meta: `${data.logs.length}건 보관`,
      image: cardLogImg,
      fallbackGradient: 'from-slate-700 via-blue-900 to-slate-950',
    },
    {
      key: 'QNA',
      enTitle: 'Q&A',
      koTitle: 'Q&A',
      desc: '"물살을 타고 온 편지 하나."',
      meta: data.qna.boardUrl ? '익명 질문함' : '연결 대기',
      image: cardQnaImg,
      fallbackGradient: 'from-sky-400 via-blue-600 to-blue-950',
    },
  ];

  const qnaUrl = data.qna.boardUrl?.trim();

  const handleMobileScroll = () => {
    const container = mobileDeckRef.current;
    if (!container) return;
    const containerCenter = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    Array.from(container.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(containerCenter - elCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
    }
  };

  const scrollToMobileCard = (idx: number) => {
    setActiveIndex(idx);
    const container = mobileDeckRef.current;
    if (!container) return;
    const target = container.children[idx] as HTMLElement | undefined;
    if (!target) return;
    const left = target.offsetLeft - (container.clientWidth - target.offsetWidth) / 2;
    container.scrollTo({ left, behavior: 'smooth' });
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3 md:pt-8 pb-8 md:pb-12 min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center">
      {/* Minimal Ocean Seal & Title Above Cards */}
      <div className="flex flex-col items-center mb-4 md:mb-6">
        <button
          type="button"
          className="relative group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full"
          onClick={() => onSelectTab('PROFILE')}
          aria-label="프로필 열기"
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center drop-shadow-[0_0_20px_rgba(224,247,255,0.48)]">
            <WaveLogo
              variant="ocean-light"
              className="w-full h-full transition-transform duration-300 group-hover:scale-105"
              ariaLabel="Atlanties Archive Seal"
            />
          </div>
        </button>
        <h1 className="mt-2.5 font-heading text-lg sm:text-xl md:text-2xl font-bold tracking-[0.02em] text-white drop-shadow-[0_2px_10px_rgba(8,36,79,0.4)]">
          ATLANTIES ARCHIVE
        </h1>
      </div>

      {/* Desktop: 5 Adjacent Tall Vertical Showcase Cards */}
      <div className="hidden md:grid grid-cols-5 gap-1 lg:gap-1.5 w-full max-w-5xl items-stretch py-4">
        {menuCards.map((card, index) => {
          const isActive = activeIndex === index;
          const isDirectQnaLink = card.key === 'QNA' && Boolean(qnaUrl);
          const sharedCardClass = `group relative h-[410px] lg:h-[470px] overflow-hidden text-center cursor-pointer transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white bg-gradient-to-b ${card.fallbackGradient} ${
            isActive
              ? '-translate-y-4 z-20 shadow-[0_24px_48px_rgba(4,28,64,0.52)] ring-1 ring-sky-200/80'
              : 'z-10 opacity-95 hover:opacity-100 ring-1 ring-white/25'
          }`;

          const cardInner = (
            <>
              {/* Atmospheric Ocean Artwork */}
              <img
                src={card.image}
                alt={`${card.koTitle} 아카이브 배경`}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out ${
                  card.key === 'TIMELINE'
                    ? isActive
                      ? 'scale-105 brightness-100'
                      : 'scale-100 brightness-90'
                    : isActive
                      ? 'scale-105 brightness-105'
                      : 'scale-100 brightness-90'
                }`}
              />

              {card.key === 'TIMELINE' && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[44%] z-[2] bg-gradient-to-b from-[#010612] via-[#010714]/88 to-transparent"
                  aria-hidden="true"
                />
              )}

              {card.key === 'PROFILE' && <ProfilePetalsOverlay />}
              {card.key === 'TIMELINE' && <JellyfishOverlay />}
              {card.key === 'RELATION' && <NightOceanOverlay />}
              {card.key === 'LOG' && <LogDeskOverlay />}
              {card.key === 'QNA' && <BottleOceanOverlay />}

              {/* Subtle top vignette + Measured bottom readability scrim */}
              <div
                className={`absolute inset-0 transition-opacity duration-300 ${
                  isActive
                    ? 'bg-gradient-to-t from-[#03162e]/95 via-[#072a52]/65 to-[#08305e]/15'
                    : 'bg-gradient-to-t from-[#03162e]/92 via-[#072a52]/35 to-transparent'
                }`}
              />

              {/* Card Text Overlay (Compositor-only transform & opacity) */}
              <div
                className={`absolute inset-x-0 bottom-0 z-10 px-3.5 lg:px-4 pb-6 flex flex-col items-center transition-transform duration-300 ease-out ${
                  isActive ? 'translate-y-0' : 'translate-y-[88px]'
                }`}
              >
                <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-200/85 uppercase mb-1">
                  {card.enTitle}
                </span>
                <h2 className="text-lg lg:text-xl font-bold text-white tracking-wide drop-shadow-sm">
                  {card.koTitle}
                </h2>

                <div
                  className={`h-[88px] pt-3 flex flex-col items-center justify-start transition-opacity duration-300 ease-out ${
                    isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <p className="font-poetic italic px-1 text-[11.5px] lg:text-xs text-sky-50/95 leading-relaxed text-center line-clamp-3 mb-2.5 tracking-normal">
                    {card.desc}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-200 tracking-wider">
                    <span>{card.meta}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-white font-semibold inline-flex items-center gap-1">
                      {isDirectQnaLink ? (
                        <>
                          바로가기
                          <ExternalLink size={12} />
                        </>
                      ) : (
                        <>
                          열람하기
                          <ArrowRight size={12} />
                        </>
                      )}
                    </span>
                  </span>
                </div>
              </div>
            </>
          );

          if (isDirectQnaLink) {
            return (
              <a
                key={card.key}
                href={qnaUrl}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                className={sharedCardClass}
                aria-label="Q&A 외부 질문 게시판 바로가기 (새 창)"
              >
                {cardInner}
              </a>
            );
          }

          return (
            <button
              key={card.key}
              type="button"
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
              onClick={() => onSelectTab(card.key)}
              className={sharedCardClass}
              aria-label={`${card.koTitle} 페이지로 이동`}
            >
              {cardInner}
            </button>
          );
        })}
      </div>

      {/* Mobile: Horizontal Snap Showcase of the Same Tall Vertical Cards */}
      <div className="md:hidden w-full -mx-3">
        <div
          ref={mobileDeckRef}
          onScroll={handleMobileScroll}
          className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 px-[18vw] py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {menuCards.map((card, index) => {
            const isActive = activeIndex === index;
            const isDirectQnaLink = card.key === 'QNA' && Boolean(qnaUrl);
            const mobileCardClass = `relative w-[62vw] max-w-[236px] h-[365px] shrink-0 snap-center overflow-hidden text-center transition-all duration-300 ease-out bg-gradient-to-b ${card.fallbackGradient} ${
              isActive
                ? '-translate-y-2.5 z-20 shadow-[0_18px_36px_rgba(4,28,64,0.48)] ring-1 ring-sky-200/85'
                : 'z-10 opacity-90 ring-1 ring-white/25'
            }`;

            const mobileCardInner = (
              <>
                <img
                  src={card.image}
                  alt={`${card.koTitle} 아카이브 배경`}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
                    card.key === 'TIMELINE'
                      ? isActive
                        ? 'scale-105 brightness-100'
                        : 'scale-100 brightness-90'
                      : isActive
                        ? 'scale-105'
                        : 'scale-100 brightness-90'
                  }`}
                />

                {card.key === 'TIMELINE' && (
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-[44%] z-[2] bg-gradient-to-b from-[#010612] via-[#010714]/88 to-transparent"
                    aria-hidden="true"
                  />
                )}

                {card.key === 'PROFILE' && <ProfilePetalsOverlay />}
                {card.key === 'TIMELINE' && <JellyfishOverlay />}
                {card.key === 'RELATION' && <NightOceanOverlay />}
                {card.key === 'LOG' && <LogDeskOverlay />}
                {card.key === 'QNA' && <BottleOceanOverlay />}

                <div
                  className={`absolute inset-0 transition-opacity duration-300 ${
                    isActive
                      ? 'bg-gradient-to-t from-[#03162e]/95 via-[#072a52]/65 to-[#08305e]/15'
                      : 'bg-gradient-to-t from-[#03162e]/92 via-[#072a52]/38 to-transparent'
                  }`}
                />

                <div
                  className={`absolute inset-x-0 bottom-0 z-10 px-4 pb-6 flex flex-col items-center transition-transform duration-300 ease-out ${
                    isActive ? 'translate-y-0' : 'translate-y-[84px]'
                  }`}
                >
                  <span className="text-[10px] font-mono-numbers tracking-[0.02em] text-sky-200/85 uppercase mb-1">
                    {card.enTitle}
                  </span>
                  <h2 className="text-lg font-bold text-white tracking-wide drop-shadow-sm">
                    {card.koTitle}
                  </h2>

                  <div
                    className={`h-[84px] pt-2.5 flex flex-col items-center justify-start transition-opacity duration-300 ease-out ${
                      isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    <p className="font-poetic italic px-1 text-[11.5px] text-sky-50/95 leading-relaxed line-clamp-3 mb-2 tracking-normal">
                      {card.desc}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white">
                      <span>{card.meta}</span>
                      <span aria-hidden="true" className="text-sky-200">·</span>
                      <span className="text-sky-200 inline-flex items-center gap-0.5">
                        {isDirectQnaLink ? (
                          <>
                            바로가기 <ExternalLink size={12} />
                          </>
                        ) : (
                          <>
                            열람하기 <ArrowRight size={12} />
                          </>
                        )}
                      </span>
                    </span>
                  </div>
                </div>
              </>
            );

            if (isDirectQnaLink) {
              return (
                <a
                  key={card.key}
                  href={qnaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={mobileCardClass}
                  aria-label="Q&A 외부 질문 게시판 바로가기 (새 창)"
                >
                  {mobileCardInner}
                </a>
              );
            }

            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onSelectTab(card.key)}
                className={mobileCardClass}
                aria-label={`${card.koTitle} 열기`}
              >
                {mobileCardInner}
              </button>
            );
          })}
        </div>

        {/* Mobile Quick Card Switcher */}
        <div className="flex items-center justify-center gap-1 mt-0.5 px-2">
          {menuCards.map((card, index) => {
            const isActive = activeIndex === index;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => scrollToMobileCard(index)}
                className={`min-h-[44px] px-2.5 flex items-center justify-center text-[11px] rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white/25 text-white font-semibold backdrop-blur-xs'
                    : 'text-sky-100/80 hover:text-white'
                }`}
              >
                {card.koTitle}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
