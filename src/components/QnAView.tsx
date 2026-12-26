import React, { useState } from 'react';
import { QnASettings } from '../types/archive';
import { ExternalLink, Link2, AlertCircle, CheckCircle2, Edit3, MessageCircle, HelpCircle } from 'lucide-react';

interface QnAViewProps {
  qna: QnASettings;
  onUpdateUrl: (newUrl: string) => void;
}

export const QnAView: React.FC<QnAViewProps> = ({ qna, onUpdateUrl }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempUrl, setTempUrl] = useState(qna.boardUrl || '');

  const hasValidUrl = Boolean(qna.boardUrl && qna.boardUrl.trim().length > 0);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUrl(tempUrl.trim());
    setIsEditing(false);
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 pt-4 md:pt-8 pb-32">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 pb-3 border-b border-white/25">
        <div>
          <span className="text-[11px] font-mono-numbers tracking-[0.02em] text-sky-50 uppercase drop-shadow-xs">
            EXTERNAL COMM INTERFACE // Q&A
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-heading mt-0.5 drop-shadow-xs">
            외부 질문 게시판
          </h1>
        </div>

        <button
          onClick={() => {
            setTempUrl(qna.boardUrl || '');
            setIsEditing(true);
          }}
          className="flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 text-xs font-medium text-sky-800 hover:text-sky-950 bg-white/90 hover:bg-white border border-white rounded-lg transition-colors shadow-xs"
        >
          <Edit3 size={13} />
          <span>게시판 주소 설정</span>
        </button>
      </div>

      {/* Main Portal Card */}
      <div className="rounded-2xl bg-white/92 border border-white/80 p-6 sm:p-8 backdrop-blur-md shadow-[0_12px_32px_rgba(6,65,115,0.18)] text-center flex flex-col items-center">
        <div className="w-20 h-20 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 mb-5 shadow-sm">
          <MessageCircle size={36} />
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-[#0b2d4d] mb-2">
          {qna.boardName || '김우석 관련 익명 질문함'}
        </h2>

        <p className="text-xs sm:text-sm text-slate-600 max-w-md leading-relaxed mb-6">
          {qna.description}
        </p>

        {/* Status Indicator */}
        <div className="w-full max-w-md p-3.5 rounded-xl mb-6 flex items-center justify-center gap-2.5 text-xs font-semibold border bg-sky-50/90 border-sky-200">
          {hasValidUrl ? (
            <>
              <CheckCircle2 size={16} className="text-teal-600 shrink-0" />
              <span className="text-teal-800">외부 주소가 연결되어 있습니다</span>
            </>
          ) : (
            <>
              <AlertCircle size={16} className="text-amber-600 shrink-0" />
              <span className="text-amber-800">아직 외부 게시판 주소가 등록되지 않았습니다</span>
            </>
          )}
        </div>

        {/* Primary Action Button */}
        {hasValidUrl ? (
          <a
            href={qna.boardUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full max-w-md h-12 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-900/20 active:scale-[0.98] transition-all"
          >
            <span>질문 게시판 바로가기</span>
            <ExternalLink size={16} />
          </a>
        ) : (
          <button
            onClick={() => {
              setTempUrl(qna.boardUrl || '');
              setIsEditing(true);
            }}
            className="w-full max-w-md h-12 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all"
          >
            <Link2 size={16} />
            <span>질문 게시판 주소 입력하기</span>
          </button>
        )}

        {hasValidUrl && (
          <div className="mt-3 text-[11px] text-slate-500 font-mono-numbers break-all max-w-md">
            연결 주소: {qna.boardUrl}
          </div>
        )}
      </div>

      {/* Guidelines Section */}
      <div className="mt-8 p-5 rounded-2xl bg-white/88 border border-white/80 text-xs text-slate-700 backdrop-blur-md shadow-sm">
        <h3 className="font-bold text-[#0b2d4d] mb-2 flex items-center gap-2">
          <HelpCircle size={15} className="text-sky-600" />
          <span>안내 및 유의사항</span>
        </h3>
        <ul className="space-y-1.5 list-disc list-inside text-slate-600 text-xs">
          {qna.rules.map((rule, idx) => (
            <li key={idx}>{rule}</li>
          ))}
          <li>링크를 클릭하면 새 브라우저 탭에서 질문함이 안전하게 열립니다.</li>
        </ul>
      </div>

      {/* Address Configuration Modal */}
      {isEditing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#072b4d]/70 backdrop-blur-md"
          onClick={() => setIsEditing(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#f4faff] border border-sky-200 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#0b2d4d] mb-2">
              외부 질문 게시판 주소 설정
            </h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              사용 중인 익명 질문함(예: Wavebox, Peing, Ask, 구글 폼 등)의 전체 URL을 입력해 주십시오.
            </p>

            <form onSubmit={handleSaveUrl} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  게시판 URL 주소
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={tempUrl}
                  onChange={(e) => setTempUrl(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0b2d4d] placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 h-11 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold transition-colors"
                >
                  주소 저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
