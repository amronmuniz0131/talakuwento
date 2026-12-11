import { Fragment, useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, ClipboardList, KeyRound, LogOut, RefreshCw,
  UserCheck, UserX, Search, ChevronDown, Trophy, BookOpen, Percent,
  CircleDot, Copy, Ticket, TrendingUp,
} from 'lucide-react';
import {
  getAdminDashboard, getAdminUsers, getAccessCodes, generateAccessCode,
  setUserStatus, isTokenError,
  type AdminDashboardResponse, type AdminManagedUser, type AccessCode,
} from '@/services/adminService';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { stories } from '@/data/stories';

type TabId = 'overview' | 'students' | 'scores' | 'codes';

const TOTAL_STORIES = stories.length;

// ---------- Derived stats helpers ----------

const avg = (nums: number[]): number =>
  nums.length === 0 ? 0 : Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);

const getScoreColor = (percentage: number): string => {
  if (percentage >= 75) return 'text-emerald-600';
  if (percentage >= 50) return 'text-amber-600';
  return 'text-red-600';
};

const getBarColor = (percentage: number): string => {
  if (percentage >= 75) return 'bg-emerald-500';
  if (percentage >= 50) return 'bg-amber-500';
  return 'bg-red-500';
};

const formatDate = (iso: string | null): string =>
  iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

const initials = (name: string | null | undefined): string =>
  (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || '?';

// Legacy users (old schema) may lack fullName/userId; fall back gracefully.
const displayName = (user: { fullName?: string | null; email?: string | null }): string =>
  user.fullName || user.email || 'Unnamed user';

const displayUserId = (user: { userId?: string | null; id: string }): string =>
  user.userId || user.id.slice(-6);

// ---------- Page component ----------

const AdminPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [users, setUsers] = useState<AdminManagedUser[]>([]);
  const [codes, setCodes] = useState<AccessCode[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<AdminManagedUser | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: 'name' | 'attempts' | 'avg' | 'progress'; dir: 'asc' | 'desc' }>({ key: 'avg', dir: 'desc' });

  const account = useMemo(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }, [navigate]);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [dashRes, usersRes, codesRes] = await Promise.all([
        getAdminDashboard(),
        getAdminUsers(),
        getAccessCodes(),
      ]);
      setDashboard(dashRes);
      setUsers(usersRes.users);
      setCodes(codesRes.accessCodes);
    } catch (error: unknown) {
      toast.error(typeof error === 'string' ? error : 'Failed to load admin data');
      if (isTokenError(error)) handleLogout();
    } finally {
      setIsLoading(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const [dashRes, usersRes, codesRes] = await Promise.all([
        getAdminDashboard(),
        getAdminUsers(),
        getAccessCodes(),
      ]);
      setDashboard(dashRes);
      setUsers(usersRes.users);
      setCodes(codesRes.accessCodes);
      toast.success('Data refreshed');
    } catch (error: unknown) {
      toast.error(typeof error === 'string' ? error : 'Failed to refresh');
      if (isTokenError(error)) handleLogout();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleToggleStatus = async (user: AdminManagedUser) => {
    try {
      await setUserStatus(user.id, !user.isActive);
      toast.success(`${displayName(user)} is now ${!user.isActive ? 'active' : 'inactive'}`);
      fetchAll();
    } catch (error: unknown) {
      toast.error(typeof error === 'string' ? error : 'Failed to update status');
    }
  };

  const handleGenerateCode = async () => {
    setIsGenerating(true);
    try {
      const res = await generateAccessCode();
      toast.success(`Code generated: ${res.accessCode.code}`);
      const codesRes = await getAccessCodes();
      setCodes(codesRes.accessCodes);
      const dashRes = await getAdminDashboard();
      setDashboard(dashRes);
    } catch (error: unknown) {
      toast.error(typeof error === 'string' ? error : 'Failed to generate code');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Code copied to clipboard');
    } catch {
      toast.error('Could not copy code');
    }
  };

  // ---------- Derived data ----------

  const perUserStats = useMemo(() => {
    const map = new Map<string, { attempts: number; avgScore: number; best: number; storiesTried: number }>();
    for (const user of users) {
      const results = user.storyResults;
      map.set(user.id, {
        attempts: results.length,
        avgScore: avg(results.map((r) => r.percentage)),
        best: results.length ? Math.max(...results.map((r) => r.percentage)) : 0,
        storiesTried: new Set(results.map((r) => r.storyTitle)).size,
      });
    }
    return map;
  }, [users]);

  // Keep the open drawer in sync with the freshest data after a refetch
  const selectedUserLive = useMemo(
    () => (selectedUser ? users.find((u) => u.id === selectedUser.id) ?? null : null),
    [selectedUser, users]
  );

  const allAttempts = useMemo(() => {
    const list = users.flatMap((u) => u.storyResults.map((r) => ({ ...r, student: u })));
    list.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    return list;
  }, [users]);

  const storyBreakdown = useMemo(() => {
    const map = new Map<string, { title: string; attempts: number; scores: number[] }>();
    for (const r of allAttempts) {
      const entry = map.get(r.storyTitle) || { title: r.storyTitle, attempts: 0, scores: [] };
      entry.attempts += 1;
      entry.scores.push(r.percentage);
      map.set(r.storyTitle, entry);
    }
    return Array.from(map.values())
      .map((s) => ({ ...s, avgScore: avg(s.scores) }))
      .sort((a, b) => b.attempts - a.attempts);
  }, [allAttempts]);

  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const list = term
      ? users.filter(
          (u) =>
            (u.fullName || '').toLowerCase().includes(term) ||
            (u.userId || '').toLowerCase().includes(term) ||
            (u.email ?? '').toLowerCase().includes(term)
        )
      : [...users];

    list.sort((a, b) => {
      const statsA = perUserStats.get(a.id)!;
      const statsB = perUserStats.get(b.id)!;
      const dir = sortConfig.dir === 'asc' ? 1 : -1;
      switch (sortConfig.key) {
        case 'name':
          return displayName(a).localeCompare(displayName(b)) * dir;
        case 'attempts':
          return (statsA.attempts - statsB.attempts) * dir;
        case 'progress':
          return (statsA.storiesTried - statsB.storiesTried) * dir;
        default:
          return (statsA.avgScore - statsB.avgScore) * dir;
      }
    });
    return list;
  }, [users, searchTerm, sortConfig, perUserStats]);

  const handleSort = (key: 'name' | 'attempts' | 'avg' | 'progress') => {
    setSortConfig((prev) => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
  };

  const tabDefs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'scores', label: 'Story Scores', icon: ClipboardList },
    { id: 'codes', label: 'Access Codes', icon: KeyRound },
  ];

  const unusedCodes = codes.filter((c) => !c.isUsed).length;

  // ---------- Render ----------

  return (
    <div className="flex h-screen bg-[#f8fafc] font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-[#111827] text-white flex flex-col h-screen sticky top-0 border-r border-white/10 shadow-xl">
        <div className="p-6 flex items-center gap-3 border-b border-white/5">
          <BookOpen className="text-[#3b82f6] w-8 h-8" />
          <div>
            <div className="text-lg font-bold tracking-wide leading-tight">Teacher Panel</div>
            <div className="text-[11px] text-white/40 uppercase tracking-widest">Talakuwento</div>
          </div>
        </div>

        <div className="flex-1 py-6 px-4 space-y-2">
          {tabDefs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300',
                  isActive
                    ? 'bg-[#2563eb] text-white font-medium shadow-[0_4px_12px_rgba(37,99,235,0.3)]'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                )}
              >
                <tab.icon className="w-5 h-5" />
                <span>{tab.label}</span>
                {tab.id === 'students' && users.length > 0 && (
                  <span className={cn(
                    'ml-auto text-xs px-2 py-0.5 rounded-full',
                    isActive ? 'bg-white/20' : 'bg-white/10 text-white/60'
                  )}>
                    {users.length}
                  </span>
                )}
                {tab.id === 'codes' && unusedCodes > 0 && (
                  <span className={cn(
                    'ml-auto text-xs px-2 py-0.5 rounded-full',
                    isActive ? 'bg-white/20' : 'bg-white/10 text-white/60'
                  )}>
                    {unusedCodes}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-left rounded-xl text-white/70 hover:bg-white/5 hover:text-white transition-all duration-300"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-y-auto">
        <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="flex justify-between items-start w-full mb-6 flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">Teacher Dashboard</h1>
              <p className="text-sm text-gray-500">
                {account?.fullName
                  ? `Welcome back, ${account.fullName}.`
                  : 'Monitor and manage your students progress and scores.'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing || isLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 shadow-sm transition-colors disabled:opacity-60"
              >
                <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} />
                Refresh
              </button>
              <div className="flex items-center gap-3 bg-white pl-2 pr-4 py-1.5 rounded-full shadow-sm border border-gray-100">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm">
                  {account?.fullName ? initials(account.fullName) : 'A'}
                </div>
                <span className="text-sm font-medium text-gray-700 hidden sm:block">
                  {account?.email || 'Admin'}
                </span>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-32 gap-3 text-gray-500">
              <div className="w-8 h-8 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
              <p className="text-sm">Loading dashboard data…</p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'overview' && (
                  <OverviewTab dashboard={dashboard} users={users} storyBreakdown={storyBreakdown} perUserStats={perUserStats} />
                )}
                {activeTab === 'students' && (
                  <StudentsTab
                    users={filteredUsers}
                    totalUsers={users.length}
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    expandedRow={expandedRow}
                    onExpandRow={(id) => setExpandedRow(expandedRow === id ? null : id)}
                    onToggleStatus={handleToggleStatus}
                    onView={(user) => setSelectedUser(user)}
                    perUserStats={perUserStats}
                  />
                )}
                {activeTab === 'scores' && <ScoresTab attempts={allAttempts} students={users} />}
                {activeTab === 'codes' && (
                  <CodesTab codes={codes} onGenerate={handleGenerateCode} isGenerating={isGenerating} onCopy={handleCopyCode} />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Student detail drawer */}
      <StudentDrawer
        user={selectedUserLive}
        onClose={() => setSelectedUser(null)}
        onToggleStatus={handleToggleStatus}
      />
    </div>
  );
};

// ---------- Overview Tab ----------

interface OverviewTabProps {
  dashboard: AdminDashboardResponse | null;
  users: AdminManagedUser[];
  storyBreakdown: { title: string; attempts: number; avgScore: number }[];
  perUserStats: Map<string, { attempts: number; avgScore: number; best: number; storiesTried: number }>;
}

const StatCard = ({ icon: Icon, label, value, hint, iconBg }: {
  icon: typeof Users; label: string; value: string | number; hint?: string; iconBg: string;
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-start gap-4">
    <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', iconBg)}>
      <Icon className="w-5 h-5 text-white" />
    </div>
    <div className="min-w-0">
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-sm font-medium text-gray-500">{label}</div>
      {hint && <div className="text-xs text-gray-400 mt-0.5 truncate">{hint}</div>}
    </div>
  </div>
);

const OverviewTab = ({ dashboard, users, storyBreakdown, perUserStats }: OverviewTabProps) => {
  const classAvg = avg(users.map((u) => perUserStats.get(u.id)?.avgScore ?? 0));
  const totalAttempts = allAttemptsCount(users);
  const topStudents = [...users]
    .sort((a, b) => (perUserStats.get(b.id)?.avgScore ?? 0) - (perUserStats.get(a.id)?.avgScore ?? 0))
    .slice(0, 5);
  const struggling = users.filter((u) => {
    const stats = perUserStats.get(u.id);
    return stats && stats.attempts > 0 && stats.avgScore < 50;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Students" value={dashboard?.totalUsers ?? 0} hint={`${dashboard?.activeUsers ?? 0} active`} iconBg="bg-blue-600" />
        <StatCard icon={BookOpen} label="Story Attempts" value={totalAttempts} hint="All quizzes submitted" iconBg="bg-indigo-600" />
        <StatCard icon={Percent} label="Class Average" value={`${classAvg}%`} hint="Across all attempts" iconBg="bg-emerald-600" />
        <StatCard
          icon={CircleDot}
          label="Remaining Slots"
          value={dashboard?.remainingSlots ?? 0}
          hint={`${dashboard?.admin?.assignedUserCount ?? 0}/50 used`}
          iconBg="bg-amber-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Story performance */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Story Performance</h2>
          <p className="text-xs text-gray-400 mb-4">Average score per story across your students.</p>
          {storyBreakdown.length === 0 ? (
            <EmptyHint text="No quiz attempts yet." />
          ) : (
            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {storyBreakdown.map((story) => (
                <div key={story.title}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-gray-700 truncate mr-2">{story.title}</span>
                    <span className={cn('font-semibold', getScoreColor(story.avgScore))}>{story.avgScore}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full transition-all', getBarColor(story.avgScore))} style={{ width: `${story.avgScore}%` }} />
                  </div>
                  <div className="text-xs text-gray-400 mt-1">{story.attempts} attempt{story.attempts === 1 ? '' : 's'}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Top students */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" /> Top Students
            </h2>
            {topStudents.length === 0 || (perUserStats.get(topStudents[0]?.id ?? '')?.attempts ?? 0) === 0 ? (
              <EmptyHint text="No scores recorded yet." />
            ) : (
              <div className="space-y-3">
                {topStudents.map((student, i) => {
                  const stats = perUserStats.get(student.id);
                  if (!stats || stats.attempts === 0) return null;
                  return (
                    <div key={student.id} className="flex items-center gap-3">
                      <span className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0',
                        i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-gray-200 text-gray-600' : 'bg-orange-100 text-orange-700'
                      )}>
                        {i + 1}
                      </span>
                      <span className="text-sm font-medium text-gray-800 truncate flex-1">{displayName(student)}</span>
                      <span className={cn('text-sm font-semibold', getScoreColor(stats.avgScore))}>{stats.avgScore}%</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Needs attention */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-red-500" /> Needs Attention
            </h2>
            <p className="text-xs text-gray-400 mb-3">Students averaging below 50%.</p>
            {struggling.length === 0 ? (
              <EmptyHint text="Everyone is at or above 50%." />
            ) : (
              <div className="space-y-3">
                {struggling.map((student) => {
                  const stats = perUserStats.get(student.id)!;
                  return (
                    <div key={student.id} className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-bold shrink-0">
                        {initials(student.fullName)}
                      </span>
                      <span className="text-sm font-medium text-gray-800 truncate flex-1">{displayName(student)}</span>
                      <span className="text-sm font-semibold text-red-600">{stats.avgScore}%</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const allAttemptsCount = (users: AdminManagedUser[]): number =>
  users.reduce((sum, u) => sum + u.storyResults.length, 0);

const EmptyHint = ({ text }: { text: string }) => (
  <div className="py-8 text-center text-sm text-gray-400">{text}</div>
);

// ---------- Students Tab ----------

interface StudentsTabProps {
  users: AdminManagedUser[];
  totalUsers: number;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  sortConfig: { key: 'name' | 'attempts' | 'avg' | 'progress'; dir: 'asc' | 'desc' };
  onSort: (key: 'name' | 'attempts' | 'avg' | 'progress') => void;
  expandedRow: string | null;
  onExpandRow: (id: string) => void;
  onToggleStatus: (user: AdminManagedUser) => void;
  onView: (user: AdminManagedUser) => void;
  perUserStats: Map<string, { attempts: number; avgScore: number; best: number; storiesTried: number }>;
}

const SortHeader = ({ label, sortKey, sortConfig, onSort, className }: {
  label: string; sortKey: 'name' | 'attempts' | 'avg' | 'progress';
  sortConfig: StudentsTabProps['sortConfig']; onSort: StudentsTabProps['onSort']; className?: string;
}) => {
  const active = sortConfig.key === sortKey;
  return (
    <th className={cn('px-6 py-4', className)}>
      <button onClick={() => onSort(sortKey)} className="flex items-center gap-1 hover:text-gray-700 transition-colors">
        {label}
        <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', active ? 'text-blue-600' : 'text-gray-300', active && sortConfig.dir === 'asc' && 'rotate-180')} />
      </button>
    </th>
  );
};

const StudentsTab = ({
  users, totalUsers, searchTerm, onSearchChange, sortConfig, onSort,
  expandedRow, onExpandRow, onToggleStatus, onView, perUserStats,
}: StudentsTabProps) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col w-full">
    <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Students</h2>
        <p className="text-xs text-gray-400 mt-0.5">{totalUsers} registered student{totalUsers === 1 ? '' : 's'} under your account.</p>
      </div>
      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name, ID or email…"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
        />
      </div>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50/50 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wider">
            <SortHeader label="Student" sortKey="name" sortConfig={sortConfig} onSort={onSort} />
            <th className="px-6 py-4">Access Code</th>
            <th className="px-6 py-4">Status</th>
            <SortHeader label="Attempts" sortKey="attempts" sortConfig={sortConfig} onSort={onSort} className="text-center" />
            <SortHeader label="Avg Score" sortKey="avg" sortConfig={sortConfig} onSort={onSort} className="text-center" />
            <SortHeader label="Progress" sortKey="progress" sortConfig={sortConfig} onSort={onSort} className="text-center" />
            <th className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {users.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                {searchTerm ? 'No students match your search.' : 'No students registered yet. Generate an access code and share it with a student.'}
              </td>
            </tr>
          ) : (
            users.map((user) => {
              const stats = perUserStats.get(user.id) ?? { attempts: 0, avgScore: 0, best: 0, storiesTried: 0 };
              const isExpanded = expandedRow === user.id;
              return (
                <Fragment key={user.id}>
                  <tr
                    className="hover:bg-blue-50/50 cursor-pointer transition-colors group"
                    onClick={() => onExpandRow(user.id)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0',
                          user.isActive ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-500'
                        )}>
                          {initials(user.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 truncate">{displayName(user)}</div>
                          <div className="text-xs text-gray-400">{displayUserId(user)}</div>
                        </div>
                        <ChevronDown className={cn('w-4 h-4 text-gray-300 transition-transform ml-2', isExpanded && 'rotate-180')} />
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {user.accessCode ? (
                        <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono text-gray-600">{user.accessCode}</code>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={user.isActive ? 'default' : 'secondary'} className={cn(
                        user.isActive ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : 'bg-gray-200 text-gray-600 hover:bg-gray-200'
                      )}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={cn('font-medium', stats.attempts > 0 ? 'text-gray-700' : 'text-gray-300')}>{stats.attempts}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={cn('font-semibold', stats.attempts > 0 ? getScoreColor(stats.avgScore) : 'text-gray-300')}>
                        {stats.attempts > 0 ? `${stats.avgScore}%` : '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 justify-center min-w-[120px]">
                        <div className="w-16">
                          <Progress value={(stats.storiesTried / TOTAL_STORIES) * 100} className="h-2" />
                        </div>
                        <span className="text-xs text-gray-500 whitespace-nowrap">{stats.storiesTried}/{TOTAL_STORIES}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); onView(user); }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          View
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); onToggleStatus(user); }}
                          className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                            user.isActive
                              ? 'text-red-600 hover:bg-red-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          )}
                        >
                          {user.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="bg-gray-50/60">
                      <td colSpan={7} className="px-6 py-4">
                        <div className="pl-12">
                          <div className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-2">
                            Recent quiz attempts (latest 5)
                          </div>
                          {user.storyResults.length === 0 ? (
                            <p className="text-sm text-gray-400">No quiz attempts recorded for this student yet.</p>
                          ) : (
                            <div className="space-y-2">
                              {user.storyResults.slice(0, 5).map((r, i) => (
                                <div key={i} className="flex items-center gap-3 text-sm bg-white rounded-lg border border-gray-100 px-4 py-2">
                                  <span className="font-medium text-gray-800 truncate flex-1">{r.storyTitle}</span>
                                  <Badge variant="outline" className="text-[10px]">{r.category}</Badge>
                                  <span className="text-xs text-gray-400">Attempt #{r.attemptNumber}</span>
                                  <span className="text-gray-600 text-xs whitespace-nowrap">{r.score}/{r.totalQuestions}</span>
                                  <span className={cn('font-semibold text-xs whitespace-nowrap', getScoreColor(r.percentage))}>{r.percentage}%</span>
                                  <span className="text-xs text-gray-400 whitespace-nowrap">{formatDate(r.completedAt)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);

// ---------- Scores Tab ----------

interface ScoresTabProps {
  attempts: (AdminManagedUser['storyResults'][number] & { student: AdminManagedUser })[];
  students: AdminManagedUser[];
}

const ScoresTab = ({ attempts, students }: ScoresTabProps) => {
  const [filterStudent, setFilterStudent] = useState('');
  const [filterStory, setFilterStory] = useState('');

  const storyOptions = useMemo(() => {
    const titles = new Set(attempts.map((a) => a.storyTitle));
    return Array.from(titles).sort();
  }, [attempts]);

  const filtered = useMemo(
    () =>
      attempts.filter(
        (a) =>
          (!filterStudent || a.student.id === filterStudent) &&
          (!filterStory || a.storyTitle === filterStory)
      ),
    [attempts, filterStudent, filterStory]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col w-full">
      <div className="p-6 border-b border-gray-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Story Scores</h2>
          <p className="text-xs text-gray-400 mt-0.5">All quiz attempts submitted by your students, newest first.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <select
            value={filterStudent}
            onChange={(e) => setFilterStudent(e.target.value)}
            className="px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="">All students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{displayName(s)}</option>
            ))}
          </select>
          <select
            value={filterStory}
            onChange={(e) => setFilterStory(e.target.value)}
            className="px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="">All stories</option>
            {storyOptions.map((title) => (
              <option key={title} value={title}>{title}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="px-6 py-4">Student</th>
              <th className="px-6 py-4">Story</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4 text-center">Attempt</th>
              <th className="px-6 py-4 text-center">Score</th>
              <th className="px-6 py-4 text-center">Percentage</th>
              <th className="px-6 py-4 text-right">Completed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-500">No quiz attempts found.</td>
              </tr>
            ) : (
              filtered.slice(0, 100).map((a, i) => (
                <tr key={`${a.student.id}-${a.storyTitle}-${a.attemptNumber}-${i}`} className="hover:bg-blue-50/50 transition-colors">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                        {initials(a.student.fullName)}
                      </div>
                      <span className="font-medium text-gray-900 text-sm">{displayName(a.student)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-700 max-w-[220px] truncate">{a.storyTitle}</td>
                  <td className="px-6 py-3">
                    <Badge variant="outline" className="text-[10px]">{a.category}</Badge>
                  </td>
                  <td className="px-6 py-3 text-center text-xs text-gray-500">#{a.attemptNumber}</td>
                  <td className="px-6 py-3 text-center text-sm text-gray-600 whitespace-nowrap">{a.score}/{a.totalQuestions}</td>
                  <td className="px-6 py-3 text-center">
                    <span className={cn('inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-50', getScoreColor(a.percentage))}>
                      {a.percentage}%
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right text-xs text-gray-400 whitespace-nowrap">
                    {new Date(a.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {filtered.length > 100 && (
        <div className="p-4 border-t border-gray-100 text-xs text-gray-400 text-center">
          Showing the 100 most recent attempts of {filtered.length} total.
        </div>
      )}
    </div>
  );
};

// ---------- Access Codes Tab ----------

interface CodesTabProps {
  codes: AccessCode[];
  onGenerate: () => void;
  isGenerating: boolean;
  onCopy: (code: string) => void;
}

const CodesTab = ({ codes, onGenerate, isGenerating, onCopy }: CodesTabProps) => {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? codes : codes.slice(0, 10);
  const unused = codes.filter((c) => !c.isUsed);

  return (
    <div className="space-y-6">
      {/* Generator card */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-lg p-6 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Ticket className="w-5 h-5" /> Generate Access Code
          </h2>
          <p className="text-sm text-blue-100 mt-1">
            Each code is unique and can be used by one student only. The student will be assigned to you upon registration.
          </p>
          {unused.length > 0 && (
            <p className="text-xs text-blue-200 mt-2">
              You have {unused.length} unused code{unused.length === 1 ? '' : 's'} available.
            </p>
          )}
        </div>
        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className="bg-white text-blue-700 font-semibold px-6 py-3 rounded-xl shadow hover:bg-blue-50 transition-colors disabled:opacity-70 flex items-center gap-2 shrink-0"
        >
          {isGenerating ? (
            <div className="w-5 h-5 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
          ) : (
            <KeyRound className="w-4 h-4" />
          )}
          {isGenerating ? 'Generating…' : 'Generate Code'}
        </button>
      </div>

      {/* Codes table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col w-full">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Access Codes</h2>
          <p className="text-xs text-gray-400 mt-0.5">{codes.length} code{codes.length === 1 ? '' : 's'} generated · {unused.length} unused</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wider">
                <th className="px-6 py-4">Code</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Used By</th>
                <th className="px-6 py-4 text-right">Created</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {codes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    No codes generated yet. Use the button above to create your first access code.
                  </td>
                </tr>
              ) : (
                visible.map((code) => (
                  <tr key={code._id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <code className="text-sm font-mono font-semibold text-gray-800 bg-gray-100 px-2.5 py-1 rounded">{code.code}</code>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={code.isUsed ? 'secondary' : 'default'} className={cn(
                        code.isUsed ? 'bg-gray-200 text-gray-600 hover:bg-gray-200' : 'bg-amber-100 text-amber-700 hover:bg-amber-100'
                      )}>
                        {code.isUsed ? 'Used' : 'Available'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {code.usedBy ? (
                        <span className="text-gray-700">
                          {code.usedBy.fullName} <span className="text-xs text-gray-400">({code.usedBy.userId})</span>
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-gray-400 whitespace-nowrap">{formatDate(code.createdAt)}</td>
                    <td className="px-6 py-4 text-right">
                      {!code.isUsed && (
                        <button
                          onClick={() => onCopy(code.code)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {codes.length > 10 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="p-4 border-t border-gray-100 text-sm text-blue-600 hover:bg-blue-50/50 transition-colors font-medium"
          >
            {showAll ? 'Show less' : `Show all ${codes.length} codes`}
          </button>
        )}
      </div>
    </div>
  );
};

// ---------- Student Drawer (detail panel) ----------

interface StudentDrawerProps {
  user: AdminManagedUser | null;
  onClose: () => void;
  onToggleStatus: (user: AdminManagedUser) => void;
}

const StudentDrawer = ({ user, onClose, onToggleStatus }: StudentDrawerProps) => {
  const stats = useMemo(() => {
    if (!user) return null;
    const results = user.storyResults;
    return {
      attempts: results.length,
      avgScore: avg(results.map((r) => r.percentage)),
      best: results.length ? Math.max(...results.map((r) => r.percentage)) : 0,
      storiesTried: new Set(results.map((r) => r.storyTitle)).size,
    };
  }, [user]);

  return (
    <AnimatePresence>
      {user && stats && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-40"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white shadow-2xl z-50 overflow-y-auto"
          >
            <div className="p-6 border-b border-gray-100 flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                  {initials(user.fullName)}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{displayName(user)}</h2>
                  <p className="text-sm text-gray-400">ID: {displayUserId(user)}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <LogOut className="w-5 h-5 rotate-180" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Info */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase tracking-wider text-gray-400 font-semibold">Information</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Email</div>
                    <div className="text-gray-800 truncate">{user.email || 'Not provided'}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Access Code</div>
                    <div className="text-gray-800 font-mono text-xs">{user.accessCode || '—'}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Registered</div>
                    <div className="text-gray-800">{formatDate(user.createdAt)}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-400">Status</div>
                    <div className={cn('font-medium', user.isActive ? 'text-emerald-600' : 'text-gray-500')}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase tracking-wider text-gray-400 font-semibold">Performance</h3>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'Attempts', value: stats.attempts },
                    { label: 'Average', value: stats.attempts ? `${stats.avgScore}%` : '—' },
                    { label: 'Best', value: stats.attempts ? `${stats.best}%` : '—' },
                    { label: 'Stories', value: `${stats.storiesTried}/${TOTAL_STORIES}` },
                  ].map((s) => (
                    <div key={s.label} className="bg-blue-50 rounded-lg py-3">
                      <div className="text-sm font-bold text-gray-900">{s.value}</div>
                      <div className="text-[10px] text-gray-500 uppercase tracking-wide">{s.label}</div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                    <span>Stories completed</span>
                    <span>{stats.storiesTried} of {TOTAL_STORIES}</span>
                  </div>
                  <Progress value={(stats.storiesTried / TOTAL_STORIES) * 100} className="h-2.5" />
                </div>
              </div>

              {/* All attempts */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase tracking-wider text-gray-400 font-semibold">
                  All Quiz Attempts ({user.storyResults.length})
                </h3>
                {user.storyResults.length === 0 ? (
                  <p className="text-sm text-gray-400 py-4 text-center bg-gray-50 rounded-lg">No attempts yet.</p>
                ) : (
                  <div className="space-y-2">
                    {user.storyResults.map((r, i) => (
                      <div key={i} className="border border-gray-100 rounded-lg p-3 space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-sm font-medium text-gray-800">{r.storyTitle}</span>
                          <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-50', getScoreColor(r.percentage))}>
                            {r.percentage}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-gray-400">
                          <span>{r.category} · Attempt #{r.attemptNumber} · {r.score}/{r.totalQuestions}</span>
                          <span>{formatDate(r.completedAt)}</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={cn('h-full', getBarColor(r.percentage))} style={{ width: `${r.percentage}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <button
                onClick={() => onToggleStatus(user)}
                className={cn(
                  'w-full py-3 rounded-xl font-semibold text-sm transition-colors',
                  user.isActive
                    ? 'text-red-600 border border-red-200 hover:bg-red-50'
                    : 'text-emerald-700 border border-emerald-200 hover:bg-emerald-50'
                )}
              >
                {user.isActive ? 'Deactivate Student' : 'Activate Student'}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default AdminPage;
