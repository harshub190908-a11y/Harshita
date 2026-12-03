import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  FolderKanban,
  Mic,
  Plus,
  Sparkles,
  Trophy,
  Volume2,
} from "lucide-react";
import { ARUN_AVATAR_URL, HERO_BANNER_URL, STREAM_OPTIONS } from "../data/arunJourney";
import type { ArunState, PageId } from "../types/career";

interface ProgressDashboardProps {
  state: ArunState;
  onToggleWeeklyTask: (taskId: string) => void;
  onAddWeeklyTask: (title: string, category: "Stream Prep" | "Skill" | "Project" | "Exploration", minutes: number) => void;
  onLogSkillPractice: (skillId: string, minutes: number) => void;
  onNavigate: (page: PageId) => void;
  onSpeakText: (text: string) => void;
  onOpenVoice: () => void;
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  state,
  onToggleWeeklyTask,
  onAddWeeklyTask,
  onLogSkillPractice,
  onNavigate,
  onSpeakText,
  onOpenVoice,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskCategory, setNewTaskCategory] = useState<"Stream Prep" | "Skill" | "Project" | "Exploration">("Skill");
  const [avatarError, setAvatarError] = useState(false);
  const [heroError, setHeroError] = useState(false);

  const selectedStream = STREAM_OPTIONS.find((s) => s.id === state.selectedStreamId) ?? STREAM_OPTIONS[0];

  const completedWeekly = state.weeklyTasks.filter((t) => t.completed).length;
  const totalWeekly = state.weeklyTasks.length;

  const allRoadmapTasks = state.roadmap.flatMap((m) => m.tasks);
  const doneRoadmapTasks = allRoadmapTasks.filter((t) => t.done).length;

  const totalSkillHours = state.skills.reduce((sum, sk) => sum + sk.hoursLogged, 0);
  const targetSkillHours = state.skills.reduce((sum, sk) => sum + sk.targetHours, 0);

  const totalWeekMinutes = state.studyWeek.reduce((sum, d) => sum + d.minutes, 0);
  const maxDayMinutes = Math.max(...state.studyWeek.map((d) => d.minutes), 60);

  // Overall readiness blends weekly progress, roadmap completion, and skill progress
  const weeklyRatio = totalWeekly > 0 ? completedWeekly / totalWeekly : 0;
  const roadmapRatio = allRoadmapTasks.length > 0 ? doneRoadmapTasks / allRoadmapTasks.length : 0;
  const skillRatio = targetSkillHours > 0 ? Math.min(1, totalSkillHours / targetSkillHours) : 0;
  const overallReadiness = Math.round((weeklyRatio * 0.35 + roadmapRatio * 0.35 + skillRatio * 0.3) * 100);

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddWeeklyTask(trimmed, newTaskCategory, 25);
    setNewTaskTitle("");
  };

  const buildProgressSummarySpeech = () => {
    const nextTask = state.weeklyTasks.find((t) => !t.completed);
    const nextPart = nextTask
      ? `Your next focus task is: ${nextTask.title}.`
      : "You finished every task on your weekly plan!";
    return `Hi Arun! You have completed ${completedWeekly} of ${totalWeekly} weekly tasks, logged ${totalSkillHours} skill hours, and reached ${overallReadiness} percent readiness on your ${selectedStream.shortName} path. ${nextPart}`;
  };

  return (
    <div className="space-y-8">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4 mb-5">
              {avatarError ? (
                <div className="w-14 h-14 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold text-lg shrink-0">
                  A
                </div>
              ) : (
                <img
                  src={ARUN_AVATAR_URL}
                  alt="Arun, Class 10 Graduate"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 truncate">
                  {state.studentName} · {state.gradeStatus}
                </p>
                <p className="text-sm font-semibold text-blue-700 truncate">
                  Active Focus: {selectedStream.shortName} · Goal: {state.targetCareer}
                </p>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance mb-3">
              Welcome back, Arun. Your Class 10 to Dream Career path is clear.
            </h1>
            <p className="text-slate-600 text-[15px] leading-relaxed max-w-2xl">
              Instead of guessing across dozens of websites, follow one calm plan each week. Explore streams, build small projects, and talk to Compass anytime you feel stuck.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("discover")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Take Stream Check</span>
            </button>
            <button
              type="button"
              onClick={onOpenVoice}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-4 h-4 text-blue-600" />
              <span>Ask by Voice</span>
            </button>
            <button
              type="button"
              onClick={() => onSpeakText(buildProgressSummarySpeech())}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-slate-600" />
              <span>Listen to Progress</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[220px]">
            {heroError ? (
              <div className="w-full h-full min-h-[220px] bg-slate-100 flex flex-col items-center justify-center p-6 text-center">
                <Compass className="w-10 h-10 text-blue-600 mb-2" />
                <p className="text-sm font-semibold text-slate-800">Step-by-Step Career Journey</p>
                <p className="text-xs text-slate-500 mt-1">Class 10 → Stream → Projects → Internships</p>
              </div>
            ) : (
              <img
                src={HERO_BANNER_URL}
                alt="Illustration of a student stepping through science, coding, design, and engineering milestones"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full object-cover lg:h-full"
              />
            )}
          </div>
          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-600 truncate">
              Stage 1 of 5 · Class 10 Transition Plan
            </span>
            <button
              type="button"
              onClick={() => onNavigate("roadmap")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Roadmap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Progress Summary Metrics">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-1.5">Overall Readiness</p>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-tabular">{overallReadiness}%</span>
            <span className="text-xs font-medium text-emerald-700">On Track</span>
          </div>
          <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${overallReadiness}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-1.5">Weekly Tasks Done</p>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-tabular">
              {completedWeekly}/{totalWeekly}
            </span>
            <span className="text-xs font-medium text-slate-500">This week</span>
          </div>
          <p className="mt-3 text-xs text-slate-600">
            {totalWeekly - completedWeekly === 0
              ? "All weekly goals completed"
              : `${totalWeekly - completedWeekly} remaining to finish strong`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-1.5">Study Streak & Time</p>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-tabular">{state.streakDays} days</span>
            <span className="text-xs font-medium text-amber-700 font-mono-tabular">{totalWeekMinutes} min</span>
          </div>
          <p className="mt-3 text-xs text-slate-600">Consistent 30+ min daily exploration</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-1.5">Roadmap Milestones</p>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold text-slate-900 font-mono-tabular">
              {doneRoadmapTasks}/{allRoadmapTasks.length}
            </span>
            <span className="text-xs font-medium text-slate-500 font-mono-tabular">
              {totalSkillHours}h skills
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-600">Across 5 guided career stages</p>
        </div>
      </section>

      {/* Main Two-Column Progress Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weekly Action Plan (Left 7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Arun's Weekly Action Plan</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tick off small wins to update your readiness score
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-medium text-slate-600">
              {completedWeekly} of {totalWeekly} complete
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {state.weeklyTasks.map((task) => (
              <div key={task.id} className="py-3.5 flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => onToggleWeeklyTask(task.id)}
                  aria-label={`Mark ${task.title} as ${task.completed ? "incomplete" : "complete"}`}
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    task.completed
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "bg-white border-slate-300 hover:border-blue-500"
                  }`}
                >
                  {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium leading-snug ${
                      task.completed ? "line-through text-slate-400" : "text-slate-800"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 font-mono-tabular">
                    {task.category} · {task.dayLabel} · {task.minutes} min ·{" "}
                    <span className={task.completed ? "text-emerald-700 font-medium" : "text-amber-700 font-medium"}>
                      {task.completed ? "Done" : "Pending"}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Add Custom Weekly Goal */}
          <form onSubmit={handleAddTaskSubmit} className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a goal (e.g. Watch 1 video on robotics)"
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <select
              value={newTaskCategory}
              onChange={(e) => setNewTaskCategory(e.target.value as "Stream Prep" | "Skill" | "Project" | "Exploration")}
              aria-label="Task category"
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="Skill">Skill</option>
              <option value="Stream Prep">Stream Prep</option>
              <option value="Project">Project</option>
              <option value="Exploration">Exploration</option>
            </select>
            <button
              type="button"
              onClick={handleAddTaskSubmit}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Goal</span>
            </button>
          </form>
        </div>

        {/* Right 5 cols: Weekly Study Activity + Skill Bars */}
        <div className="lg:col-span-5 space-y-6">
          {/* Weekly Study Minutes Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Weekly Study Rhythm</h2>
                <p className="text-xs text-slate-500">Minutes spent learning & exploring</p>
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-blue-700">
                {totalWeekMinutes} min total
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 border-b border-slate-100 pb-2">
              {state.studyWeek.map((entry) => {
                const heightPct = Math.max(12, Math.round((entry.minutes / maxDayMinutes) * 100));
                return (
                  <div key={entry.day} className="flex flex-col items-center justify-end h-full gap-1.5">
                    <span className="text-[11px] font-mono-tabular text-slate-500">{entry.minutes}m</span>
                    <div className="w-full max-w-[30px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-300 ${
                          entry.day === "Sat" ? "bg-blue-600" : "bg-blue-200 hover:bg-blue-500"
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${entry.day}: ${entry.minutes} minutes, ${entry.tasksDone} tasks`}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-600">{entry.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Core Skill Mastery */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Skill Foundations</h2>
                <p className="text-xs text-slate-500">Log 30-min practice to level up</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("skills")}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                All Skills →
              </button>
            </div>

            <div className="space-y-4">
              {state.skills.slice(0, 4).map((skill) => (
                <div key={skill.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-800 truncate">{skill.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono-tabular text-slate-500">
                        {skill.progressPct}% · {skill.level}
                      </span>
                      <button
                        type="button"
                        onClick={() => onLogSkillPractice(skill.id, 30)}
                        className="px-2 py-0.5 text-xs font-medium rounded border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="Log 30 minutes of practice"
                      >
                        +30m
                      </button>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        skill.progressPct >= 65
                          ? "bg-emerald-600"
                          : skill.progressPct >= 40
                            ? "bg-blue-600"
                            : "bg-amber-500"
                      }`}
                      style={{ width: `${skill.progressPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Guided Destinations (Connected Career OS Blocks) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Next Steps">
        <button
          type="button"
          onClick={() => onNavigate("discover")}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </div>
          <h3 className="text-base font-bold text-slate-900">01. Class 11 Stream Guide</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Compare MPC, BiPC, Commerce, Design, and Diploma tracks with a 2-minute AI interest check.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("skills")}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <FolderKanban className="w-5 h-5 text-emerald-600" />
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </div>
          <h3 className="text-base font-bold text-slate-900">02. Weekend Mini-Projects</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Turn curiosity into real proof with beginner project blueprints built for Class 10 graduates.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("opportunities")}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <Trophy className="w-5 h-5 text-amber-600" />
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </div>
          <h3 className="text-base font-bold text-slate-900">03. Teen Hackathons & Grants</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Explore {state.opportunities.filter((o) => o.saved).length} saved beginner bootcamps, scholarships, and idea challenges.
          </p>
        </button>
      </section>

      {/* AI Tip Strip */}
      <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
          <p className="text-sm text-slate-700 leading-relaxed">
            <strong className="font-semibold text-slate-900">Compass Tip for Arun:</strong> You don't have to figure out your whole life today. Focus on picking your Class 11 stream and finishing one weekend mini-project this month.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenVoice}
          className="px-3.5 py-2 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Talk to Compass
        </button>
      </div>
    </div>
  );
};
