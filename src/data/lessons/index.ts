export interface LessonPhase {
  id: string;
  type: "dialogo" | "multipla_escolha" | "lacuna" | "desafio_final" | string;
  conteudo: any;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  ordem: number;
  level: CefrLevel;
  icon?: string;
  phases: LessonPhase[];
}

export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export const CEFR_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const getNextCefrLevel = (current: CefrLevel): CefrLevel | null => {
  const idx = CEFR_LEVELS.indexOf(current);
  if (idx < 0 || idx + 1 >= CEFR_LEVELS.length) return null;
  return CEFR_LEVELS[idx + 1];
};

export const getLessonsByLevel = (level: CefrLevel): Lesson[] =>
  lessons.filter((l) => l.level === level);

const lessonModules = import.meta.glob("./*.json", {
  eager: true,
}) as Record<string, { default: Lesson }>;

const lessonsRaw: Lesson[] = Object.values(lessonModules).map((module) => module.default);

export const lessons: Lesson[] = [...lessonsRaw].sort((a, b) => a.ordem - b.ordem);

export const getLessonById = (id: string): Lesson | undefined =>
  lessons.find((l) => l.id === id);

export const getNextLesson = (id: string): Lesson | undefined => {
  const idx = lessons.findIndex((l) => l.id === id);
  if (idx < 0 || idx + 1 >= lessons.length) return undefined;
  return lessons[idx + 1];
};