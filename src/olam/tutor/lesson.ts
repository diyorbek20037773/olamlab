import { create } from "zustand";
import type { PartInfo } from "@/lab/types";
import { useLab } from "@/lab/store";
import type { Demo, Lesson } from "@/content/lessons";

/** Guided tour: the lab walks through every part on its own, like a short lesson. */
type Tour = { ids: string[]; index: number; playing: boolean; lesson?: Lesson; /** The answer the class chose to the last question. */ picked?: number };
/** Team quiz: "find the part" for two teams taking turns at the board. */
type Quiz = { ids: string[]; target: string | null; team: 0 | 1; scores: [number, number]; verdict: "right" | "wrong" | null };

type LessonState = {
  tour: Tour | null;
  quiz: Quiz | null;
  /** A lesson made from a textbook page, waiting for its model to open. */
  pending: Lesson | null;
  setPending: (lesson: Lesson | null) => void;
  startLesson: (lesson: Lesson) => void;
  startTour: (parts: PartInfo[]) => void;
  step: (delta: number) => void;
  /** The class has voted: remember it and show what really happens. */
  answer: (picked: number) => void;
  /** Show the current step's part again, after its model has changed. */
  revisit: () => void;
  toggleTour: () => void;
  stopTour: () => void;
  startQuiz: (parts: PartInfo[]) => void;
  judge: (picked: string) => void;
  stopQuiz: () => void;
};

/** The demonstration the lesson is showing at this step, if any. */
export function shownDemo(tour: Tour | null): Demo | null {
  const step = tour?.lesson?.steps[tour.index];
  return step && "show" in step ? step.show : null;
}

/** Fly to a step's part; a step without one shows the whole model. */
const visit = (id: string) => useLab.getState().select(id || null);

const pick = (ids: string[], not?: string | null) => {
  const pool = ids.length > 1 ? ids.filter((i) => i !== not) : ids;
  return pool[Math.floor(Math.random() * pool.length)];
};

export const TOUR_STEP_MS = 7000;
export const LESSON_STEP_MS = 10000;

export const useLesson = create<LessonState>((set, get) => ({
  tour: null,
  quiz: null,
  pending: null,
  setPending: (pending) => set({ pending }),
  startLesson: (lesson) => {
    const ids = lesson.steps.map((s) => ("part" in s ? s.part : ""));
    set({ tour: { ids, index: 0, playing: true, lesson }, quiz: null, pending: null });
    visit(ids[0]);
  },
  startTour: (parts) => {
    if (!parts.length) return;
    const ids = parts.map((p) => p.id);
    set({ tour: { ids, index: 0, playing: true }, quiz: null });
    useLab.getState().select(ids[0]);
  },
  step: (delta) => {
    const t = get().tour;
    if (!t) return;
    const index = t.index + delta;
    if (index < 0) return;
    // A page lesson waits on its last step so the class can start the quiz.
    if (index >= t.ids.length) return t.lesson ? set({ tour: { ...t, playing: false } }) : get().stopTour();
    // The class's answer is shown next to the result, one step on, then forgotten.
    set({ tour: { ...t, index, picked: delta === 1 && t.lesson?.steps[t.index]?.ask ? t.picked : undefined } });
    visit(t.ids[index]);
  },
  answer: (picked) => {
    set((s) => (s.tour ? { tour: { ...s.tour, picked, playing: true } } : s));
    get().step(1);
  },
  revisit: () => {
    const t = get().tour;
    if (t) visit(t.ids[t.index]);
  },
  toggleTour: () => set((s) => (s.tour ? { tour: { ...s.tour, playing: !s.tour.playing } } : s)),
  stopTour: () => {
    set({ tour: null });
    useLab.getState().resetView();
  },
  startQuiz: (parts) => {
    const ids = parts.filter((p) => p.quiz !== false).map((p) => p.id);
    if (ids.length < 2) return;
    useLab.setState({ labels: false });
    useLab.getState().resetView();
    set({ quiz: { ids, target: pick(ids), team: 0, scores: [0, 0], verdict: null }, tour: null });
  },
  judge: (picked) => {
    const q = get().quiz;
    if (!q || q.verdict) return;
    const right = picked === q.target;
    const scores: [number, number] = [...q.scores];
    if (right) scores[q.team] += 1;
    set({ quiz: { ...q, verdict: right ? "right" : "wrong", scores } });
    // Show the verdict, then hand the board to the other team with a fresh question.
    setTimeout(() => {
      const cur = get().quiz;
      if (!cur) return;
      useLab.getState().resetView();
      set({ quiz: { ...cur, verdict: null, team: cur.team === 0 ? 1 : 0, target: right ? pick(cur.ids, cur.target) : cur.target } });
    }, 1600);
  },
  stopQuiz: () => {
    set({ quiz: null });
    useLab.getState().resetView();
  },
}));
