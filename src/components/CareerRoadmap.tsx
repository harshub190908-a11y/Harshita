import React, { useState } from "react";
import { Check, MessageCircle, Plus, Volume2 } from "lucide-react";
import { STREAM_OPTIONS } from "../data/arunJourney";
import type { RoadmapMilestone, StreamId } from "../types/career";

interface CareerRoadmapProps {
  selectedStreamId: StreamId;
  targetCareer: string;
  roadmap: RoadmapMilestone[];
  onToggleMilestoneTask: (stageId: string, taskId: string) => void;
  onAddMilestoneTask: (stageId: string, label: string) => void;
  onAskMentor: (question: string) => void;
  onSpeakText: (text: string) => void;
}

export const CareerRoadmap: React.FC<CareerRoadmapProps> = ({
  selectedStreamId,
  targetCareer,
  roadmap,
  onToggleMilestoneTask,
  onAddMilestoneTask,
  onAskMentor,
  onSpeakText,
}) => {
  const [draftByStage, setDraftByStage] = useState<Record<string, string>>({});
  const activeStream = STREAM_OPTIONS.find((s) => s.id === selectedStreamId) ?? STREAM_OPTIONS[0];

  const allTasks = roadmap.flatMap((m) => m.tasks);
  const completedCount = allTasks.filter((t) => t.done).length;
  const overallPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const handleAdd = (stageId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (draftByStage[stageId] ?? "").trim();
    if (!text) return;
    onAddMilestoneTask(stageId, text);
    setDraftByStage((prev) => ({ ...prev, [stageId]: "" }));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            Step 02 · {activeStream.shortName} · Target: {targetCareer}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Your 5-Stage Roadmap From Class 10 to Your First Job
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Every big goal becomes easy when broken into stages. Focus on Stage 1 right now—the later stages unlock naturally as you grow.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <p className="text-xs text-slate-500">Roadmap Progress</p>
            <p className="text-lg font-bold font-mono-tabular text-slate-900">
              {completedCount}/{allTasks.length} ({overallPct}%)
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onSpeakText(
                `You have completed ${completedCount} of ${allTasks.length} milestones on your ${activeStream.shortName} roadmap toward ${targetCareer}. Right now your focus is Stage 1: After Class 10 Discovery.`
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-blue-600" />
            <span>Read Roadmap</span>
          </button>
        </div>
      </div>

      {/* Stages */}
      <div className="space-y-5">
        {roadmap.map((stage) => {
          const stageDone = stage.tasks.filter((t) => t.done).length;
          const stageTotal = stage.tasks.length;
          const stagePct = stageTotal > 0 ? Math.round((stageDone / stageTotal) * 100) : 0;
          const isCurrent = stage.stageNumber === 1;

          return (
            <section
              key={stage.id}
              className={`bg-white rounded-xl border p-6 ${
                isCurrent ? "border-blue-600 ring-1 ring-blue-600/20" : "border-slate-200"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 font-mono-tabular">
                    Stage 0{stage.stageNumber} · {stage.timeframe} · {stageDone}/{stageTotal} complete
                    {isCurrent ? " · Active Now" : ""}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">{stage.stageTitle}</h2>
                  <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">{stage.summary}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-mono-tabular font-semibold text-slate-700">
                    {stagePct}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onAskMentor(
                        `Can you explain Stage ${stage.stageNumber} (${stage.stageTitle}) simply for my ${activeStream.shortName} path?`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ask Mentor</span>
                  </button>
                </div>
              </div>

              {/* Tasks */}
              <div className="divide-y divide-slate-100 my-3">
                {stage.tasks.map((task) => (
                  <div key={task.id} className="py-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleMilestoneTask(stage.id, task.id)}
                      aria-label={`Toggle ${task.label}`}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                        task.done
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "bg-white border-slate-300 hover:border-blue-500"
                      }`}
                    >
                      {task.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </button>
                    <span
                      className={`text-sm ${
                        task.done ? "line-through text-slate-400" : "text-slate-800 font-medium"
                      }`}
                    >
                      {task.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Alternative path + add custom milestone */}
              <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  <strong className="text-slate-800">Alternative pathway:</strong> {stage.alternativePath}
                </p>

                <form onSubmit={(e) => handleAdd(stage.id, e)} className="flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={draftByStage[stage.id] ?? ""}
                    onChange={(e) =>
                      setDraftByStage((prev) => ({ ...prev, [stage.id]: e.target.value }))
                    }
                    placeholder="Add milestone..."
                    className="w-44 sm:w-52 px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
