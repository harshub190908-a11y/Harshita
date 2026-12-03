import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Compass,
  FolderKanban,
  LayoutDashboard,
  Map,
  Menu,
  Mic,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import { ARUN_AVATAR_URL, INITIAL_ARUN_STATE, STREAM_OPTIONS } from "./data/arunJourney";
import { ProgressDashboard } from "./components/ProgressDashboard";
import { StreamDiscovery } from "./components/StreamDiscovery";
import { CareerRoadmap } from "./components/CareerRoadmap";
import { LearnAndBuild } from "./components/LearnAndBuild";
import { OpportunitiesHub } from "./components/OpportunitiesHub";
import { VoiceMentorPanel } from "./components/VoiceMentorPanel";
import type {
  ArunState,
  ChatMessage,
  PageId,
  QuizRecommendation,
  StreamId,
} from "./types/career";

const STORAGE_KEY = "pathfinder_arun_state_v1";

const NAV_ITEMS: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Progress Tracker", icon: LayoutDashboard },
  { id: "discover", label: "Stream Explorer", icon: Compass },
  { id: "roadmap", label: "Career Roadmap", icon: Map },
  { id: "skills", label: "Learn & Projects", icon: FolderKanban },
  { id: "opportunities", label: "Opportunities", icon: Trophy },
];

function getInitialState(): ArunState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ArunState;
      if (parsed && parsed.studentName && Array.isArray(parsed.weeklyTasks)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read error
  }
  return INITIAL_ARUN_STATE;
}

function formatNow(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function App() {
  const [state, setState] = useState<ArunState>(getInitialState);
  const [activePage, setActivePage] = useState<PageId>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      role: "assistant",
      text: "Hi Arun! Congrats on completing Class 10. I'm Compass, your career buddy. Ask me anything about Class 11 streams, skills, or beginner projects—or tap the mic and say things like 'Open my roadmap' to navigate!",
      spokenSummary:
        "Hi Arun! Congrats on completing Class 10. Ask me anything about Class 11 streams, or tap the mic to navigate hands-free.",
      timestamp: formatNow(),
      suggestions: [
        "Which stream fits me after 10th?",
        "Open my career roadmap",
        "Suggest a beginner project",
      ],
    },
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [useNaturalTts, setUseNaturalTts] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write error
    }
  }, [state]);

  const showNotice = useCallback((msg: string) => {
    setActionNotice(msg);
    window.setTimeout(() => {
      setActionNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakWithBrowser = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
    utterance.pitch = 1.02;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, []);

  const speakText = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      stopSpeaking();
      setIsSpeaking(true);

      if (useNaturalTts) {
        try {
          const res = await fetch("/api/voice/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
          });
          const data = await res.json();
          if (res.ok && data.audioBase64) {
            const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
            audioRef.current = audio;
            audio.onended = () => setIsSpeaking(false);
            audio.onerror = () => {
              setIsSpeaking(false);
              speakWithBrowser(text);
            };
            await audio.play();
            return;
          }
        } catch {
          // Fall back smoothly to browser speech synthesis
        }
      }

      speakWithBrowser(text);
    },
    [stopSpeaking, useNaturalTts, speakWithBrowser]
  );

  // State updaters
  const handleToggleWeeklyTask = useCallback((taskId: string) => {
    setState((prev) => {
      const nextTasks = prev.weeklyTasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      );
      return { ...prev, weeklyTasks: nextTasks };
    });
  }, []);

  const handleAddWeeklyTask = useCallback(
    (title: string, category: "Stream Prep" | "Skill" | "Project" | "Exploration", minutes: number) => {
      setState((prev) => ({
        ...prev,
        weeklyTasks: [
          ...prev.weeklyTasks,
          {
            id: `wt-${Date.now()}`,
            title,
            category,
            minutes,
            completed: false,
            dayLabel: "Today",
          },
        ],
      }));
    },
    []
  );

  const handleLogSkillPractice = useCallback((skillId: string, minutes: number) => {
    setState((prev) => {
      const addHours = minutes / 60;
      const nextSkills = prev.skills.map((sk) => {
        if (sk.id !== skillId) return sk;
        const nextHours = Number((sk.hoursLogged + addHours).toFixed(1));
        const nextPct = Math.min(100, Math.round((nextHours / sk.targetHours) * 100));
        const nextLevel: "Starter" | "Building" | "Ready" =
          nextPct >= 75 ? "Ready" : nextPct >= 45 ? "Building" : "Starter";
        return {
          ...sk,
          hoursLogged: nextHours,
          progressPct: nextPct,
          level: nextLevel,
        };
      });

      const nextWeek = prev.studyWeek.map((day, idx) =>
        idx === prev.studyWeek.length - 1
          ? { ...day, minutes: day.minutes + minutes, tasksDone: day.tasksDone + 1 }
          : day
      );

      return { ...prev, skills: nextSkills, studyWeek: nextWeek };
    });
    showNotice("Logged +30 min skill practice!");
  }, [showNotice]);

  const handleSelectStream = useCallback(
    (streamId: StreamId, targetCareer?: string) => {
      const streamObj = STREAM_OPTIONS.find((s) => s.id === streamId);
      setState((prev) => ({
        ...prev,
        selectedStreamId: streamId,
        targetCareer: targetCareer || streamObj?.emergingCareers[0] || prev.targetCareer,
      }));
      if (streamObj) {
        showNotice(`Active stream updated to ${streamObj.shortName}`);
      }
    },
    [showNotice]
  );

  const handleSaveQuizResult = useCallback((result: QuizRecommendation) => {
    setState((prev) => ({ ...prev, quizResult: result }));
  }, []);

  const handleApplyThirtyDayPlan = useCallback(
    (planSteps: string[], streamId: StreamId, topCareer?: string) => {
      const streamObj = STREAM_OPTIONS.find((s) => s.id === streamId);
      setState((prev) => {
        const existingTitles = new Set(prev.weeklyTasks.map((t) => t.title.toLowerCase()));
        const addedTasks = planSteps
          .filter((step) => !existingTitles.has(step.toLowerCase()))
          .map((step, idx) => ({
            id: `wt-ai-${Date.now()}-${idx}`,
            title: step,
            category: "Stream Prep" as const,
            minutes: 25,
            completed: false,
            dayLabel: `Week ${idx + 1}`,
          }));

        return {
          ...prev,
          selectedStreamId: streamId,
          targetCareer: topCareer || streamObj?.emergingCareers[0] || prev.targetCareer,
          weeklyTasks: [...prev.weeklyTasks, ...addedTasks],
        };
      });
      showNotice("Applied your AI stream match & added 30-day starter tasks!");
    },
    [showNotice]
  );

  const handleToggleMilestoneTask = useCallback((stageId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      roadmap: prev.roadmap.map((stage) =>
        stage.id !== stageId
          ? stage
          : {
              ...stage,
              tasks: stage.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
            }
      ),
    }));
  }, []);

  const handleAddMilestoneTask = useCallback((stageId: string, label: string) => {
    setState((prev) => ({
      ...prev,
      roadmap: prev.roadmap.map((stage) =>
        stage.id !== stageId
          ? stage
          : {
              ...stage,
              tasks: [...stage.tasks, { id: `rm-custom-${Date.now()}`, label, done: false }],
            }
      ),
    }));
  }, []);

  const handleCycleProjectStatus = useCallback((projectId: string) => {
    const order: Array<"Not Started" | "In Progress" | "Completed"> = [
      "Not Started",
      "In Progress",
      "Completed",
    ];
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const nextStatus = order[(order.indexOf(p.status) + 1) % order.length];
        return { ...p, status: nextStatus };
      }),
    }));
  }, []);

  const handleToggleOpportunitySaved = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) => (o.id === id ? { ...o, saved: !o.saved } : o)),
    }));
  }, []);

  const handleToggleOpportunityApplied = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) => (o.id === id ? { ...o, applied: !o.applied } : o)),
    }));
  }, []);

  const handleSendMessage = useCallback(
    async (text: string) => {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text,
        timestamp: formatNow(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);

      try {
        const res = await fetch("/api/mentor/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            currentPage: activePage,
            studentContext: {
              studentName: state.studentName,
              gradeStatus: state.gradeStatus,
              selectedStreamId: state.selectedStreamId,
              targetCareer: state.targetCareer,
              weeklyTasks: state.weeklyTasks.map((t) => ({ title: t.title, completed: t.completed })),
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not reach Compass right now.");
        }

        const navTarget = data.navigateTo as string | undefined;
        if (
          navTarget &&
          navTarget !== "none" &&
          ["dashboard", "discover", "roadmap", "skills", "opportunities"].includes(navTarget)
        ) {
          setActivePage(navTarget as PageId);
          const navLabel = NAV_ITEMS.find((n) => n.id === navTarget)?.label ?? navTarget;
          showNotice(`Compass navigated to ${navLabel}`);
        }

        const streamTarget = data.selectStream as string | undefined;
        if (
          streamTarget &&
          streamTarget !== "none" &&
          ["mpc", "bipc", "mec", "arts_design", "vocational_tech"].includes(streamTarget)
        ) {
          handleSelectStream(streamTarget as StreamId);
        }

        const keyword = (data.completeTaskKeyword as string | undefined)?.trim().toLowerCase();
        if (keyword) {
          setState((prev) => ({
            ...prev,
            weeklyTasks: prev.weeklyTasks.map((t) =>
              t.title.toLowerCase().includes(keyword) ? { ...t, completed: true } : t
            ),
          }));
          showNotice(`Marked task matching "${keyword}" complete`);
        }

        const replyText = data.reply || "I'm right here to help you figure out your next step, Arun!";
        const spokenText = data.spokenSummary || replyText;

        const botMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: replyText,
          spokenSummary: spokenText,
          timestamp: formatNow(),
          suggestions: Array.isArray(data.quickSuggestions) ? data.quickSuggestions : undefined,
        };
        setMessages((prev) => [...prev, botMsg]);

        if (autoSpeak) {
          speakText(spokenText);
        }
      } catch (err: unknown) {
        const errText = err instanceof Error ? err.message : "Something went wrong.";
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            text: `Oops, I couldn't connect right now (${errText}). Please try again in a moment.`,
            timestamp: formatNow(),
          },
        ]);
      } finally {
        setIsThinking(false);
      }
    },
    [messages, activePage, state, autoSpeak, speakText, showNotice, handleSelectStream]
  );

  const handleAskMentorFromPage = useCallback(
    (question: string) => {
      setMentorOpen(true);
      handleSendMessage(question);
    },
    [handleSendMessage]
  );

  const handleResetDemo = () => {
    stopSpeaking();
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_ARUN_STATE);
    setActivePage("dashboard");
    showNotice("Reset Arun's journey back to initial Class 10 demo state");
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];
  const activeStreamObj = STREAM_OPTIONS.find((s) => s.id === state.selectedStreamId) ?? STREAM_OPTIONS[0];

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-slate-200 bg-white sticky top-0 h-screen shrink-0">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActivePage("dashboard")}
            className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            PathFinder
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-blue-600" : "text-slate-400"}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={ARUN_AVATAR_URL}
              alt="Arun"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{state.studentName}</p>
              <p className="text-xs text-slate-500 truncate">{activeStreamObj.shortName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Journey</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/30" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-lg font-extrabold text-slate-900">PathFinder</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActivePage(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer ${
                      active ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  handleResetDemo();
                  setMobileMenuOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Journey</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Clean single row */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Arun's Career OS</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMentorOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>Voice & AI Mentor</span>
            </button>
          </div>
        </header>

        {/* Subtle Voice/Agent Action Feedback */}
        {actionNotice && (
          <div className="bg-blue-600 text-white text-xs font-medium px-6 py-2 flex items-center justify-between">
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-8">
          {activePage === "dashboard" && (
            <ProgressDashboard
              state={state}
              onToggleWeeklyTask={handleToggleWeeklyTask}
              onAddWeeklyTask={handleAddWeeklyTask}
              onLogSkillPractice={handleLogSkillPractice}
              onNavigate={setActivePage}
              onSpeakText={speakText}
              onOpenVoice={() => setMentorOpen(true)}
            />
          )}

          {activePage === "discover" && (
            <StreamDiscovery
              selectedStreamId={state.selectedStreamId}
              quizResult={state.quizResult}
              onSelectStream={handleSelectStream}
              onSaveQuizResult={handleSaveQuizResult}
              onApplyThirtyDayPlan={handleApplyThirtyDayPlan}
              onSpeakText={speakText}
            />
          )}

          {activePage === "roadmap" && (
            <CareerRoadmap
              selectedStreamId={state.selectedStreamId}
              targetCareer={state.targetCareer}
              roadmap={state.roadmap}
              onToggleMilestoneTask={handleToggleMilestoneTask}
              onAddMilestoneTask={handleAddMilestoneTask}
              onAskMentor={handleAskMentorFromPage}
              onSpeakText={speakText}
            />
          )}

          {activePage === "skills" && (
            <LearnAndBuild
              selectedStreamId={state.selectedStreamId}
              skills={state.skills}
              projects={state.projects}
              onLogSkillPractice={handleLogSkillPractice}
              onCycleProjectStatus={handleCycleProjectStatus}
              onSpeakText={speakText}
            />
          )}

          {activePage === "opportunities" && (
            <OpportunitiesHub
              opportunities={state.opportunities}
              onToggleSaved={handleToggleOpportunitySaved}
              onToggleApplied={handleToggleOpportunityApplied}
              onAskMentor={handleAskMentorFromPage}
              onSpeakText={speakText}
            />
          )}
        </main>
      </div>

      {/* Persistent Voice & AI Companion Drawer */}
      <VoiceMentorPanel
        isOpen={mentorOpen}
        onClose={() => setMentorOpen(false)}
        messages={messages}
        isThinking={isThinking}
        autoSpeak={autoSpeak}
        onToggleAutoSpeak={() => setAutoSpeak((v) => !v)}
        useNaturalTts={useNaturalTts}
        onToggleNaturalTts={() => setUseNaturalTts((v) => !v)}
        onSendMessage={handleSendMessage}
        onSpeakText={speakText}
        isSpeaking={isSpeaking}
        onStopSpeaking={stopSpeaking}
      />
    </div>
  );
}
