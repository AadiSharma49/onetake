import type { ProjectDraft } from "@/lib/ai/draft-project";

// Static starting points for the new-project form - no AI call, just a
// canned ProjectDraft, same shape the AI assistant produces. Removes the
// blank-page problem for the handful of video types OneTake is actually
// built for, without the latency/cost/availability of an AI round trip.
export interface ProjectTemplate extends ProjectDraft {
  key: string;
  label: string;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    key: "founder-pitch",
    label: "Founder pitch",
    title: "Investor intro",
    timeLimitMinutes: 1,
    points: [
      "Who you are and what the company does",
      "The problem you're solving",
      "Why you're the right team for it",
      "What you're asking for",
    ],
    script:
      "Hi, I'm [name], founder of [company].\nWe help [audience] solve [problem].\nWe're the right team for this because [reason].\nWe're raising [amount] to [use of funds].",
  },
  {
    key: "job-application",
    label: "Job application video",
    title: "Application video",
    timeLimitMinutes: 2,
    points: [
      "Introduce yourself",
      "Why this role/company",
      "A relevant piece of experience",
      "What you'd bring in the first 90 days",
    ],
    script:
      "Hi, I'm [name].\nI'm applying for [role] because [reason].\nAt [past experience], I [what you did and the result].\nIn my first 90 days here, I'd focus on [plan].",
  },
  {
    key: "team-update",
    label: "Team update",
    timeLimitMinutes: 1.5,
    title: "Weekly update",
    points: [
      "What shipped this week",
      "What's blocked, and what you need",
      "What's next",
    ],
    script:
      "This week the team shipped [thing].\nWe're blocked on [blocker] and need [help].\nNext up is [plan].",
  },
  {
    key: "demo-walkthrough",
    label: "Product demo walkthrough",
    title: "Demo walkthrough",
    timeLimitMinutes: 3,
    points: [
      "What the product does, in one sentence",
      "The core flow, screen-shared",
      "The one feature that sets it apart",
      "Call to action",
    ],
    script:
      "[Product] lets you [one-sentence value prop].\nHere's how it works: [walk through the core flow on screen].\nWhat makes it different is [differentiator].\nIf that's useful, [call to action].",
  },
];
