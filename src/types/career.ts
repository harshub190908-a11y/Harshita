export type PageId = "dashboard" | "discover" | "roadmap" | "skills" | "opportunities";

export type StreamId = "mpc" | "bipc" | "mec" | "arts_design" | "vocational_tech";

export interface StreamOption {
  id: StreamId;
  shortName: string;
  fullName: string;
  tagline: string;
  subjects: string[];
  idealFor: string;
  emergingCareers: string[];
  alternativeEntry: string;
  firstYearFocus: string;
}

export interface WeeklyTask {
  id: string;
  title: string;
  category: "Stream Prep" | "Skill" | "Project" | "Exploration";
  minutes: number;
  completed: boolean;
  dayLabel: string;
}

export interface RoadmapMilestone {
  id: string;
  stageNumber: number;
  stageTitle: string;
  timeframe: string;
  summary: string;
  alternativePath: string;
  tasks: {
    id: string;
    label: string;
    done: boolean;
  }[];
}

export interface SkillTrack {
  id: string;
  name: string;
  level: "Starter" | "Building" | "Ready";
  progressPct: number;
  hoursLogged: number;
  targetHours: number;
  nextLesson: string;
  streamTags: StreamId[];
}

export interface ProjectIdea {
  id: string;
  title: string;
  streamId: StreamId;
  difficulty: "Weekend Starter" | "1-Week Build";
  skillFocus: string;
  whyItHelps: string;
  status: "Not Started" | "In Progress" | "Completed";
}

export interface OpportunityItem {
  id: string;
  title: string;
  type: "Hackathon" | "Scholarship" | "Olympiad" | "Workshop";
  eligibility: string;
  deadline: string;
  rewardOrOutcome: string;
  description: string;
  saved: boolean;
  applied: boolean;
}

export interface QuizRecommendation {
  recommendedStreamId: StreamId;
  runnerUpStreamId: StreamId;
  headline: string;
  whyItFits: string;
  careerMatches: {
    title: string;
    whatYouDo: string;
    matchReason: string;
  }[];
  thirtyDayPlan: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  spokenSummary?: string;
  timestamp: string;
  suggestions?: string[];
}

export interface StudyDayLog {
  day: string;
  minutes: number;
  tasksDone: number;
}

export interface ArunState {
  studentName: string;
  gradeStatus: string;
  selectedStreamId: StreamId;
  targetCareer: string;
  streakDays: number;
  weeklyTasks: WeeklyTask[];
  roadmap: RoadmapMilestone[];
  skills: SkillTrack[];
  projects: ProjectIdea[];
  opportunities: OpportunityItem[];
  studyWeek: StudyDayLog[];
  quizResult: QuizRecommendation | null;
}
