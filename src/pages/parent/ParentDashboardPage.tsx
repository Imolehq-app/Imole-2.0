import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home,
  ListChecks,
  Award,
  Settings,
  Lock,
  ArrowRight,
  Crown,
  LogOut,
  ArrowLeft,
  ChevronDown,
  RefreshCw,
  Star,
  Plus,
  Download,
  ChevronRight,
  Target,
  AlertCircle,
  Flame,
  Clock,
  User,
  Mail,
  Phone,
  ShieldCheck,
  X,
  Sparkles,
  Globe,
} from 'lucide-react';
import type {
  ChildProgressSkillItem,
  BackendParentUser,
  LinkedChild,
  BackendCertificateItem,
  ShareCardData,
} from '../../types/parentApi';
import type { SupportedLanguage } from '../../types/i18n';
import { useParent } from '../../hooks/useParent';
import { useLanguage } from '../../hooks/useLanguage';
import { ParentProfileService } from '../../services/parentProfileService';
import { LinkChildModal } from '../../components/parent/LinkChildModal';
import { FocusAreaModal, type FocusSkill } from '../../components/parent/FocusAreaModal';

type Tab = 'home' | 'challenges' | 'certificates' | 'settings';

// ── Shared Header ─────────────────────────────────────────────────────────────
interface DashboardHeaderProps {
  parent: BackendParentUser | null;
  childName: string;
  isPremium: boolean;
  onUpgrade: () => void;
  childrenList: Array<LinkedChild>;
  selectedChildId: string | null;
  onSelectChild: (childId: string) => void;
  onOpenLinkModal: () => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  parent,
  childName,
  isPremium,
  onUpgrade,
  childrenList,
  selectedChildId,
  onSelectChild,
  onOpenLinkModal,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const hasChildren = childrenList.length > 0;
  const initial = hasChildren && childName && childName !== 'No Child Linked'
    ? childName.charAt(0).toUpperCase()
    : (parent?.name ? parent.name.charAt(0).toUpperCase() : 'P');

  return (
    <div className="relative flex items-center justify-between px-5 pt-5 pb-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-slate-300 to-slate-400 overflow-hidden flex items-center justify-center text-white text-lg font-bold shadow-sm">
          {initial}
        </div>
        <div className="relative">
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest leading-none">
            {hasChildren ? 'VIEWING CHILD' : 'PARENT PORTAL'}
          </p>
          {hasChildren ? (
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-1 mt-0.5 text-left cursor-pointer group"
            >
              <span className="text-sm font-bold text-slate-900 group-hover:text-[#B83806] transition-colors">{childName}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 stroke-[2.5]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLinkModal}
              className="flex items-center gap-1 mt-0.5 text-left cursor-pointer group text-xs font-bold text-[#B83806] hover:underline"
            >
              <span>+ Link Child Device</span>
            </button>
          )}

          {/* Child Switcher & Account Dropdown */}
          {isDropdownOpen && hasChildren && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
              <div className="absolute left-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 p-2.5 z-50 animate-in fade-in zoom-in-95">
                {/* Parent identity row */}
                <div className="px-3 py-2 bg-slate-50 rounded-xl mb-2 border border-slate-100">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <User className="w-3 h-3 text-[#B83806]" />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Parent Account</p>
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate">{parent?.name || 'Parent Account'}</p>
                  {parent?.email && <p className="text-[10px] text-slate-500 truncate">{parent.email}</p>}
                </div>

                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                  Select Child ({childrenList.length})
                </p>
                {childrenList.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => {
                      onSelectChild(c._id);
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      c._id === selectedChildId ? 'bg-[#FFF1ED] text-[#B83806]' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    {c._id === selectedChildId && <span className="w-2 h-2 rounded-full bg-[#B83806] shrink-0" />}
                  </button>
                ))}
                <div className="border-t border-slate-100 mt-1.5 pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onOpenLinkModal();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#B83806] hover:bg-[#FFF1ED] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Link Another Child</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {isPremium ? (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#B83806] text-white text-xs font-bold shadow-sm shadow-[#B83806]/20">
          <Crown className="w-3.5 h-3.5 text-amber-300" strokeWidth={2} />
          <span>PREMIUM</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={onUpgrade}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-slate-600 bg-white hover:border-[#B83806] hover:text-[#B83806] text-xs font-bold transition-colors cursor-pointer shadow-2xs"
        >
          <div className="w-3.5 h-3.5 rounded-full border border-slate-400 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          </div>
          <span>FREE PLAN</span>
        </button>
      )}
    </div>
  );
};

// ── Bottom Nav ────────────────────────────────────────────────────────────────
interface BottomNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const { t } = useLanguage();
  const tabs: { id: Tab; icon: React.ReactNode; label: string }[] = [
    { id: 'home', icon: <Home className="w-5 h-5 stroke-[1.8]" />, label: t.parentFlow.tabHome },
    { id: 'challenges', icon: <ListChecks className="w-5 h-5 stroke-[1.8]" />, label: t.parentFlow.tabChallenges },
    { id: 'certificates', icon: <Award className="w-5 h-5 stroke-[1.8]" />, label: t.parentFlow.tabCertificates },
    { id: 'settings', icon: <Settings className="w-5 h-5 stroke-[1.8]" />, label: t.parentFlow.tabSettings },
  ];
  return (
    <nav className="flex items-center justify-around px-2 py-3 bg-white border-t border-slate-100 safe-area-pb">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors cursor-pointer ${
              isActive ? 'text-[#B83806]' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {tab.icon}
            <span className="text-[10px] font-semibold">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

// ── PROGRESS SKELETON ─────────────────────────────────────────────────────────
const ProgressSkeleton: React.FC = () => (
  <div className="flex flex-col gap-4 px-5 pt-2 pb-6 animate-pulse" aria-label="Loading child progress">
    {/* Stat Cards Skeleton */}
    <div className="grid grid-cols-3 gap-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-2xl p-4 border border-slate-100 flex flex-col items-center">
          <div className="w-6 h-6 bg-slate-200 rounded-full mb-2" />
          <div className="w-10 h-6 bg-slate-200 rounded mb-1" />
          <div className="w-12 h-3 bg-slate-100 rounded" />
        </div>
      ))}
    </div>

    {/* Skill Breakdown Skeleton */}
    <div className="bg-white rounded-3xl border border-slate-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="w-28 h-4 bg-slate-200 rounded" />
        <div className="w-5 h-5 bg-slate-100 rounded-full" />
      </div>
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="flex justify-between">
              <div className="w-28 h-3.5 bg-slate-200 rounded" />
              <div className="w-10 h-3.5 bg-slate-100 rounded" />
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full" />
          </div>
        ))}
      </div>
    </div>

    {/* Submissions Skeleton */}
    <div className="bg-white rounded-3xl border border-slate-100 p-5">
      <div className="w-32 h-4 bg-slate-200 rounded mb-3" />
      <div className="w-full h-12 bg-slate-50 rounded-2xl" />
    </div>
  </div>
);

// ── PROGRESS ERROR CARD ──────────────────────────────────────────────────────
interface ProgressErrorCardProps {
  error: string;
  onRetry: () => void;
  isLoading: boolean;
}

const ProgressErrorCard: React.FC<ProgressErrorCardProps> = ({ error, onRetry, isLoading }) => (
  <div className="mx-5 my-2 bg-rose-50 border border-rose-200 rounded-3xl p-4 flex flex-col items-center text-center gap-2">
    <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
      <AlertCircle className="w-5 h-5 stroke-[2]" />
    </div>
    <div>
      <p className="text-xs font-bold text-rose-900">Failed to load child progress</p>
      <p className="text-[11px] text-rose-700 mt-0.5 max-w-xs">{error}</p>
    </div>
    <button
      type="button"
      onClick={onRetry}
      disabled={isLoading}
      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm mt-1"
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
      <span>Retry</span>
    </button>
  </div>
);

// ── EMPTY CHILDREN STATE ─────────────────────────────────────────────────────
interface EmptyChildrenStateProps {
  onOpenLinkModal: () => void;
}

const EmptyChildrenState: React.FC<EmptyChildrenStateProps> = ({ onOpenLinkModal }) => (
  <div className="flex flex-col items-center text-center px-6 py-10 my-4 mx-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
    <div className="w-16 h-16 rounded-3xl bg-[#FFF1ED] flex items-center justify-center text-2xl mb-4 text-[#B83806]">
      👶
    </div>
    <h3 className="text-base font-extrabold text-slate-900 mb-1">No Child Linked Yet</h3>
    <p className="text-xs text-slate-500 max-w-xs leading-relaxed mb-6">
      Connect your child&apos;s account using the 6-character linking code from their app&apos;s Settings to view their live learning progress, daily streak, and mastery across life skills.
    </p>
    <button
      type="button"
      onClick={onOpenLinkModal}
      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#B83806] hover:bg-[#9A2F05] text-white text-xs font-bold transition-all cursor-pointer shadow-sm shadow-[#B83806]/20"
    >
      <Plus className="w-4 h-4 stroke-[2.5]" />
      <span>Link Child Device</span>
    </button>
  </div>
);

// ── STAT CARDS ────────────────────────────────────────────────────────────────
interface StatCardsProps {
  totalCompleted: number;
  currentStreak: number;
  bestStreak: number;
  totalPoints: number;
}

const StatCards: React.FC<StatCardsProps> = ({ totalCompleted, currentStreak, bestStreak, totalPoints }) => (
  <div className="grid grid-cols-3 gap-3 px-5 pt-2 pb-4">
    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col items-center text-center">
      <span className="text-xl mb-1">📚</span>
      <span className="text-xl font-black text-slate-900">{totalCompleted}</span>
      <span className="text-[10px] font-medium text-slate-500 mt-0.5">Completed</span>
    </div>
    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col items-center text-center">
      <div className="flex items-center gap-1 text-xl mb-1">
        <Flame className="w-5 h-5 text-orange-500 fill-orange-500 stroke-orange-500" />
      </div>
      <span className="text-xl font-black text-slate-900">{currentStreak}d</span>
      <span className="text-[10px] font-medium text-slate-500 mt-0.5">
        {bestStreak > 0 ? `Best: ${bestStreak}d` : 'Streak'}
      </span>
    </div>
    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col items-center text-center">
      <span className="text-xl mb-1">⭐</span>
      <span className="text-xl font-black text-slate-900">{totalPoints}</span>
      <span className="text-[10px] font-medium text-slate-500 mt-0.5">Points</span>
    </div>
  </div>
);

// ── STREAK PROGRESS CARD ──────────────────────────────────────────────────────
interface StreakProgressCardProps {
  childName: string;
  currentStreak: number;
  bestStreak: number;
}

const StreakProgressCard: React.FC<StreakProgressCardProps> = ({
  childName,
  currentStreak,
  bestStreak,
}) => {
  const STREAK_DAYS = [1, 2, 3, 4, 5, 6, 7];
  // Calculate completed days within the current 7-day streak block
  const cycleDay = currentStreak > 0 ? ((currentStreak - 1) % 7) + 1 : 0;

  let message = `${childName} hasn't completed today's challenge yet. Remind them to keep their streak alive!`;
  if (currentStreak >= 7) {
    message = `🔥 Incredible! ${childName} has maintained a ${currentStreak}-day continuous streak!`;
  } else if (currentStreak >= 3) {
    message = `🔥 Great habit! ${childName} is on a ${currentStreak}-day streak and heading toward a full week!`;
  } else if (currentStreak > 0) {
    message = `⚡ Good start! ${childName} is building a daily learning habit (next milestone: 3 days).`;
  }

  return (
    <div className="mx-5 mb-4 bg-gradient-to-br from-amber-500 via-[#B83806] to-[#9A2F05] rounded-3xl p-5 text-white shadow-md relative overflow-hidden">
      <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-xl pointer-events-none" />

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-amber-200">
            <Flame className="w-4 h-4 fill-orange-300 text-orange-300" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider text-amber-200">Daily Streak Progress</p>
            <p className="text-sm font-black">{currentStreak} {currentStreak === 1 ? 'Day' : 'Days'} Active</p>
          </div>
        </div>
        {bestStreak > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-bold text-amber-100 border border-white/20">
            Record: {bestStreak}d
          </span>
        )}
      </div>

      <p className="text-xs text-amber-100/95 font-medium mb-3.5 leading-snug">
        {message}
      </p>

      {/* 7-Day Streak Track */}
      <div className="relative flex items-center justify-between w-full select-none pt-1">
        {STREAK_DAYS.map((day, idx) => {
          const filled = cycleDay >= day;
          const isLast = idx === STREAK_DAYS.length - 1;
          const nextFilled = cycleDay > day;

          return (
            <React.Fragment key={day}>
              <div
                className={`relative z-10 flex flex-col items-center justify-center w-7 h-7 rounded-full text-[10px] font-black transition-all ${
                  filled
                    ? 'bg-white text-[#B83806] shadow-sm scale-105'
                    : 'bg-white/20 text-amber-200/80 border border-white/20 font-bold'
                }`}
              >
                {day}
              </div>

              {!isLast && (
                <div
                  className={`flex-1 h-1 mx-1 rounded-full transition-all ${
                    nextFilled ? 'bg-white' : 'bg-white/20'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
      <div className="flex justify-between items-center text-[9px] font-bold text-amber-200/80 uppercase tracking-widest mt-1.5 px-0.5">
        <span>Day 1</span>
        <span>Day 7 Goal</span>
      </div>
    </div>
  );
};

// ── SUBMISSIONS / ACTIVITY SECTION ────────────────────────────────────────────
interface SubmissionsSectionProps {
  childName: string;
  submissions: any[];
}

const SubmissionsSection: React.FC<SubmissionsSectionProps> = ({ childName, submissions }) => (
  <div className="mx-5 bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-4">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-bold text-slate-900">Recent Submissions</h3>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
        {submissions.length > 0 ? `${submissions.length} Total` : 'Live Activity'}
      </span>
    </div>

    {submissions.length > 0 ? (
      <div className="flex flex-col gap-3">
        {submissions.slice(0, 5).map((sub, idx) => {
          const isCorrect = sub.isCorrect ?? true;
          const title = sub.question || sub.title || sub.challengeName || `Challenge #${idx + 1}`;
          const dateStr = sub.submittedAt || sub.createdAt || sub.date || 'Recently';

          return (
            <div key={sub._id || idx} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  <span className="text-xs font-black">{isCorrect ? '✓' : '✗'}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{title}</p>
                  <p className="text-[10px] text-slate-400 font-medium">{dateStr}</p>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                {isCorrect ? 'Correct' : 'Needs Review'}
              </span>
            </div>
          );
        })}
      </div>
    ) : (
      <div className="py-5 px-4 text-center flex flex-col items-center">
        <div className="w-9 h-9 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 mb-2">
          <Clock className="w-4 h-4 stroke-[1.8]" />
        </div>
        <p className="text-xs font-bold text-slate-700">No recent submissions recorded</p>
        <p className="text-[11px] text-slate-400 mt-0.5 max-w-[220px]">
          Completed activities and quiz submissions from {childName}&apos;s device will appear here.
        </p>
      </div>
    )}
  </div>
);

// ── FORMAT SKILL HELPER ───────────────────────────────────────────────────────
const formatSkillItem = (item: ChildProgressSkillItem) => {
  const name = item.skill?.name || 'Skill';
  const completed = item.challengesCompleted || 0;
  const score = item.score || 0;
  const pct = Math.min(100, Math.max(0, Math.round((completed / 10) * 100)));

  let badge = 'Not Started';
  let badgeClass = 'bg-slate-100 text-slate-600';
  let barColor = 'bg-[#B83806]';

  if (pct >= 80) {
    badge = 'Mastered';
    badgeClass = 'bg-emerald-50 text-emerald-700';
    barColor = 'bg-emerald-500';
  } else if (pct >= 40) {
    badge = 'Strong';
    badgeClass = 'bg-sky-50 text-sky-700';
    barColor = 'bg-sky-500';
  } else if (completed > 0 || score > 0) {
    badge = 'Practicing';
    badgeClass = 'bg-amber-50 text-amber-700';
    barColor = 'bg-amber-500';
  }

  return { name, pct, score, completed, badge, badgeClass, barColor };
};

// ── HOME TAB (FREE) ───────────────────────────────────────────────────────────
interface FreeHomeTabProps {
  childName: string;
  totalCompleted: number;
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  skills: ChildProgressSkillItem[];
  recentSubmissions: any[];
  isLoadingProgress: boolean;
  progressError: string | null;
  onRefresh: () => void;
  onUpgrade: () => void;
}

const FreeHomeTab: React.FC<FreeHomeTabProps> = ({
  childName,
  totalCompleted,
  totalPoints,
  currentStreak,
  bestStreak,
  skills,
  recentSubmissions,
  isLoadingProgress,
  progressError,
  onRefresh,
  onUpgrade,
}) => {
  if (isLoadingProgress) {
    return <ProgressSkeleton />;
  }

  return (
    <div className="flex flex-col gap-0 flex-1 overflow-y-auto pb-4">
      {progressError && (
        <ProgressErrorCard error={progressError} onRetry={onRefresh} isLoading={isLoadingProgress} />
      )}

      <StatCards
        totalCompleted={totalCompleted}
        currentStreak={currentStreak}
        bestStreak={bestStreak}
        totalPoints={totalPoints}
      />

      <StreakProgressCard
        childName={childName}
        currentStreak={currentStreak}
        bestStreak={bestStreak}
      />

      {/* Skill Breakdown (Freemium: Preview + Lock) */}
      <div className="mx-5 bg-white rounded-3xl border border-slate-100 shadow-sm mb-4 overflow-hidden">
        <div className="p-5 pb-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Skill Breakdown</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoadingProgress}
                className="text-slate-400 hover:text-[#B83806] transition-colors cursor-pointer"
                title="Refresh progress"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingProgress ? 'animate-spin text-[#B83806]' : ''}`} />
              </button>
              <Lock className="w-4 h-4 text-slate-400 stroke-[1.8]" />
            </div>
          </div>

          {skills.length === 0 ? (
            <div className="py-6 px-4 text-center flex flex-col items-center">
              <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 mb-2">
                <Target className="w-5 h-5 stroke-[1.8]" />
              </div>
              <p className="text-xs font-bold text-slate-700">No skill activity recorded yet</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[220px]">
                When {childName} completes skill challenges in the app, their progress will appear here.
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Display top skill */}
              {skills.slice(0, 1).map((s) => {
                const visual = formatSkillItem(s);
                return (
                  <div key={visual.name} className="mb-4">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">{visual.name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${visual.badgeClass}`}>
                          {visual.badge}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-700">{visual.pct}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${visual.barColor} rounded-full transition-all`} style={{ width: `${visual.pct}%` }} />
                    </div>
                  </div>
                );
              })}

              {/* Blurred teaser for additional skills */}
              <div className="flex flex-col gap-3 blur-xs pointer-events-none select-none opacity-40" aria-hidden>
                {['Basic Finance', 'Speaking & Communication'].map((name, i) => (
                  <div key={name} className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-700 w-28 shrink-0">{name}</span>
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#B83806] rounded-full" style={{ width: i === 0 ? '45%' : '60%' }} />
                    </div>
                    <span className="text-xs font-bold text-slate-800 w-8 text-right">--</span>
                  </div>
                ))}
              </div>

              {/* Unlock Overlay */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col items-center justify-center text-center gap-1.5">
                <p className="text-xs font-bold text-slate-900">Unlock full skill analytics</p>
                <p className="text-[11px] text-slate-500 max-w-[200px]">
                  See {childName}&apos;s progress across every life skill category.
                </p>
                <button
                  type="button"
                  onClick={onUpgrade}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B83806] rounded-full text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors cursor-pointer mt-1"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-300 stroke-amber-300" />
                  <span>Upgrade to Premium</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <SubmissionsSection childName={childName} submissions={recentSubmissions} />
    </div>
  );
};

// ── HOME TAB (PREMIUM) ────────────────────────────────────────────────────────
interface PremiumHomeTabProps {
  childName: string;
  totalCompleted: number;
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  skills: ChildProgressSkillItem[];
  recentSubmissions: any[];
  isLoadingProgress: boolean;
  progressError: string | null;
  onRefresh: () => void;
  currentFocus: string;
  onOpenFocusModal: () => void;
}

const PremiumHomeTab: React.FC<PremiumHomeTabProps> = ({
  childName,
  totalCompleted,
  totalPoints,
  currentStreak,
  bestStreak,
  skills,
  recentSubmissions,
  isLoadingProgress,
  progressError,
  onRefresh,
  currentFocus,
  onOpenFocusModal,
}) => {
  if (isLoadingProgress) {
    return <ProgressSkeleton />;
  }

  return (
    <div className="flex flex-col gap-0 flex-1 overflow-y-auto pb-4">
      {progressError && (
        <ProgressErrorCard error={progressError} onRetry={onRefresh} isLoading={isLoadingProgress} />
      )}

      <StatCards
        totalCompleted={totalCompleted}
        currentStreak={currentStreak}
        bestStreak={bestStreak}
        totalPoints={totalPoints}
      />

      <StreakProgressCard
        childName={childName}
        currentStreak={currentStreak}
        bestStreak={bestStreak}
      />

      {/* Skill Breakdown (Unlocked) */}
      <div className="mx-5 bg-white rounded-3xl border border-slate-100 shadow-sm mb-4 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900">Skill Breakdown</h3>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoadingProgress}
            className="text-slate-400 hover:text-[#B83806] transition-colors cursor-pointer"
            title="Refresh progress"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingProgress ? 'animate-spin text-[#B83806]' : ''}`} />
          </button>
        </div>

        {skills.length === 0 ? (
          <div className="py-6 px-4 text-center flex flex-col items-center">
            <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 mb-2">
              <Target className="w-5 h-5 stroke-[1.8]" />
            </div>
            <p className="text-xs font-bold text-slate-700">No skill activity recorded yet</p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-[220px]">
              When {childName} completes skill challenges in the app, their breakdown will appear here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {skills.map((item) => {
              const visual = formatSkillItem(item);
              return (
                <div key={visual.name} className="w-full text-left">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">{visual.name}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${visual.badgeClass}`}>
                        {visual.badge}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-700">{visual.pct}%</span>
                      <span className="text-[10px] font-medium text-slate-400">({visual.score} pts)</span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${visual.barColor} rounded-full transition-all`} style={{ width: `${visual.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Set Focus Area button */}
        <button
          type="button"
          onClick={onOpenFocusModal}
          className="mt-5 w-full py-3 rounded-2xl bg-[#FFF1ED] text-[#B83806] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#FBCBB7] transition-colors cursor-pointer"
        >
          <Target className="w-4 h-4 stroke-[1.8]" />
          <span>Set a Focus Area for {childName}</span>
        </button>
      </div>

      {/* Current Focus row */}
      <div className="mx-5 bg-white rounded-3xl border border-slate-100 shadow-sm px-4 py-3.5 flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-full bg-[#FFF1ED] flex items-center justify-center shrink-0">
          <Target className="w-4 h-4 text-[#B83806] stroke-[1.8]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">CURRENT FOCUS</p>
          <p className="text-sm font-bold text-slate-900 mt-0.5">{currentFocus}</p>
        </div>
        <button
          type="button"
          onClick={onOpenFocusModal}
          className="text-sm font-bold text-[#B83806] hover:underline cursor-pointer shrink-0"
        >
          Change
        </button>
      </div>

      <SubmissionsSection childName={childName} submissions={recentSubmissions} />
    </div>
  );
};

// ── CHALLENGES TAB (FREE) ─────────────────────────────────────────────────────
interface FreeChallengesTabProps {
  childName: string;
  challengeHistory: { _id: string; question?: string; isCorrect: boolean; submittedAt: string }[];
  onUpgrade: () => void;
}

const FreeChallengesTab: React.FC<FreeChallengesTabProps> = ({ childName, challengeHistory, onUpgrade }) => {
  const items = challengeHistory.map((c) => ({ ...c, question: c.question ?? 'Challenge' }));
  const totalCount = items.length;
  const correctCount = items.filter((c) => c.isCorrect).length;
  const wrongCount = items.filter((c) => !c.isCorrect).length;

  return (
    <div className="flex flex-col flex-1 overflow-y-auto pb-4">
      <div className="px-5 pt-2 pb-4">
        <h2 className="text-xl font-extrabold text-slate-900">Challenges</h2>
        <p className="text-xs text-slate-500 font-medium mt-0.5">{childName}&apos;s challenge activity</p>
      </div>

      {totalCount > 0 ? (
        <>
          <div className="flex gap-3 px-5 mb-4">
            {[{ label: 'TOTAL', value: totalCount, color: 'text-slate-900' }, { label: 'CORRECT', value: correctCount, color: 'text-emerald-600' }, { label: 'WRONG', value: wrongCount, color: 'text-rose-600' }].map(({ label, value, color }) => (
              <div key={label} className="flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm py-3 flex flex-col items-center">
                <span className={`text-lg font-black ${color}`}>{value}</span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 px-5 mb-4">
            {items.map((item) => (
              <div key={item._id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-4 pt-4 pb-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.question}</p>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">{item.submittedAt}</p>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${item.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                    {item.isCorrect ? 'Correct' : 'Wrong'}
                  </span>
                </div>
                <div className="border-t border-slate-50 px-4 py-2.5 flex items-center gap-2 text-slate-400">
                  <Lock className="w-3.5 h-3.5 stroke-[2]" />
                  <span className="text-xs font-medium">Upgrade to view answer</span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center text-center py-10 px-6 mx-5 bg-white rounded-3xl border border-slate-100 shadow-sm mb-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 mb-3">
            <ListChecks className="w-6 h-6 stroke-[1.8]" />
          </div>
          <p className="text-sm font-bold text-slate-800">No challenge history recorded yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Once {childName} solves challenges in the app, their answers and results will appear here.
          </p>
        </div>
      )}

      <div className="bg-[#B83806] rounded-3xl p-5 mx-5 mb-4">
        <div className="flex items-start justify-between mb-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <Star className="w-5 h-5 text-amber-300 fill-amber-300" />
          </div>
          <span className="text-[10px] font-black text-white/70 uppercase tracking-widest">PREMIUM</span>
        </div>
        <h3 className="text-white font-bold text-base mb-1">See every answer &amp; correction</h3>
        <p className="text-white/80 text-xs font-medium mb-4">Learn exactly where {childName} struggles.</p>
        <button type="button" onClick={onUpgrade} className="w-full py-3 bg-white rounded-2xl text-[#B83806] font-bold text-sm hover:bg-slate-50 active:scale-[0.99] transition-all cursor-pointer">
          Upgrade to Premium
        </button>
      </div>
    </div>
  );
};

// ── CHALLENGES TAB (PREMIUM) ──────────────────────────────────────────────────
interface PremiumChallengesTabProps {
  childName: string;
  challengeHistory?: { _id: string; question?: string; isCorrect: boolean; submittedAt: string }[];
}

const PremiumChallengesTab: React.FC<PremiumChallengesTabProps> = ({ childName, challengeHistory = [] }) => {
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong'>('all');
  const items = filter === 'all' ? challengeHistory
    : filter === 'correct' ? challengeHistory.filter((c) => c.isCorrect)
    : challengeHistory.filter((c) => !c.isCorrect);

  const total = challengeHistory.length;
  const correct = challengeHistory.filter((c) => c.isCorrect).length;
  const wrong = challengeHistory.filter((c) => !c.isCorrect).length;

  return (
    <div className="flex flex-col flex-1 overflow-y-auto pb-4">
      <div className="px-5 pt-2 pb-4">
        <h2 className="text-xl font-extrabold text-slate-900">All Challenges</h2>
        <p className="text-xs text-slate-500 font-medium mt-0.5">Full history &amp; corrections</p>
      </div>

      {total > 0 ? (
        <>
          <div className="flex gap-2 px-5 mb-4">
            {([['all', `All (${total})`], ['correct', `Correct (${correct})`], ['wrong', `Wrong (${wrong})`]] as const).map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filter === f ? 'bg-[#B83806] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:border-[#B83806] hover:text-[#B83806]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4 px-5 pb-4">
            {items.map((item) => (
              <div key={item._id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.question || 'Challenge Question'}</p>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">{item.submittedAt}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                    {item.isCorrect ? 'Correct' : 'Needs Review'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center text-center py-10 px-6 mx-5 bg-white rounded-3xl border border-slate-100 shadow-sm mb-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 mb-3">
            <ListChecks className="w-6 h-6 stroke-[1.8]" />
          </div>
          <p className="text-sm font-bold text-slate-800">No challenge history recorded yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Completed challenges and quiz submissions from {childName}&apos;s device will appear here.
          </p>
        </div>
      )}
    </div>
  );
};

// ── CERTIFICATES & ACHIEVEMENTS TAB ───────────────────────────────────────────

/**
 * Validates that a fileUrl uses HTTPS protocol before opening or rendering it as a link.
 * Rejects insecure http:, javascript:, data:, file:, vbscript:, and malformed strings.
 */
function isSecureFileUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface CertificateDetailsModalProps {
  certificate: BackendCertificateItem | null;
  childName: string;
  onClose: () => void;
}

const CertificateDetailsModal: React.FC<CertificateDetailsModalProps> = ({
  certificate,
  childName,
  onClose,
}) => {
  if (!certificate) return null;

  const skillName =
    typeof certificate.skillId === 'object' && certificate.skillId !== null
      ? certificate.skillId.name || certificate.skillId.slug
      : typeof certificate.skillId === 'string'
      ? certificate.skillId
      : null;

  const formattedDate = certificate.issuedAt
    ? new Date(certificate.issuedAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const isSecure = isSecureFileUrl(certificate.fileUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 flex flex-col items-center relative text-center">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center mb-4 shadow-sm text-amber-600">
          <Award className="w-8 h-8 stroke-[2.2]" />
        </div>

        <p className="text-[10px] font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-3 py-1 rounded-full mb-2">
          Verified Achievement
        </p>

        <h3 className="text-lg font-black text-slate-900 leading-snug mb-1">
          {certificate.title}
        </h3>

        <p className="text-xs text-slate-500 font-medium mb-4">
          Awarded to <span className="font-bold text-slate-800">{childName}</span>
        </p>

        <div className="w-full bg-slate-50 rounded-2xl p-4 text-left flex flex-col gap-2.5 mb-5 border border-slate-100 text-xs">
          {skillName && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Skill Area</span>
              <span className="font-bold text-slate-800">{skillName}</span>
            </div>
          )}

          {formattedDate && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Date Earned</span>
              <span className="font-bold text-slate-800">{formattedDate}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Certificate ID</span>
            <span className="font-mono text-[10px] text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200 truncate max-w-[150px]">
              {certificate._id}
            </span>
          </div>
        </div>

        {isSecure && certificate.fileUrl ? (
          <a
            href={certificate.fileUrl.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-2xl bg-[#B83806] text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors flex items-center justify-center gap-2 shadow-sm shadow-[#B83806]/20 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>View / Download Document</span>
          </a>
        ) : (
          <p className="text-[11px] text-slate-400 italic">
            Official certificate record verified on Imole. Digital document generation is managed directly through the child app.
          </p>
        )}
      </div>
    </div>
  );
};

export interface CertificatesTabProps {
  childName: string;
  selectedChildId: string | null;
  certificates: BackendCertificateItem[];
  isLoadingCertificates: boolean;
  certificatesError: string | null;
  onRefreshCertificates: () => void;
  shareCardData: ShareCardData | null;
  shareCardError?: string | null;
  isLoadingShareCard: boolean;
  isPremium: boolean;
  onUpgrade: () => void;
  totalCompleted: number;
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  certificatesCount: number;
  topSkill: string | null;
}

const CertificatesView: React.FC<CertificatesTabProps> = ({
  childName,
  selectedChildId,
  certificates,
  isLoadingCertificates,
  certificatesError,
  onRefreshCertificates,
  shareCardData,
  shareCardError,
  isLoadingShareCard,
  isPremium,
  onUpgrade,
  totalCompleted,
  totalPoints,
  currentStreak,
  bestStreak,
  certificatesCount,
  topSkill,
}) => {
  const [selectedCert, setSelectedCert] = useState<BackendCertificateItem | null>(null);

  // Filter strictly by selectedChildId if childId is present on certificate items,
  // ensuring the view displays only certificates belonging to the active child.
  const childCertificates = useMemo(() => {
    if (!selectedChildId) return certificates;
    return certificates.filter((cert) => !cert.childId || cert.childId === selectedChildId);
  }, [certificates, selectedChildId]);

  return (
    <div className="flex flex-col flex-1 overflow-y-auto pb-4">
      <div className="px-5 pt-2 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Certificates & Achievements</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">{childName}&apos;s verified credentials</p>
          </div>
          <button
            type="button"
            onClick={onRefreshCertificates}
            disabled={isLoadingCertificates || isLoadingShareCard}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Refresh certificates and achievements"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingCertificates || isLoadingShareCard ? 'animate-spin text-[#B83806]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Achievements Share Card Overview */}
      <div className="mx-5 mb-4 bg-gradient-to-br from-amber-500 via-[#B83806] to-[#9A2F05] rounded-3xl p-5 text-white shadow-md relative overflow-hidden">
        <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 pointer-events-none blur-2xl" />

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-amber-200">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-amber-200">Achievements Card</p>
              {isLoadingShareCard && !shareCardData ? (
                <div className="h-4 w-24 bg-white/20 rounded animate-pulse mt-0.5" />
              ) : (
                <p className="text-sm font-black truncate max-w-[160px]">{shareCardData?.name || childName}</p>
              )}
            </div>
          </div>
          {topSkill && (
            <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-bold text-amber-100 border border-white/20 truncate max-w-[120px]">
              Top: {topSkill}
            </span>
          )}
        </div>

        {shareCardError && !shareCardData ? (
          <p className="text-xs text-amber-100/80 italic mb-2">Detailed achievement metrics temporarily unavailable.</p>
        ) : null}

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/10">
            <div className="flex items-center justify-center gap-1 text-amber-200 mb-0.5">
              <Award className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Certs</span>
            </div>
            <p className="text-base font-black">{certificatesCount}</p>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/10">
            <div className="flex items-center justify-center gap-1 text-amber-200 mb-0.5">
              <Target className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Tasks</span>
            </div>
            <p className="text-base font-black">{totalCompleted}</p>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/10">
            <div className="flex items-center justify-center gap-1 text-amber-200 mb-0.5">
              <Flame className="w-3.5 h-3.5 text-orange-300" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Streak</span>
            </div>
            <p className="text-base font-black">{currentStreak}d</p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-amber-100/90 font-medium px-1">
          <span>Total Points: <strong className="text-white">{totalPoints}</strong></span>
          <span>Best Streak: <strong className="text-white">{bestStreak} days</strong></span>
        </div>
      </div>

      {/* Certificates Section Header */}
      <div className="px-5 mb-2 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Earned Certificates ({childCertificates.length})
        </p>
      </div>

      {/* Loading Skeletons */}
      {isLoadingCertificates && childCertificates.length === 0 && (
        <div className="flex flex-col gap-3 px-5 mb-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-3xl border border-slate-100 p-4 flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="h-4 bg-slate-100 rounded w-3/4 mb-2" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoadingCertificates && certificatesError && (
        <div className="mx-5 mb-4 bg-red-50 border border-red-200 rounded-3xl p-5 flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600 mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-900 mb-1">Failed to Load Certificates</p>
          <p className="text-xs text-slate-600 mb-3 max-w-xs">{certificatesError}</p>
          <button
            type="button"
            onClick={onRefreshCertificates}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#B83806] text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoadingCertificates && !certificatesError && childCertificates.length === 0 && (
        <div className="mx-5 mb-4 bg-white rounded-3xl border border-slate-100 shadow-sm p-6 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center text-amber-500 mb-3">
            <Award className="w-8 h-8 stroke-[1.8]" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 mb-1">No Certificates Earned Yet</h3>
          <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
            {childName} has not earned any certificates yet. Certificates are issued automatically as milestones and skill categories are completed in the child app.
          </p>
        </div>
      )}

      {/* Real Certificates List */}
      {!isLoadingCertificates && childCertificates.length > 0 && (
        <div className="flex flex-col gap-3 px-5 mb-4">
          {childCertificates.map((cert) => {
            const skillName =
              typeof cert.skillId === 'object' && cert.skillId !== null
                ? cert.skillId.name || cert.skillId.slug
                : typeof cert.skillId === 'string'
                ? cert.skillId
                : null;

            const formattedDate = cert.issuedAt
              ? new Date(cert.issuedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : null;

            const isSecure = isSecureFileUrl(cert.fileUrl);

            return (
              <div
                key={cert._id}
                onClick={() => setSelectedCert(cert)}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 flex items-center gap-3.5 hover:border-amber-200 active:scale-[0.99] transition-all cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-50 group-hover:bg-amber-100 flex items-center justify-center shrink-0 text-amber-600 transition-colors">
                  <Award className="w-6 h-6 stroke-[1.8]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate group-hover:text-[#B83806] transition-colors">
                    {cert.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-medium">
                    {skillName && <span className="truncate">{skillName}</span>}
                    {skillName && formattedDate && <span>•</span>}
                    {formattedDate && <span>{formattedDate}</span>}
                  </div>
                </div>
                {isSecure && cert.fileUrl ? (
                  <a
                    href={cert.fileUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="w-9 h-9 rounded-full bg-[#FFF1ED] flex items-center justify-center text-[#B83806] hover:bg-[#FBCBB7] transition-colors cursor-pointer shrink-0"
                    aria-label="Download Certificate"
                  >
                    <Download className="w-4 h-4 stroke-[2]" />
                  </a>
                ) : (
                  <div className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-slate-600 transition-colors shrink-0">
                    <ChevronRight className="w-4 h-4 stroke-[2]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Non-Premium Upgrade Banner */}
      {!isPremium && (
        <div className="mx-5 mb-4 bg-gradient-to-br from-[#FFF1ED] to-[#FFE4DC] border border-[#FBCBB7] rounded-3xl p-4.5 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-full bg-[#B83806] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Crown className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Unlock All Learning Insights</p>
              <p className="text-[11px] text-slate-600">Upgrade to Premium to link up to 10 children and set custom learning priorities.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onUpgrade}
            className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#B83806] text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors cursor-pointer shadow-sm shadow-[#B83806]/20"
          >
            Upgrade to Premium
          </button>
        </div>
      )}

      {/* Certificate Details Modal */}
      <CertificateDetailsModal
        certificate={selectedCert}
        childName={childName}
        onClose={() => setSelectedCert(null)}
      />
    </div>
  );
};

export const FreeCertificatesTab: React.FC<CertificatesTabProps> = (props) => (
  <CertificatesView {...props} />
);

export const PremiumCertificatesTab: React.FC<CertificatesTabProps> = (props) => (
  <CertificatesView {...props} />
);

// ── SETTINGS TAB ──────────────────────────────────────────────────────────────
interface SettingsTabProps {
  parent: BackendParentUser | null;
  childName: string;
  isPremium: boolean;
  entitlements: import('../../types/parentApi').ParentEntitlements;
  childrenCount: number;
  childrenList: LinkedChild[];
  selectedChildId: string | null;
  onSelectChild: (id: string) => void;
  onOpenLinkModal: () => void;
  onLogout: () => void;
  onBackToChild: () => void;
  onChangePin: () => void;
  onUpgrade: () => void;
  onCancelSubscription: () => Promise<void>;
  isCancelling: boolean;
}

const SettingsTab: React.FC<SettingsTabProps> = ({
  parent,
  childName,
  isPremium,
  entitlements,
  childrenCount,
  childrenList,
  selectedChildId,
  onSelectChild,
  onOpenLinkModal,
  onLogout,
  onBackToChild,
  onChangePin,
  onUpgrade,
  onCancelSubscription,
  isCancelling,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const langOptions: { id: SupportedLanguage; label: string }[] = [
    { id: 'en', label: t.aboutYourself.langEnglish },
    { id: 'pcm', label: t.aboutYourself.langPidgin },
    { id: 'yo', label: t.aboutYourself.langYoruba },
  ];

  return (
  <div className="flex flex-col flex-1 overflow-y-auto pb-4">
    <div className="px-5 pt-2 pb-4">
      <h2 className="text-xl font-extrabold text-slate-900">Settings &amp; Account</h2>
      <p className="text-xs text-slate-500 font-medium mt-0.5">Manage your parent profile, children, and subscription</p>
    </div>

    {/* Parent Account Card */}
    <div className="mx-5 mb-5 bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">PARENT ACCOUNT</span>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
          <ShieldCheck className="w-3 h-3 stroke-[2.5]" />
          Active Session
        </span>
      </div>

      <div className="flex items-center gap-3.5">
        <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#B83806] to-[#e64a19] flex items-center justify-center text-white text-xl font-black shadow-md shadow-[#B83806]/20 shrink-0">
          {(parent?.name || 'Parent').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-extrabold text-slate-900 truncate">
            {parent?.name || 'Parent Account'}
          </h3>
          {parent?.email && (
            <p className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 truncate">
              <Mail className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{parent.email}</span>
            </p>
          )}
          {parent?.phone && (
            <p className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 truncate">
              <Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>{parent.phone}</span>
            </p>
          )}
        </div>
      </div>
    </div>

    {/* Linked Children Card */}
    <div className="mx-5 mb-5 bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          LINKED CHILDREN ({childrenCount})
        </span>
        <button
          type="button"
          onClick={onOpenLinkModal}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#B83806] hover:text-[#9A2F05] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Link Child</span>
        </button>
      </div>

      {childrenList.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          {childrenList.map((c) => {
            const isSelected = c._id === selectedChildId;
            return (
              <div
                key={c._id}
                className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                  isSelected ? 'bg-[#FFF8F6] border-[#FBCBB7]' : 'bg-slate-50 border-slate-100'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                    isSelected ? 'bg-[#B83806] text-white shadow-xs' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{c.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {c.UserName ? `@${c.UserName}` : ''} {c.age ? `• Age ${c.age}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isSelected ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FFF1ED] text-[#B83806] border border-[#FBCBB7]">
                      Viewing
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectChild(c._id)}
                      className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#B83806] hover:text-[#B83806] transition-colors cursor-pointer"
                    >
                      Switch
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-4 px-2">
          <p className="text-xs font-semibold text-slate-700">No children linked to this parent account</p>
          <p className="text-[11px] text-slate-400 mt-0.5 mb-3">
            Connect your child&apos;s device using their 6-character linking code.
          </p>
          <button
            type="button"
            onClick={onOpenLinkModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B83806] text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Link Child Device</span>
          </button>
        </div>
      )}
    </div>

    {/* Plan Summary Card */}
    <div className="mx-5 mb-5 bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">SUBSCRIPTION PLAN</span>
        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
          isPremium ? 'bg-amber-100 text-amber-900 border border-amber-200' : 'bg-slate-100 text-slate-600'
        }`}>
          {isPremium ? 'Premium Active' : 'Freemium Plan'}
        </span>
      </div>

      <div className="flex items-baseline justify-between">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            {isPremium ? 'Family Premium' : 'Free Starter'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {childrenCount} of {entitlements.maxChildren} allowed child slot{entitlements.maxChildren > 1 ? 's' : ''} used
          </p>
        </div>
        {!isPremium && (
          <button
            type="button"
            onClick={onUpgrade}
            className="px-3.5 py-2 rounded-xl bg-[#B83806] text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors cursor-pointer"
          >
            Upgrade
          </button>
        )}
      </div>

      {/* Cancellation with Grace Period Notice */}
      {entitlements.isCancelledWithGracePeriod && entitlements.expiresAt && (
        <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
          <p className="font-bold">Cancellation Scheduled</p>
          <p className="text-[11px] text-amber-700 mt-0.5">
            Your auto-renewal is cancelled. Full Premium access remains active until your current period ends on{' '}
            <span className="font-bold">{new Date(entitlements.expiresAt).toLocaleDateString()}</span>.
          </p>
        </div>
      )}

      {/* Cancel Auto-Renewal Button for Active Premium */}
      {isPremium && !entitlements.isCancelledWithGracePeriod && (
        <div className="mt-4 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={isCancelling}
            onClick={onCancelSubscription}
            className="text-xs font-semibold text-slate-400 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-60"
          >
            {isCancelling ? 'Cancelling renewal...' : 'Cancel automatic renewal'}
          </button>
        </div>
      )}
    </div>

    {/* Freemium Upgrade Banner */}
    {!isPremium && (
      <button
        type="button"
        onClick={onUpgrade}
        className="w-full text-left bg-[#B83806] rounded-3xl mx-5 p-5 mb-5 cursor-pointer hover:bg-[#9A2F05] transition-colors active:scale-[0.99]"
        style={{ width: 'calc(100% - 2.5rem)' }}
      >
        <div className="flex items-start justify-between">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center mb-3">
            <Crown className="w-5 h-5 text-amber-300" />
          </div>
          <ArrowRight className="w-5 h-5 text-white/70 mt-1 stroke-[2]" />
        </div>
        <h3 className="text-white font-bold text-base mb-1">Upgrade to Premium</h3>
        <p className="text-white/80 text-xs font-medium">Link multiple children &amp; personalize focus areas.</p>
      </button>
    )}

    {/* Language Selector Card */}
    <div className="mx-5 mb-5 bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <Globe className="w-4 h-4 text-[#B83806]" />
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          {t.common.language}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {langOptions.map((opt) => {
          const isSelected = language === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setLanguage(opt.id);
                ParentProfileService.updateLanguage(opt.id);
              }}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#B83806] text-white shadow-xs'
                  : 'bg-[#FFF8F6] border border-[#FBCBB7] text-slate-700 hover:bg-[#FFF1ED]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>

    {/* Account actions */}
    <div className="mx-5 mb-4">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">SECURITY &amp; ACCESS</p>
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <button type="button" onClick={onChangePin} className="w-full flex items-center justify-between px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer border-b border-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#FFF1ED] flex items-center justify-center">
              <Lock className="w-4 h-4 text-[#B83806] stroke-[1.8]" />
            </div>
            <span className="text-sm font-semibold text-slate-900">Change Parent PIN</span>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 stroke-[2]" />
        </button>
        <button type="button" onClick={onBackToChild} className="w-full flex items-center gap-3 px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer">
          <div className="w-8 h-8 rounded-xl bg-[#FFF1ED] flex items-center justify-center">
            <ArrowLeft className="w-4 h-4 text-[#B83806] stroke-[1.8]" />
          </div>
          <span className="text-sm font-semibold text-slate-900">Back to Child App</span>
        </button>
      </div>
    </div>

    {/* Viewing pill */}
    <div className="mx-5 mb-4">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">CURRENTLY VIEWING</p>
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm px-4 py-3 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-300 to-slate-400 flex items-center justify-center text-white text-sm font-bold">
          {childName ? childName.charAt(0).toUpperCase() : 'C'}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-900 truncate">{childName}</p>
          <p className="text-[10px] text-slate-400">Child learning dashboard</p>
        </div>
      </div>
    </div>

    <div className="mx-5 mt-2">
      <button type="button" onClick={onLogout} className="w-full py-4 rounded-2xl border-2 border-rose-200 text-rose-600 font-bold text-sm flex items-center justify-center gap-2 hover:bg-rose-50 active:scale-[0.99] transition-all cursor-pointer">
        <LogOut className="w-4 h-4 stroke-[2]" />
        <span>Logout Parent Account</span>
      </button>
    </div>
  </div>
  );
};

// ── MAIN DASHBOARD PAGE ───────────────────────────────────────────────────────
export const ParentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isFocusModalOpen, setIsFocusModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const {
    parent,
    selectedChild,
    selectedChildId,
    setSelectedChildId,
    children,
    progressData,
    progressError,
    shareCardData,
    shareCardError,
    certificates,
    certificatesError,
    challengeHistory,
    isLoadingProgress,
    isLoadingShareCard,
    isLoadingCertificates,
    refreshProgress,
    refreshShareCard,
    refreshCertificates,
    logout,
    entitlements,
    focusAreas,
    setChildFocusArea,
    cancelSubscription,
  } = useParent();

  const isPremium = entitlements.isPremium;
  const currentFocus = (selectedChild?._id && focusAreas[selectedChild._id]) || 'Basic Finance';

  const childName =
    progressData?.child?.name ||
    (progressData?.child as any)?.UserName ||
    selectedChild?.name ||
    (selectedChild as any)?.UserName ||
    (children.length > 0 ? (children[0].name || (children[0] as any).UserName) : 'No Child Linked');

  // Real progress metrics directly from backend response (no mock defaults)
  const skillsList = progressData?.skills || [];
  const skillsTotalCompleted = skillsList.reduce((acc, s) => acc + (s.challengesCompleted || 0), 0);
  const skillsTotalPoints = skillsList.reduce((acc, s) => acc + (s.score || 0), 0);

  // Harmonized single source of truth across Home and Certificates tabs
  const totalCompleted = shareCardData?.totalCompleted ?? skillsTotalCompleted;
  const totalPoints = shareCardData?.totalPoints ?? skillsTotalPoints;
  const currentStreak =
    typeof progressData?.streak?.current === 'number'
      ? progressData.streak.current
      : typeof shareCardData?.currentStreak === 'number'
      ? shareCardData.currentStreak
      : 0;
  const bestStreak =
    typeof progressData?.streak?.best === 'number'
      ? progressData.streak.best
      : typeof shareCardData?.bestStreak === 'number'
      ? shareCardData.bestStreak
      : 0;
  const certificatesCount = shareCardData?.certificatesEarned ?? certificates.length;

  const topSkill = useMemo(() => {
    if (shareCardData?.topSkill) return shareCardData.topSkill;
    if (skillsList.length === 0) return null;
    const top = [...skillsList].sort((a, b) => (b.score || 0) - (a.score || 0))[0];
    return top?.score && top.score > 0 ? (top.skill?.name || top.skill?.slug || null) : null;
  }, [shareCardData?.topSkill, skillsList]);

  const recentSubmissions = ((progressData as any)?.recentSubmissions as any[]) ||
                            ((progressData as any)?.submissions as any[]) ||
                            challengeHistory ||
                            [];

  const handleLogout = () => { logout(); ParentProfileService.resetProfile(); navigate('/parent/auth'); };
  const handleUpgrade = () => navigate('/parent/premium');

  const handleCancelSubscription = async () => {
    if (!window.confirm('Are you sure you want to cancel auto-renewal? You will keep Premium access until your current period ends.')) {
      return;
    }
    setIsCancelling(true);
    try {
      await cancelSubscription();
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F6] flex flex-col font-sans select-none max-w-sm mx-auto">
      <DashboardHeader
        parent={parent}
        childName={childName}
        isPremium={isPremium}
        onUpgrade={handleUpgrade}
        childrenList={children}
        selectedChildId={selectedChildId}
        onSelectChild={setSelectedChildId}
        onOpenLinkModal={() => setIsLinkModalOpen(true)}
      />

      {/* Link child banner */}
      {children.length === 0 && (
        <div className="mx-5 mb-3 bg-[#FFF1ED] border border-[#FBCBB7] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">Link Your Child&apos;s Device</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Use the 6-character code from child&apos;s Settings</p>
          </div>
          <button type="button" onClick={() => setIsLinkModalOpen(true)} className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#B83806] text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Link
          </button>
        </div>
      )}

      <div className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'home' && (
          children.length === 0 ? (
            <EmptyChildrenState onOpenLinkModal={() => setIsLinkModalOpen(true)} />
          ) : isPremium ? (
            <PremiumHomeTab
              childName={childName}
              totalCompleted={totalCompleted}
              totalPoints={totalPoints}
              currentStreak={currentStreak}
              bestStreak={bestStreak}
              skills={skillsList}
              recentSubmissions={recentSubmissions}
              isLoadingProgress={isLoadingProgress}
              progressError={progressError}
              onRefresh={refreshProgress}
              currentFocus={currentFocus}
              onOpenFocusModal={() => setIsFocusModalOpen(true)}
            />
          ) : (
            <FreeHomeTab
              childName={childName}
              totalCompleted={totalCompleted}
              totalPoints={totalPoints}
              currentStreak={currentStreak}
              bestStreak={bestStreak}
              skills={skillsList}
              recentSubmissions={recentSubmissions}
              isLoadingProgress={isLoadingProgress}
              progressError={progressError}
              onRefresh={refreshProgress}
              onUpgrade={handleUpgrade}
            />
          )
        )}
        {activeTab === 'challenges' && (isPremium
          ? <PremiumChallengesTab childName={childName} challengeHistory={challengeHistory} />
          : <FreeChallengesTab childName={childName} challengeHistory={challengeHistory} onUpgrade={handleUpgrade} />
        )}
        {activeTab === 'certificates' && (
          <CertificatesView
            childName={childName}
            selectedChildId={selectedChildId}
            certificates={certificates}
            isLoadingCertificates={isLoadingCertificates}
            certificatesError={certificatesError}
            onRefreshCertificates={() => {
              refreshCertificates();
              refreshShareCard();
            }}
            shareCardData={shareCardData}
            shareCardError={shareCardError}
            isLoadingShareCard={isLoadingShareCard}
            isPremium={isPremium}
            onUpgrade={handleUpgrade}
            totalCompleted={totalCompleted}
            totalPoints={totalPoints}
            currentStreak={currentStreak}
            bestStreak={bestStreak}
            certificatesCount={certificatesCount}
            topSkill={topSkill}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsTab
            parent={parent}
            childName={childName}
            isPremium={isPremium}
            entitlements={entitlements}
            childrenCount={children.length}
            childrenList={children}
            selectedChildId={selectedChildId}
            onSelectChild={setSelectedChildId}
            onOpenLinkModal={() => setIsLinkModalOpen(true)}
            onLogout={handleLogout}
            onBackToChild={() => navigate('/child/dashboard')}
            onChangePin={() => navigate('/parent/set-pin')}
            onUpgrade={handleUpgrade}
            onCancelSubscription={handleCancelSubscription}
            isCancelling={isCancelling}
          />
        )}
      </div>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />

      <LinkChildModal isOpen={isLinkModalOpen} onClose={() => setIsLinkModalOpen(false)} />

      {isFocusModalOpen && (
        <FocusAreaModal
          childName={childName}
          currentFocus={currentFocus}
          onClose={() => setIsFocusModalOpen(false)}
          onConfirm={(skill: FocusSkill) => {
            if (selectedChild?._id) {
              setChildFocusArea(selectedChild._id, skill.name);
            }
            setIsFocusModalOpen(false);
            navigate('/parent/focus/success', { state: { skillName: skill.name, childName } });
          }}
        />
      )}
    </div>
  );
};

export default ParentDashboardPage;
