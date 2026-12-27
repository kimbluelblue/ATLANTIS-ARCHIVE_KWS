import React, { useState } from 'react';
import { ActiveTab } from '../types/archive';
import {
  User,
  Clock,
  Network,
  FileText,
  MessageCircleQuestion,
  ArrowLeft,
  Menu,
  X,
  Lock,
  LogOut,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { WaveLogo } from './WaveLogo';

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isAbyssal?: boolean;
  isAdmin?: boolean;
  showBgmToggle?: boolean;
  isBgmPlaying?: boolean;
  onToggleBgm?: () => void;
  onOpenLogin?: () => void;
  onLogout?: () => void;
}

interface NavItem {
  key: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  desc: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'PROFILE', label: '프로필', icon: User, desc: '인물 기본 정보' },
  { key: 'TIMELINE', label: '연대기', icon: Clock, desc: '심해 연대기' },
  { key: 'RELATION', label: '관계도', icon: Network, desc: '인물 관계망' },
  { key: 'LOG', label: '기록실', icon: FileText, desc: '연구 및 관측 로그' },
  { key: 'QNA', label: 'Q&A', icon: MessageCircleQuestion, desc: '외부 질문함' },
];

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  isAbyssal = false,
  isAdmin = false,
  showBgmToggle = false,
  isBgmPlaying = false,
  onToggleBgm,
  onOpenLogin,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileSelect = (tab: ActiveTab) => {
    setMobileMenuOpen(false);
    onSelectTab(tab);
  };

  return (
    <>
      {/* Desktop / Tablet Header */}
      <header
        className={`hidden md:flex fixed top-0 left-0 right-0 z-40 h-16 items-center justify-between px-6 lg:px-10 backdrop-blur-md border-b shadow-sm transition-colors duration-700 ${
          isAbyssal
            ? 'bg-[#061121]/88 border-slate-700/60'
            : 'bg-[#f4faff]/90 border-sky-200/80'
        }`}
      >
        {/* Zone 1: Wordmark */}
        <button
          onClick={() => onSelectTab('HOME')}
          className="flex items-center gap-3 text-left group transition-opacity hover:opacity-90 shrink-0 cursor-pointer"
        >
          <WaveLogo
            variant={isAbyssal ? 'ocean-light' : 'ocean-blue'}
            className="w-9 h-9 shrink-0 drop-shadow-xs"
            ariaLabel="Atlanties Archive 로고"
          />
          <span
            className={`font-heading font-bold text-base tracking-[0.02em] transition-colors whitespace-nowrap ${
              isAbyssal
                ? 'text-slate-100 group-hover:text-sky-200'
                : 'text-[#0b2d4d] group-hover:text-sky-700'
            }`}
          >
            ATLANTIES ARCHIVE
          </span>
        </button>

        {/* Zone 2: Navigation Links */}
        <nav className="flex items-center gap-7 lg:gap-8">
          <button
            onClick={() => onSelectTab('HOME')}
            className={`text-sm tracking-wider font-medium transition-colors py-1 relative whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'HOME'
                ? isAbyssal
                  ? 'text-sky-200 font-semibold'
                  : 'text-sky-700 font-semibold'
                : isAbyssal
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-sky-800'
            }`}
          >
            홈 / 개요
            {activeTab === 'HOME' && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-sky-500 to-cyan-500 rounded-full" />
            )}
          </button>
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onSelectTab(item.key)}
                className={`text-sm tracking-wider font-medium transition-colors py-1 relative whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? isAbyssal
                      ? 'text-white font-semibold'
                      : 'text-sky-700 font-semibold'
                    : isAbyssal
                      ? 'text-slate-400 hover:text-slate-100'
                      : 'text-slate-600 hover:text-sky-800'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className={`absolute bottom-0 left-0 right-0 h-[2px] rounded-full ${
                      isAbyssal
                        ? 'bg-gradient-to-r from-slate-300 to-sky-300'
                        : 'bg-gradient-to-r from-sky-500 to-cyan-500'
                    }`}
                  />
                )}
              </button>
            );
          })}

          <div
            className={`h-4 w-px ${isAbyssal ? 'bg-slate-700' : 'bg-sky-200'}`}
            aria-hidden="true"
          />

          {showBgmToggle && onToggleBgm && (
            <button
              type="button"
              data-bgm-toggle="true"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBgm();
              }}
              aria-pressed={isBgmPlaying}
              aria-label={isBgmPlaying ? '배경음악 끄기' : '배경음악 켜기'}
              title={isBgmPlaying ? 'BGM 끄기' : 'BGM 켜기'}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isBgmPlaying
                  ? isAbyssal
                    ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border-sky-400/50'
                    : 'bg-sky-100/95 hover:bg-sky-200/80 text-sky-800 border-sky-300'
                  : isAbyssal
                    ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 border-slate-700/70'
                    : 'bg-white/75 hover:bg-sky-50 text-slate-500 border-sky-200/80'
              }`}
            >
              {isBgmPlaying ? <Volume2 size={13} /> : <VolumeX size={13} />}
              <span>{isBgmPlaying ? 'BGM ON' : 'BGM OFF'}</span>
            </button>
          )}

          {!isAdmin ? (
            <button
              type="button"
              onClick={onOpenLogin}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isAbyssal
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-600/70'
                  : 'bg-sky-50 hover:bg-sky-100 text-[#0b2d4d] border-sky-200'
              }`}
            >
              <Lock size={12} />
              <span>관리자 로그인</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isAbyssal
                  ? 'bg-sky-900/60 hover:bg-sky-800/70 text-sky-200 border-sky-500/40'
                  : 'bg-[#0b2d4d] hover:bg-sky-800 text-white border-[#0b2d4d]'
              }`}
              title="클릭하여 관리자 로그아웃"
            >
              <ShieldCheck size={13} />
              <span>관리자</span>
              <LogOut size={12} className="opacity-80" />
            </button>
          )}
        </nav>
      </header>

      {/* Mobile Top App Bar (Clean single top bar; bottom bar removed) */}
      <div
        className={`md:hidden fixed top-0 left-0 right-0 z-40 h-13 px-3 flex items-center justify-between backdrop-blur-md border-b shadow-xs transition-colors duration-700 ${
          isAbyssal
            ? 'bg-[#061121]/90 border-slate-700/60'
            : 'bg-[#f4faff]/90 border-sky-200/80'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {activeTab !== 'HOME' && (
            <button
              type="button"
              onClick={() => handleMobileSelect('HOME')}
              className={`min-h-[44px] min-w-[38px] flex items-center justify-center active:scale-95 transition-transform ${
                isAbyssal ? 'text-slate-200 hover:text-white' : 'text-sky-800 hover:text-sky-950'
              }`}
              aria-label="홈으로 돌아가기"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <button
            type="button"
            onClick={() => handleMobileSelect('HOME')}
            className="flex items-center gap-2 text-left min-w-0"
          >
            <WaveLogo
              variant={isAbyssal ? 'ocean-light' : 'ocean-blue'}
              className="w-7 h-7 shrink-0"
              ariaLabel="Atlanties Archive 로고"
            />
            <span
              className={`font-heading font-bold text-xs tracking-[0.02em] truncate ${
                isAbyssal ? 'text-slate-100' : 'text-[#0b2d4d]'
              }`}
            >
              ATLANTIES ARCHIVE
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {showBgmToggle && onToggleBgm && (
            <button
              type="button"
              data-bgm-toggle="true"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBgm();
              }}
              aria-pressed={isBgmPlaying}
              aria-label={isBgmPlaying ? '배경음악 끄기' : '배경음악 켜기'}
              title={isBgmPlaying ? 'BGM 끄기' : 'BGM 켜기'}
              className={`h-8 w-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer border shrink-0 ${
                isBgmPlaying
                  ? isAbyssal
                    ? 'bg-sky-500/25 hover:bg-sky-500/35 text-sky-200 border-sky-400/50'
                    : 'bg-sky-100/95 hover:bg-sky-200/80 text-sky-700 border-sky-300'
                  : isAbyssal
                    ? 'bg-slate-800/85 hover:bg-slate-700 text-slate-400 border-slate-700/70'
                    : 'bg-white/75 hover:bg-sky-50 text-slate-400 border-sky-200/80'
              }`}
            >
              {isBgmPlaying ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>
          )}
          {!isAdmin ? (
            <button
              type="button"
              onClick={onOpenLogin}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer border ${
                isAbyssal
                  ? 'bg-slate-800/85 hover:bg-slate-700 text-slate-200 border-slate-600/70'
                  : 'bg-sky-50 hover:bg-sky-100 text-[#0b2d4d] border-sky-200'
              }`}
              aria-label="관리자 로그인"
            >
              <Lock size={11} />
              <span>관리자</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer border ${
                isAbyssal
                  ? 'bg-sky-900/60 hover:bg-sky-800/70 text-sky-200 border-sky-500/40'
                  : 'bg-[#0b2d4d] hover:bg-sky-800 text-white border-[#0b2d4d]'
              }`}
              aria-label="관리자 로그아웃"
            >
              <ShieldCheck size={12} />
              <span>관리자</span>
              <LogOut size={11} className="opacity-80" />
            </button>
          )}
          {activeTab !== 'HOME' && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`min-h-[44px] min-w-[40px] flex items-center justify-center active:scale-95 transition-transform ${
                isAbyssal ? 'text-slate-200 hover:text-white' : 'text-sky-800 hover:text-sky-950'
              }`}
              aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Dropdown Drawer (only shown on subpages when toggled) */}
      {mobileMenuOpen && activeTab !== 'HOME' && (
        <div
          className={`md:hidden fixed inset-x-0 top-13 z-30 backdrop-blur-lg border-b shadow-lg px-4 py-3 ${
            isAbyssal
              ? 'bg-[#071324]/95 border-slate-700/70'
              : 'bg-[#f4faff]/95 border-sky-200'
          }`}
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleMobileSelect('HOME')}
              className={`min-h-[44px] px-3 rounded-lg text-left text-xs font-semibold transition-colors ${
                isAbyssal
                  ? 'text-slate-200 bg-slate-800/80 hover:bg-slate-700/80'
                  : 'text-sky-800 bg-sky-100/70 hover:bg-sky-200/70'
              }`}
            >
              홈 / 전체 카드
            </button>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleMobileSelect(item.key)}
                  className={`min-h-[44px] px-3 rounded-lg flex items-center gap-2 text-xs font-medium transition-colors ${
                    isActive
                      ? isAbyssal
                        ? 'bg-slate-700 text-white font-semibold'
                        : 'bg-sky-600 text-white font-semibold'
                      : isAbyssal
                        ? 'text-slate-300 bg-slate-900/70 hover:bg-slate-800 border border-slate-700/60'
                        : 'text-slate-700 bg-white/80 hover:bg-sky-50 border border-sky-100'
                  }`}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
