import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, CheckCircle2, Lock, Star, RefreshCw, Sparkles } from 'lucide-react';
import { useDailyChallenge } from '../../hooks/useDailyChallenge';
import { useApp } from '../../hooks/useApp';
import { useLanguage } from '../../hooks/useLanguage';
import { ChallengeService } from '../../services/challengeService';


export const DailyChallengePage: React.FC = () => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { progress } = useApp();
  const {
    challenge: dailyChallenge,
    isCompleted: isDailyCompleted,
    swapsRemaining,
    isSwapping,
    swap,
  } = useDailyChallenge();

  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [swapToast, setSwapToast] = useState<string>('');

  // Skill filter list
  const filterTabs = [
    { id: 'all', label: t.skills.allSkills, icon: '' },
    { id: 'mental-math-logic', label: t.skills.mentalMath, emoji: '🧮', bg: 'bg-[#fee2e2]/80 text-[#991b1b] border-rose-200' },
    { id: 'persuasive-speaking', label: t.skills.persuasiveSpeaking, emoji: '🗣️', bg: 'bg-[#f3e8ff]/80 text-[#6b21a8] border-purple-200' },
    { id: 'financial-literacy', label: t.skills.financialLiteracy, emoji: '💰', bg: 'bg-[#fef3c7]/80 text-[#92400e] border-amber-200' },
    { id: 'creative-problem-solving', label: t.skills.creativeProblemSolving, emoji: '💡', bg: 'bg-[#ffedd5]/80 text-[#9a3412] border-orange-200' },
    { id: 'emotional-intelligence', label: t.skills.emotionalIntelligence, emoji: '❤️', bg: 'bg-[#fce7f3]/80 text-[#9d174d] border-pink-200' },
  ];

  const getLocalizedFeatured = (
    id: string,
    fallbackTitle: Record<'en' | 'yo' | 'pcm', string>,
    fallbackDesc: Record<'en' | 'yo' | 'pcm', string>
  ) => {
    const curated = ChallengeService.getChallengeById(id);
    return {
      title: curated?.title?.[language] || curated?.title?.en || fallbackTitle[language] || fallbackTitle.en,
      description: curated?.scenario?.[language] || curated?.scenario?.en || fallbackDesc[language] || fallbackDesc.en,
    };
  };

  // Core challenge cards matching mockup (localized)
  const featuredChallenges: Array<{
    id: string;
    title: string;
    description: string;
    emoji: string;
    emojiBg: string;
    skillId: string;
    status: 'completed' | 'in-progress' | 'locked' | 'new';
    progressPercent?: number;
    unlockLevel?: string;
    stars: number;
    maxStars: number;
  }> = [
    {
      id: 'fl-13',
      ...getLocalizedFeatured(
        'fl-13',
        {
          en: 'Needs vs Wants in the Supermarket',
          yo: 'Àwọn Ohun Tí O Nílò sí Ohun Tí O Fẹ́ ní Ọjà',
          pcm: 'Wetin You Need vs Wetin You Want for Supermarket',
        },
        {
          en: 'Choose school essentials first and save the balance from your budget.',
          yo: 'Yan àwọn ohun èlò ilé-ìwé pàtàkì lákọ̀ọ́kọ́ kí o sì fi owó tó kù pamọ́.',
          pcm: 'Pick school things first and save the remaining money from your budget.',
        }
      ),
      emoji: '💰',
      emojiBg: 'bg-[#fef3c7]',
      skillId: 'financial-literacy',
      status: 'completed' as const,
      stars: 2,
      maxStars: 3,
    },
    {
      id: 'mml-01',
      ...getLocalizedFeatured(
        'mml-01',
        {
          en: 'The Market Woman’s Change',
          yo: 'Àṣírí Ṣẹ́ńjì Ìyá Oníṣòwò',
          pcm: 'Mama Ngozi Balance Calculation',
        },
        {
          en: 'Work out the right change after buying exercise books at Mama Ngozi’s stall.',
          yo: 'Ṣírò ṣẹ́ńjì tó tọ́ lẹ́yìn tí o ra ìwé kíkọ ní ṣọ́ọ̀bù Mama Ngozi.',
          pcm: 'Calculate your correct balance after you buy notebooks for Mama Ngozi shop.',
        }
      ),
      emoji: '🧮',
      emojiBg: 'bg-[#fee2e2]',
      skillId: 'mental-math-logic',
      status: 'in-progress' as const,
      progressPercent: 60,
      stars: 3,
      maxStars: 3,
    },
    {
      id: 'cps-19',
      ...getLocalizedFeatured(
        'cps-19',
        {
          en: 'The Power Outage Study Hack',
          yo: 'Ọgbọ́n Ìkẹ́kọ̀ọ́ Nígbà Tí Iná Bá Lọ',
          pcm: 'Smart Study Plan When NEPA Take Light',
        },
        {
          en: 'Find a clever way to light your study space when the power goes out.',
          yo: 'Wá ọ̀nà ọlọ́gbọ́n láti tan ìmọ́lẹ̀ sí ibi ìkẹ́kọ̀ọ́ rẹ nígbà tí iná bá lọ.',
          pcm: 'Find clever way to get light for your reading space when light go off.',
        }
      ),
      emoji: '🌍',
      emojiBg: 'bg-sky-100',
      skillId: 'creative-problem-solving',
      status: 'new',
      stars: 0,
      maxStars: 3,
    },
    {
      id: 'ps-07',
      ...getLocalizedFeatured(
        'ps-07',
        {
          en: 'Convince Your Parents for a Library Card',
          yo: 'Yí Ọkàn Àwọn Òbí Rẹ Padà fún Káàdì Ilé-Ìwé',
          pcm: 'Convince Your Parents Make Dem Get You Library Card',
        },
        {
          en: 'Make a respectful case for how a community library can help your future.',
          yo: 'Sọ̀rọ̀ tọ̀wọ̀tọ̀wọ̀ nípa bí ilé-ìkàwé ṣe lè ran ọjọ́ iwájú rẹ lọ́wọ́.',
          pcm: 'Talk with respect show how community library go help your future.',
        }
      ),
      emoji: '🗣️',
      emojiBg: 'bg-[#f3e8ff]',
      skillId: 'persuasive-speaking',
      status: 'new' as const,
      stars: 0,
      maxStars: 3,
    },
    {
      id: 'eq-25',
      ...getLocalizedFeatured(
        'eq-25',
        {
          en: 'Responding to Teasing with Poise',
          yo: 'Ìdáhùn sí Ìfìṣe-yẹ̀yẹ́ pẹ̀lú Ìfarabalẹ̀',
          pcm: 'How To Answer Person Wey Dey Yab You With Calm Mind',
        },
        {
          en: 'Respond calmly and confidently when a classmate teases you.',
          yo: 'Fèsì pẹ̀lú ìfarabalẹ̀ àti ìgboyà nígbà tí ọmọ kíláàsì bá ń fi ọ́ ṣe yẹ̀yẹ́.',
          pcm: 'Answer with calm mind and confidence when classmate dey tease you.',
        }
      ),
      emoji: '❤️',
      emojiBg: 'bg-[#fce7f3]',
      skillId: 'emotional-intelligence',
      status: 'new' as const,
      stars: 0,
      maxStars: 3,
    },
  ];

  // Filter challenges
  const filteredChallenges =
    selectedFilter === 'all'
      ? featuredChallenges
      : featuredChallenges.filter((c) => c.skillId === selectedFilter);

  // Navigate to challenge player page instead of opening modal
  const handleOpenChallenge = (challengeId: string) => {
    navigate(`/child/challenge/play/${challengeId}`);
  };

  // Handle swap challenge
  const handleSwap = async () => {
    const success = await swap();
    if (success) {
      setSwapToast(t.challengesPage.swapSuccess);
      setTimeout(() => setSwapToast(''), 3000);
    } else {
      setSwapToast(t.challengesPage.noSwapsLeft);
      setTimeout(() => setSwapToast(''), 3000);
    }
  };



  return (
    <div className="min-h-full bg-[#faf8f5]/50 md:bg-white flex flex-col pt-4 px-4 sm:px-8 pb-10 sm:pb-12 animate-in fade-in duration-300">
      <div className="max-w-xl w-full mx-auto flex flex-col gap-4">

        {/* ── Top Bar with Back Button and Title ── */}
        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={() => navigate('/child/dashboard')}
            className="w-10 h-10 rounded-full bg-white border border-slate-100 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-all cursor-pointer select-none active:scale-95"
            aria-label="Go back to dashboard"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>📚</span>
            <span>{t.challengesPage.title}</span>
          </h1>
        </div>

        {/* ── Today's Active Challenge Hero Card ── */}
        <div className="w-full bg-gradient-to-br from-[#fff7ed] via-white to-[#fef3c7]/40 border border-amber-200/80 rounded-3xl p-5 shadow-[0_4px_16px_rgba(167,54,5,0.06)] relative overflow-hidden text-left">
          {/* Toast Message */}
          {swapToast && (
            <div className="absolute top-3 right-3 z-20 bg-slate-900 text-white text-xs font-bold py-1 px-3 rounded-full shadow-md animate-in fade-in duration-200">
              {swapToast}
            </div>
          )}

          <div className="flex items-center justify-between mb-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-[#a73605] text-white shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.challengesPage.todaysChallenge}</span>
            </span>

            {!isDailyCompleted && swapsRemaining > 0 && (
              <span className="text-[11px] font-bold text-amber-800 bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-200/60">
                {swapsRemaining} {swapsRemaining === 1 ? t.challengesPage.swapLeft : t.challengesPage.swapsLeft}
              </span>
            )}
          </div>

          <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug mb-2">
            {dailyChallenge.title[language] || dailyChallenge.title.en}
          </h2>

          <p className="text-xs sm:text-sm font-medium text-slate-600 line-clamp-3 mb-4 leading-relaxed">
            {dailyChallenge.scenario[language] || dailyChallenge.scenario.en}
          </p>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              onClick={() => handleOpenChallenge(dailyChallenge.id)}
              className={`flex-1 py-3 px-5 rounded-full text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isDailyCompleted
                  ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-default'
                  : 'bg-[#a73605] hover:bg-[#8e2e04] active:scale-95 text-white shadow-md shadow-[#a73605]/20'
              }`}
            >
              {isDailyCompleted ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{t.challengesPage.completedToday}</span>
                </>
              ) : (
                <>
                  <span>{t.challengesPage.playToday}</span>
                  <span className="text-sm">→</span>
                </>
              )}
            </button>

            {!isDailyCompleted && swapsRemaining > 0 && (
              <button
                onClick={handleSwap}
                disabled={isSwapping}
                className="py-3 px-4 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 active:scale-95 text-amber-900 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                title={t.challengesPage.swapTooltip}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSwapping ? 'animate-spin' : ''}`} />
                <span>{t.challengesPage.swap}</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Category Filter Pills ── */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 select-none">
          {filterTabs.map((tab) => {
            const isActive = selectedFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedFilter(tab.id)}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-[#a73605] text-white shadow-xs'
                    : tab.bg
                    ? `${tab.bg} border hover:opacity-90`
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab.emoji && <span>{tab.emoji}</span>}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Challenges List ── */}
        <div className="flex flex-col gap-4 mt-1">
          {filteredChallenges.map((item) => {
            // ── COMPLETED CARD ──
            if (item.status === 'completed') {
              return (
                <div
                  key={item.id}
                  onClick={() => handleOpenChallenge(item.id)}
                  className="w-full bg-white rounded-3xl border border-slate-100/90 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 flex flex-col gap-2 cursor-pointer hover:border-slate-200 transition-all select-none active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-full ${item.emojiBg} flex items-center justify-center text-2xl shadow-xs shrink-0`}>
                      {item.emoji}
                    </div>
                    {/* Stars */}
                    <div className="flex items-center gap-0.5 text-amber-400 text-sm">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <Star className="w-4 h-4 text-slate-200" />
                    </div>
                  </div>

                  <h2 className="text-lg font-black text-slate-900 tracking-tight mt-1">
                    {item.title}
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="pt-2 flex items-center justify-between border-t border-slate-50 mt-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#a73605]">
                      <CheckCircle2 className="w-4 h-4 fill-[#a73605] text-white" />
                      <span>{t.challengesPage.completed}</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#a73605]" />
                  </div>
                </div>
              );
            }

            // ── IN PROGRESS CARD ──
            if (item.status === 'in-progress') {
              return (
                <div
                  key={item.id}
                  onClick={() => handleOpenChallenge(item.id)}
                  className="w-full bg-white rounded-3xl border border-slate-100/90 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 flex flex-col gap-2 cursor-pointer hover:border-slate-200 transition-all select-none active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-full ${item.emojiBg} flex items-center justify-center text-2xl shadow-xs shrink-0`}>
                      {item.emoji}
                    </div>
                    {/* Stars */}
                    <div className="flex items-center gap-0.5 text-amber-400 text-sm">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    </div>
                  </div>

                  <h2 className="text-lg font-black text-slate-900 tracking-tight mt-1">
                    {item.title}
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">
                    {item.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden my-2">
                    <div
                      className="h-full bg-[#a73605] rounded-full transition-all duration-500"
                      style={{ width: `${item.progressPercent || 60}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-bold text-slate-700">
                      {t.challengesPage.inProgress}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenChallenge(item.id);
                      }}
                      className="bg-[#a73605] hover:bg-[#8e2e04] active:scale-95 text-white font-bold text-xs px-5 py-2 rounded-full shadow-xs transition-all cursor-pointer"
                    >
                      {t.challengesPage.resume}
                    </button>
                  </div>
                </div>
              );
            }

            // ── LOCKED CARD ──
            if (item.status === 'locked') {
              return (
                <div
                  key={item.id}
                  className="w-full bg-[#fef2f2]/60 border border-rose-100/80 rounded-3xl p-5 relative overflow-hidden flex flex-col gap-2 opacity-80 select-none"
                >
                  {/* Center Lock Capsule Overlay */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-xs shadow-md border border-slate-100 rounded-full px-3.5 py-4 flex items-center justify-center z-10">
                    <Lock className="w-5 h-5 text-slate-600 stroke-[2.2]" />
                  </div>

                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-full ${item.emojiBg} flex items-center justify-center text-2xl shadow-xs shrink-0 opacity-40`}>
                      {item.emoji}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 text-center">
                      {t.challengesPage.completePrevLevel}
                    </span>
                    <div className="flex items-center gap-0.5 text-slate-300 text-sm">
                      <Star className="w-4 h-4 text-slate-300" />
                      <Star className="w-4 h-4 text-slate-300" />
                      <Star className="w-4 h-4 text-slate-300" />
                    </div>
                  </div>

                  <h2 className="text-lg font-bold text-slate-400 tracking-tight mt-1">
                    {item.title}
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-slate-400 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="pt-3 flex items-center justify-between border-t border-rose-100/50 mt-1 text-xs font-semibold text-slate-400">
                    <span>{t.challengesPage.locked}</span>
                    <span>{t.challengesPage.unlocksAt} {item.unlockLevel}</span>
                  </div>
                </div>
              );
            }

            // ── NEW / AVAILABLE CARD ──
            return (
              <div
                key={item.id}
                onClick={() => handleOpenChallenge(item.id)}
                className="w-full bg-white rounded-3xl border border-slate-100/90 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 flex flex-col gap-2 cursor-pointer hover:border-slate-200 transition-all select-none active:scale-[0.99]"
              >
                <div className="flex items-start justify-between">
                  <div className={`w-12 h-12 rounded-full ${item.emojiBg} flex items-center justify-center text-2xl shadow-xs shrink-0`}>
                    {item.emoji}
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-400 text-sm">
                    <Star className="w-4 h-4 text-slate-200" />
                    <Star className="w-4 h-4 text-slate-200" />
                    <Star className="w-4 h-4 text-slate-200" />
                  </div>
                </div>

                <h2 className="text-lg font-black text-slate-900 tracking-tight mt-1">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">
                  {item.description}
                </p>

                <div className="pt-2 flex items-center justify-between border-t border-slate-50 mt-1">
                  <span className="text-xs font-bold text-[#a73605]">
                    {t.challengesPage.readyToPlay}
                  </span>
                  <button className="bg-[#a73605] hover:bg-[#8e2e04] active:scale-95 text-white font-bold text-xs px-5 py-2 rounded-full shadow-xs transition-all cursor-pointer">
                    {t.challengesPage.start}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Completion Count Badge ── */}
        <div className="flex justify-center pt-2 pb-1">
          <div className="bg-[#fee2e2]/90 text-[#991b1b] border border-rose-200/80 rounded-full px-6 py-1.5 text-xs font-extrabold shadow-xs">
            {progress.totalCompleted > 0 ? `${progress.totalCompleted}/30` : '12/30'} {t.challengesPage.completedSuffix}
          </div>
        </div>

      </div>
    </div>
  );
};

export default DailyChallengePage;
