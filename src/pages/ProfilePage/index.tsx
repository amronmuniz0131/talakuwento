import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, House, Trophy, BookOpen, Target, BarChart3 } from 'lucide-react';
import { getMyProfile, Profile, QuizScore } from '@/services/profileService';

// all stories in the game, in unlock order (matches MainMenu storyOptions)
const ALL_STORIES = [
  'Tenor', 'Putakti', 'Pinya', 'Palaka', 'Makopa', 'Makahiya',
  'Langgam', 'Ibalon', 'Buwaya', 'Indarapatra', 'Kalahi', 'Ulalim',
];

function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyProfile()
      .then(setProfile)
      .catch((e) => setError(String(e?.message || e)))
      .finally(() => setLoading(false));
  }, []);

  const scores: QuizScore[] = profile?.quizScores ?? [];

  // per-story best percentage
  const bestByStory = new Map<string, number>();
  scores.forEach((s) => {
    const prev = bestByStory.get(s.storyTitle) ?? -1;
    if (s.percentage > prev) bestByStory.set(s.storyTitle, s.percentage);
  });

  const quizzesTaken = scores.length;
  const storiesCompleted = new Set(scores.filter((s) => s.percentage >= 50).map((s) => s.storyTitle)).size;
  const perfectScores = scores.filter((s) => s.percentage === 100).length;
  const averageScore = quizzesTaken
    ? Math.round(scores.reduce((sum, s) => sum + s.percentage, 0) / quizzesTaken)
    : 0;
  const progressPct = Math.round((bestByStory.size / ALL_STORIES.length) * 100);

  return (
    <div className="h-screen w-screen bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-100 overflow-y-auto font-body">
      {/* top bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-white/60 backdrop-blur-md shadow-sm">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-700 font-bold hover:scale-105 transition-transform"
        >
          <ChevronLeft className="w-8 h-8" strokeWidth={2.5} />
          Bumalik
        </button>
        <h1 className="text-2xl font-extrabold text-gray-800">Aking Profile</h1>
        <button
          onClick={() => navigate('/menu')}
          className="rounded-full h-12 w-12 bg-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
          title="Bumalik sa Menu"
        >
          <House className="w-6 h-6 text-gray-800" strokeWidth={2.5} />
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 pb-16">
        {loading && <p className="text-center text-xl font-bold text-gray-700">Naglo-load...</p>}
        {error && (
          <div className="bg-red-100 border border-red-300 rounded-2xl p-6 text-center">
            <p className="text-red-700 font-bold">Hindi na-load ang profile.</p>
            <p className="text-red-500 text-sm mt-1">{error}</p>
          </div>
        )}

        {profile && (
          <>
            {/* user card */}
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-8 flex items-center gap-6">
              <div className="h-24 w-24 rounded-full bg-orange-400 text-white flex items-center justify-center text-4xl font-extrabold shadow-md">
                {profile.fullName?.[0]?.toUpperCase() ?? '?'}
              </div>
              <div>
                <h2 className="text-3xl font-extrabold text-gray-800">{profile.fullName}</h2>
                <p className="text-gray-500">{profile.email}</p>
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-orange-100 text-orange-600 text-sm font-bold capitalize">
                  {profile.role}
                </span>
              </div>
            </div>

            {/* stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
              <div className="bg-white/80 rounded-2xl shadow-md p-5 flex flex-col items-center gap-1">
                <BookOpen className="w-8 h-8 text-orange-500" />
                <p className="text-3xl font-extrabold text-gray-800">{quizzesTaken}</p>
                <p className="text-sm text-gray-500 font-semibold text-center">Kuwiz Naipagbili</p>
              </div>
              <div className="bg-white/80 rounded-2xl shadow-md p-5 flex flex-col items-center gap-1">
                <Trophy className="w-8 h-8 text-yellow-500" />
                <p className="text-3xl font-extrabold text-gray-800">{storiesCompleted}</p>
                <p className="text-sm text-gray-500 font-semibold text-center">Kuwentong Natapos</p>
              </div>
              <div className="bg-white/80 rounded-2xl shadow-md p-5 flex flex-col items-center gap-1">
                <Target className="w-8 h-8 text-emerald-500" />
                <p className="text-3xl font-extrabold text-gray-800">{perfectScores}</p>
                <p className="text-sm text-gray-500 font-semibold text-center">Perpektong Iskor</p>
              </div>
              <div className="bg-white/80 rounded-2xl shadow-md p-5 flex flex-col items-center gap-1">
                <BarChart3 className="w-8 h-8 text-sky-500" />
                <p className="text-3xl font-extrabold text-gray-800">{averageScore}%</p>
                <p className="text-sm text-gray-500 font-semibold text-center">Average na Iskor</p>
              </div>
            </div>

            {/* story progress */}
            <div className="bg-white/80 rounded-3xl shadow-lg p-8 mt-8">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-extrabold text-gray-800">Progreso sa mga Kuwento</h3>
                <span className="text-gray-500 font-bold">{bestByStory.size}/{ALL_STORIES.length}</span>
              </div>
              <div className="h-4 w-full bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full transition-all duration-700"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 font-semibold mt-2">{progressPct}% ng mga kuwento ang nasubukan</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
                {ALL_STORIES.map((story) => {
                  const best = bestByStory.get(story);
                  const played = best !== undefined;
                  return (
                    <div
                      key={story}
                      className={`rounded-xl px-4 py-3 shadow-sm flex items-center justify-between ${played ? 'bg-emerald-100' : 'bg-gray-100 opacity-60'}`}
                    >
                      <span className="font-bold text-gray-700">{story}</span>
                      {played ? (
                        <span className={`font-extrabold ${best === 100 ? 'text-emerald-600' : best >= 50 ? 'text-orange-500' : 'text-red-500'}`}>
                          {best}%
                        </span>
                      ) : (
                        <span className="text-gray-400 font-bold text-sm">—</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* score history */}
            <div className="bg-white/80 rounded-3xl shadow-lg p-8 mt-8">
              <h3 className="text-xl font-extrabold text-gray-800 mb-4">Kasaysayan ng mga Iskor</h3>
              {scores.length === 0 ? (
                <p className="text-gray-500 font-semibold text-center py-6">
                  Wala ka pang naitalang iskor. Basahin ang isang kuwento at subukan ang kuwiz!
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-gray-500 text-sm border-b border-gray-200">
                        <th className="py-2 pr-4 font-bold">Kuwento</th>
                        <th className="py-2 pr-4 font-bold">Iskor</th>
                        <th className="py-2 pr-4 font-bold">Porsyento</th>
                        <th className="py-2 font-bold">Petsa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...scores].reverse().map((s, i) => (
                        <tr key={`${s.storyTitle}-${s.attemptNumber}-${i}`} className="border-b border-gray-100 last:border-0">
                          <td className="py-3 pr-4 font-bold text-gray-700">{s.storyTitle}</td>
                          <td className="py-3 pr-4 text-gray-600 font-semibold">{s.score}/{s.totalQuestions}</td>
                          <td className="py-3 pr-4">
                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${s.percentage === 100 ? 'bg-emerald-100 text-emerald-700' : s.percentage >= 50 ? 'bg-orange-100 text-orange-600' : 'bg-red-100 text-red-600'}`}>
                              {s.percentage}%
                            </span>
                          </td>
                          <td className="py-3 text-gray-500 text-sm">
                            {new Date(s.completedAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ProfilePage;
