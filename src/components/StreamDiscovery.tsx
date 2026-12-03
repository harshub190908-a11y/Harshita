import React, { useState } from "react";
import { CheckCircle2, Compass, Loader2, Sparkles, Volume2 } from "lucide-react";
import { STREAM_OPTIONS } from "../data/arunJourney";
import type { QuizRecommendation, StreamId } from "../types/career";

interface StreamDiscoveryProps {
  selectedStreamId: StreamId;
  quizResult: QuizRecommendation | null;
  onSelectStream: (streamId: StreamId, targetCareer?: string) => void;
  onSaveQuizResult: (result: QuizRecommendation) => void;
  onApplyThirtyDayPlan: (planSteps: string[], streamId: StreamId, topCareer?: string) => void;
  onSpeakText: (text: string) => void;
}

const SUBJECT_CHOICES = [
  "Mathematics",
  "Physics & How Things Work",
  "Biology & Nature",
  "Computers & Coding",
  "Art, Sketching & Design",
  "Economics & Business",
  "Stories & Languages",
];

const HOBBY_CHOICES = [
  "Building or fixing gadgets",
  "Solving puzzles & brain games",
  "Drawing, posters, or editing videos",
  "Helping friends or learning health facts",
  "Organizing school events or tracking money",
  "Trying apps and wondering how they work",
];

const WORK_STYLE_CHOICES = [
  "Step-by-step logic and numbers",
  "Hands-on experiments and building real things",
  "Creative visuals, stories, and user-friendly ideas",
  "Leading teams and solving everyday community problems",
];

export const StreamDiscovery: React.FC<StreamDiscoveryProps> = ({
  selectedStreamId,
  quizResult,
  onSelectStream,
  onSaveQuizResult,
  onApplyThirtyDayPlan,
  onSpeakText,
}) => {
  const [subjects, setSubjects] = useState<string[]>(["Mathematics", "Computers & Coding"]);
  const [hobbies, setHobbies] = useState<string[]>(["Trying apps and wondering how they work", "Solving puzzles & brain games"]);
  const [workStyle, setWorkStyle] = useState<string>(WORK_STYLE_CHOICES[0]);
  const [dreamImpact, setDreamImpact] = useState<string>("Build useful technology or smart tools people use every day");
  const [freeNote, setFreeNote] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [planApplied, setPlanApplied] = useState(false);

  const toggleItem = (item: string, list: string[], setList: (next: string[]) => void) => {
    if (list.includes(item)) {
      if (list.length > 1) setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleRunAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setPlanApplied(false);

    try {
      const res = await fetch("/api/mentor/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjects,
          hobbies,
          workStyle,
          dreamImpact,
          freeNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not analyze your interests right now.");
      }
      onSaveQuizResult(data as QuizRecommendation);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const activeStream = STREAM_OPTIONS.find((s) => s.id === selectedStreamId) ?? STREAM_OPTIONS[0];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">Step 01 · After Class 10 Discovery</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Choose Your Class 11 Stream Without Confusion
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Answer four simple questions about what you enjoy, or compare all five post-10th pathways below. Remember: you can switch or combine interests later too.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onSpeakText(
              `Currently you are exploring ${activeStream.fullName}. ${activeStream.tagline} Take the short interest check to see personalized career matches.`
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-blue-600" />
          <span>Explain Current Stream</span>
        </button>
      </div>

      {/* AI Interest & Aptitude Assessment */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleRunAssessment} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Arun's 2-Minute AI Interest Check</h2>
            <p className="text-xs text-slate-500 mt-0.5">Pick what feels true to you—there are no wrong answers</p>
          </div>

          {/* Question 1 */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2.5">
              1. Which Class 10 subjects did you enjoy most?
            </label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_CHOICES.map((subj) => {
                const active = subjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleItem(subj, subjects, setSubjects)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question 2 */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2.5">
              2. What do you naturally enjoy doing in free time?
            </label>
            <div className="flex flex-wrap gap-2">
              {HOBBY_CHOICES.map((hobby) => {
                const active = hobbies.includes(hobby);
                return (
                  <button
                    key={hobby}
                    type="button"
                    onClick={() => toggleItem(hobby, hobbies, setHobbies)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer text-left ${
                      active
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {hobby}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question 3 */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2.5">
              3. How do you like solving problems?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {WORK_STYLE_CHOICES.map((style) => {
                const active = workStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setWorkStyle(style)}
                    className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-blue-50 text-blue-900 border-blue-600 font-semibold"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question 4 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dream-impact" className="block text-sm font-semibold text-slate-800 mb-1.5">
                4. What impact excites you?
              </label>
              <input
                id="dream-impact"
                type="text"
                value={dreamImpact}
                onChange={(e) => setDreamImpact(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="free-note" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Any doubt or parent question? (Optional)
              </label>
              <input
                id="free-note"
                type="text"
                value={freeNote}
                onChange={(e) => setFreeNote(e.target.value)}
                placeholder="e.g. I like coding but worry about tough physics"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <span className="text-xs text-slate-500">Powered by Compass AI Career Mentor</span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? "Analyzing Fit..." : "Get Personalized Match"}</span>
            </button>
          </div>
        </form>

        {/* Recommendation Result Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          {quizResult ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-emerald-700">AI Match Ready</p>
                  <h3 className="text-xl font-bold text-slate-900 mt-0.5">{quizResult.headline}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onSpeakText(`${quizResult.headline}. ${quizResult.whyItFits}`)}
                  aria-label="Read recommendation aloud"
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{quizResult.whyItFits}</p>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 mb-2.5">Top Career Paths For You</p>
                <div className="space-y-3">
                  {quizResult.careerMatches.map((match) => (
                    <div key={match.title} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <p className="text-sm font-semibold text-slate-900">{match.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{match.whatYouDo}</p>
                      <p className="text-xs text-blue-700 mt-1 font-medium">{match.matchReason}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 mb-2">Your Next 30-Day Starter Steps</p>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {quizResult.thirtyDayPlan.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono-tabular font-semibold text-blue-700">0{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  onApplyThirtyDayPlan(
                    quizResult.thirtyDayPlan,
                    quizResult.recommendedStreamId,
                    quizResult.careerMatches[0]?.title
                  );
                  setPlanApplied(true);
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                {planApplied ? "Added to Arun's Plan & Stream Selected" : "Apply Stream & Add Steps to My Dashboard"}
              </button>
            </div>
          ) : (
            <div className="py-8 text-center space-y-3">
              <Compass className="w-10 h-10 text-blue-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">Your Personalized Match Appears Here</h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
                Select what you like on the left and click <strong>Get Personalized Match</strong>. Compass will recommend your ideal Class 11 stream, explain future careers simply, and generate a 30-day starter plan.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Explore All 5 Post-Class-10 Streams */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Compare All 5 Streams After Class 10</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any stream to lock it as Arun's active path and tailor the roadmap & projects
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STREAM_OPTIONS.map((stream) => {
            const isSelected = stream.id === selectedStreamId;
            return (
              <div
                key={stream.id}
                className={`bg-white rounded-xl p-5 border flex flex-col justify-between transition-colors ${
                  isSelected ? "border-blue-600 ring-1 ring-blue-600" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {isSelected ? "Active Stream · Selected" : "Post-10th Pathway"}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">{stream.shortName}</h3>
                    </div>
                    {isSelected && <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />}
                  </div>

                  <p className="text-xs font-medium text-slate-700">{stream.fullName}</p>
                  <p className="text-sm text-slate-600 leading-relaxed">{stream.tagline}</p>

                  <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <p>
                      <strong className="text-slate-800">Subjects:</strong> {stream.subjects.join(" · ")}
                    </p>
                    <p>
                      <strong className="text-slate-800">Careers:</strong> {stream.emergingCareers.join(" · ")}
                    </p>
                    <p>
                      <strong className="text-slate-800">Backup door:</strong> {stream.alternativeEntry}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectStream(stream.id, stream.emergingCareers[0])}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? "bg-blue-50 text-blue-700"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    {isSelected ? "Selected for Arun" : "Choose This Stream"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${stream.shortName}. ${stream.tagline} Great for: ${stream.idealFor}`)}
                    aria-label={`Read ${stream.shortName} aloud`}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
