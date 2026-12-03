import React, { useState } from "react";
import { CheckCircle2, Code2, Loader2, Sparkles, Volume2 } from "lucide-react";
import { STREAM_OPTIONS } from "../data/arunJourney";
import type { ProjectIdea, SkillTrack, StreamId } from "../types/career";

interface ProjectBlueprint {
  goalSummary: string;
  freeTools: string[];
  steps: {
    stepTitle: string;
    instruction: string;
    timeEstimate: string;
  }[];
  showcaseTip: string;
}

interface LearnAndBuildProps {
  selectedStreamId: StreamId;
  skills: SkillTrack[];
  projects: ProjectIdea[];
  onLogSkillPractice: (skillId: string, minutes: number) => void;
  onCycleProjectStatus: (projectId: string) => void;
  onSpeakText: (text: string) => void;
}

export const LearnAndBuild: React.FC<LearnAndBuildProps> = ({
  selectedStreamId,
  skills,
  projects,
  onLogSkillPractice,
  onCycleProjectStatus,
  onSpeakText,
}) => {
  const [filterStream, setFilterStream] = useState<"all" | StreamId>("all");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [blueprints, setBlueprints] = useState<Record<string, ProjectBlueprint>>({});
  const [loadingProjectId, setLoadingProjectId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeStream = STREAM_OPTIONS.find((s) => s.id === selectedStreamId) ?? STREAM_OPTIONS[0];

  const visibleProjects =
    filterStream === "all" ? projects : projects.filter((p) => p.streamId === filterStream);

  const handleGenerateBlueprint = async (project: ProjectIdea) => {
    setActiveProjectId(project.id);
    if (blueprints[project.id]) return;

    setLoadingProjectId(project.id);
    setErrorMsg(null);
    try {
      const streamObj = STREAM_OPTIONS.find((s) => s.id === project.streamId);
      const res = await fetch("/api/mentor/project-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectTitle: project.title,
          streamLabel: streamObj?.shortName ?? activeStream.shortName,
          skillFocus: project.skillFocus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create project guide.");
      setBlueprints((prev) => ({ ...prev, [project.id]: data as ProjectBlueprint }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load blueprint.");
    } finally {
      setLoadingProjectId(null);
    }
  };

  const activeBlueprint = activeProjectId ? blueprints[activeProjectId] : null;
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">Step 03 · Learn & Showcase</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Upskill Daily & Build Beginner Mini-Projects
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Colleges and internships love seeing small projects you actually built. Log 30-minute practice sessions and generate beginner-friendly project guides below.
          </p>
        </div>
      </div>

      {/* Skills Progress Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Your Core Skill Tracks</h2>
          <span className="text-xs text-slate-500">Click +30m whenever you finish a lesson or challenge</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {skills.map((skill) => (
            <div key={skill.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                  <span>{skill.level}</span>
                  <span className="font-mono-tabular">
                    {skill.hoursLogged}/{skill.targetHours} hrs
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{skill.name}</h3>
                <p className="text-xs text-slate-600 mt-2">
                  <strong className="text-slate-800">Next lesson:</strong> {skill.nextLesson}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono-tabular">
                  <span className="text-slate-600">Progress</span>
                  <span className="font-semibold text-slate-900">{skill.progressPct}%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-300"
                    style={{ width: `${skill.progressPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onLogSkillPractice(skill.id, 30)}
                  className="w-full py-2 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Log +30 Min Practice
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Starter Mini-Projects + AI Blueprint Drawer */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Starter Portfolio Projects</h2>
            <p className="text-xs text-slate-500">Pick one weekend project and let Compass walk you through the steps</p>
          </div>

          {/* Segmented Stream Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilterStream("all")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterStream === "all" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Streams
            </button>
            <button
              type="button"
              onClick={() => setFilterStream(selectedStreamId)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterStream === selectedStreamId
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              My Stream ({activeStream.shortName.split("·")[0].trim()})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Project Cards List */}
          <div className="lg:col-span-7 space-y-3">
            {visibleProjects.map((project) => {
              const streamLabel = STREAM_OPTIONS.find((s) => s.id === project.streamId)?.shortName ?? "";
              const isSelected = activeProjectId === project.id;
              return (
                <div
                  key={project.id}
                  className={`bg-white rounded-xl border p-5 transition-colors ${
                    isSelected ? "border-blue-600 ring-1 ring-blue-600/20" : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        {streamLabel} · {project.difficulty} ·{" "}
                        <span
                          className={
                            project.status === "Completed"
                              ? "text-emerald-700 font-semibold"
                              : project.status === "In Progress"
                                ? "text-blue-700 font-semibold"
                                : "text-slate-600"
                          }
                        >
                          {project.status}
                        </span>
                      </p>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{project.title}</h3>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{project.whyItHelps}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    <strong className="text-slate-700">Skills learned:</strong> {project.skillFocus}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleGenerateBlueprint(project)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Open Step-by-Step Guide</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCycleProjectStatus(project.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Update Status ({project.status})</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* AI Project Blueprint Panel */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sticky top-24">
            {loadingProjectId ? (
              <div className="py-12 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
                <p className="text-sm font-medium text-slate-700">Building a beginner-friendly guide for Arun...</p>
              </div>
            ) : errorMsg ? (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            ) : activeBlueprint && activeProject ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-blue-700">Weekend Blueprint</p>
                    <h3 className="text-lg font-bold text-slate-900 mt-0.5">{activeProject.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSpeakText(
                        `Project guide for ${activeProject.title}. ${activeBlueprint.goalSummary}. Step 1: ${activeBlueprint.steps[0]?.stepTitle}. ${activeBlueprint.steps[0]?.instruction}`
                      )
                    }
                    aria-label="Read project guide aloud"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{activeBlueprint.goalSummary}</p>

                <div className="text-xs text-slate-600">
                  <strong className="text-slate-800">Free tools to use:</strong> {activeBlueprint.freeTools.join(" · ")}
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  {activeBlueprint.steps.map((step, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          0{idx + 1}. {step.stepTitle}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-slate-500">{step.timeEstimate}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.instruction}</p>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/70 text-xs text-emerald-900">
                  <strong>Showcase tip:</strong> {activeBlueprint.showcaseTip}
                </div>
              </div>
            ) : (
              <div className="py-10 text-center space-y-3">
                <Code2 className="w-9 h-9 text-blue-600 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">Beginner Project Coach</h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                  Select <strong>Open Step-by-Step Guide</strong> on any project card to get simple weekend instructions and free tools.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
