import React, { useState } from "react";
import { Bookmark, Check, MessageCircle, Search, Volume2 } from "lucide-react";
import type { OpportunityItem } from "../types/career";

interface OpportunitiesHubProps {
  opportunities: OpportunityItem[];
  onToggleSaved: (id: string) => void;
  onToggleApplied: (id: string) => void;
  onAskMentor: (question: string) => void;
  onSpeakText: (text: string) => void;
}

export const OpportunitiesHub: React.FC<OpportunitiesHubProps> = ({
  opportunities,
  onToggleSaved,
  onToggleApplied,
  onAskMentor,
  onSpeakText,
}) => {
  const [typeFilter, setTypeFilter] = useState<"All" | "Hackathon" | "Workshop" | "Olympiad" | "Scholarship">("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = opportunities.filter((item) => {
    const matchesType = typeFilter === "All" || item.type === typeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.eligibility.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const savedCount = opportunities.filter((o) => o.saved).length;
  const appliedCount = opportunities.filter((o) => o.applied).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            Step 04 · Safe, Beginner-Friendly Participation
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Hackathons, Scholarships & Teen Bootcamps
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            You don't need to wait until college! These real programs welcome Class 10–12 students with zero prior experience.
          </p>
        </div>

        <div className="text-xs font-mono-tabular text-slate-600 shrink-0">
          Saved: <strong className="text-slate-900">{savedCount}</strong> · Applied:{" "}
          <strong className="text-emerald-700">{appliedCount}</strong>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(["All", "Hackathon", "Workshop", "Olympiad", "Scholarship"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === tab ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search opportunities..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
      </div>

      {/* Opportunities Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No opportunities match that filter.</p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter("All");
              setSearchQuery("");
            }}
            className="mt-3 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {item.type} · {item.deadline}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">{item.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${item.title}. ${item.description} Eligibility: ${item.eligibility}. Outcome: ${item.rewardOrOutcome}.`)}
                    aria-label={`Read ${item.title} aloud`}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>

                <div className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                  <p>
                    <strong className="text-slate-800">Who can join:</strong> {item.eligibility}
                  </p>
                  <p>
                    <strong className="text-slate-800">What you gain:</strong> {item.rewardOrOutcome}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSaved(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    item.saved
                      ? "bg-blue-50 border-blue-200 text-blue-700"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{item.saved ? "Saved" : "Save"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleApplied(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    item.applied
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{item.applied ? "Applied" : "Mark Applied"}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onAskMentor(
                      `How should a Class 10 student like me prepare for ${item.title}? Give me 3 simple steps.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-auto"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>How to Prepare</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
