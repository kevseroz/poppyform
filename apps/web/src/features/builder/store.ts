import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import {
  emptyDraftContent,
  MAX_QUESTIONS,
  withLocale,
  type DraftContent,
  type Locale,
  type Question,
  type QuestionType,
  type Rule,
  type Screens,
  type Theme,
} from '@poppyform/shared'
import { cloneQuestion, newQuestion, newRule } from './factory'

export type ThemePatch = Partial<Omit<Theme, 'colors'>> & { colors?: Partial<Theme['colors']> }

/** A question id, or one of the two fixed screens. */
export type Selection = string | 'welcome' | 'thankYou' | null

const HISTORY_LIMIT = 100
/** Edits to the same field within this window are one undo step (typing a word ≠ 10 steps). */
const GROUP_MS = 1000

type BuilderState = {
  formId: string | null
  /** Which page visit loaded this draft. The builder renders only for its own load. */
  session: string | null
  draft: DraftContent
  selected: Selection
  past: DraftContent[]
  future: DraftContent[]
  lastGroup: { key: string; at: number } | null
  /** Bumped on every change to the draft, including undo and redo. Autosave watches it. */
  version: number

  load: (formId: string, draft: DraftContent, session: string) => void
  select: (selection: Selection) => void
  undo: () => void
  redo: () => void

  addQuestion: (type: QuestionType) => void
  updateQuestion: (id: string, patch: Partial<Question>, group?: string) => void
  changeType: (id: string, type: QuestionType) => void
  duplicateQuestion: (id: string) => void
  removeQuestion: (id: string) => void
  moveQuestion: (from: number, to: number) => void
  addRule: (questionId: string) => void
  updateRule: (
    id: string,
    when: Partial<Rule['when']>,
    then?: Partial<Rule['then']>,
    group?: string,
  ) => void
  removeRule: (id: string) => void
  moveRule: (id: string, by: -1 | 1) => void
  updateScreen: <K extends keyof Screens>(
    screen: K,
    patch: Partial<Screens[K]>,
    group?: string,
  ) => void
  updateTheme: (patch: ThemePatch, group?: string) => void
  setTheme: (theme: Theme) => void
  /** The form's language; untouched starter text ("Start") follows it. */
  setFormLocale: (locale: Locale) => void
}

function stillExists(draft: DraftContent, selected: Selection): Selection {
  if (selected === 'welcome' || selected === 'thankYou' || selected === null) return selected
  return draft.questions.some((q) => q.id === selected)
    ? selected
    : (draft.questions[0]?.id ?? null)
}

/** The editor's state. A plain store, so non-React code (autosave) can read and watch it. */
export const builderStore = createStore<BuilderState>()((set, get) => {
  /** Apply a change and record the previous draft for undo. */
  function change(recipe: (d: DraftContent) => DraftContent, group?: string, select?: Selection) {
    const { draft, past, lastGroup, version } = get()
    const now = Date.now()
    const sameGroup = group && lastGroup?.key === group && now - lastGroup.at < GROUP_MS
    const next = recipe(draft)
    set({
      draft: next,
      past: sameGroup ? past : [...past, draft].slice(-HISTORY_LIMIT),
      future: [],
      lastGroup: group ? { key: group, at: now } : null,
      version: version + 1,
      ...(select !== undefined && { selected: select }),
    })
  }

  const mapQuestion = (id: string, fn: (q: Question) => Question) => (d: DraftContent) => ({
    ...d,
    questions: d.questions.map((q) => (q.id === id ? fn(q) : q)),
  })

  return {
    formId: null,
    session: null,
    draft: emptyDraftContent(),
    selected: null,
    past: [],
    future: [],
    lastGroup: null,
    version: 0,

    load: (formId, draft, session) =>
      set({
        formId,
        session,
        draft,
        selected: draft.questions[0]?.id ?? null,
        past: [],
        future: [],
        lastGroup: null,
        version: 0,
      }),

    select: (selected) => set({ selected, lastGroup: null }),

    undo: () => {
      const { past, future, draft, selected, version } = get()
      const previous = past.at(-1)
      if (!previous) return
      set({
        draft: previous,
        past: past.slice(0, -1),
        future: [draft, ...future],
        lastGroup: null,
        version: version + 1,
        selected: stillExists(previous, selected),
      })
    },

    redo: () => {
      const { past, future, draft, selected, version } = get()
      const next = future[0]
      if (!next) return
      set({
        draft: next,
        past: [...past, draft],
        future: future.slice(1),
        lastGroup: null,
        version: version + 1,
        selected: stillExists(next, selected),
      })
    },

    addQuestion: (type) => {
      const { draft, selected } = get()
      if (draft.questions.length >= MAX_QUESTIONS) return
      const question = newQuestion(type, undefined, draft.locale)
      // New questions go under the selected one, or at the end.
      const at = draft.questions.findIndex((q) => q.id === selected)
      const index = at === -1 ? draft.questions.length : at + 1
      change(
        (d) => ({ ...d, questions: d.questions.toSpliced(index, 0, question) }),
        undefined,
        question.id,
      )
    },

    updateQuestion: (id, patch, group) =>
      change(
        mapQuestion(id, (q) => ({ ...q, ...patch }) as Question),
        group ? `${id}:${group}` : undefined,
      ),

    changeType: (id, type) =>
      change(mapQuestion(id, (q) => newQuestion(type, q, get().draft.locale))),

    duplicateQuestion: (id) => {
      const { draft } = get()
      const index = draft.questions.findIndex((q) => q.id === id)
      const source = draft.questions[index]
      if (!source || draft.questions.length >= MAX_QUESTIONS) return
      const copy = cloneQuestion(source)
      change(
        (d) => ({ ...d, questions: d.questions.toSpliced(index + 1, 0, copy) }),
        undefined,
        copy.id,
      )
    },

    removeQuestion: (id) => {
      const { draft } = get()
      const index = draft.questions.findIndex((q) => q.id === id)
      if (index === -1) return
      // Select the next question, or the previous one if this was the last.
      const neighbour = draft.questions[index + 1] ?? draft.questions[index - 1]
      change(
        // Its own rules go with it (undo brings both back). Rules that jump *to* it stay and
        // show a warning, so the owner decides where they should go instead.
        (d) => ({
          ...d,
          questions: d.questions.filter((q) => q.id !== id),
          rules: d.rules.filter((rule) => rule.when.questionId !== id),
        }),
        undefined,
        neighbour?.id ?? null,
      )
    },

    moveQuestion: (from, to) => {
      if (from === to) return
      change((d) => {
        const questions = [...d.questions]
        const [moved] = questions.splice(from, 1)
        if (moved) questions.splice(to, 0, moved)
        return { ...d, questions }
      })
    },

    addRule: (questionId) => {
      const q = get().draft.questions.find((x) => x.id === questionId)
      if (!q) return
      const rule = newRule(q)
      change((d) => ({ ...d, rules: [...d.rules, rule] }))
    },

    updateRule: (id, when, then, group) =>
      change(
        (d) => ({
          ...d,
          rules: d.rules.map((rule) =>
            rule.id === id
              ? { ...rule, when: { ...rule.when, ...when }, then: { ...rule.then, ...then } }
              : rule,
          ),
        }),
        group ? `${id}:${group}` : undefined,
      ),

    removeRule: (id) => change((d) => ({ ...d, rules: d.rules.filter((rule) => rule.id !== id) })),

    /** Order matters (first match wins), so a rule can move up or down among its question's rules. */
    moveRule: (id, by) =>
      change((d) => {
        const rule = d.rules.find((x) => x.id === id)
        if (!rule) return d
        const siblings = d.rules.filter((x) => x.when.questionId === rule.when.questionId)
        const swapWith = siblings[siblings.indexOf(rule) + by]
        if (!swapWith) return d
        const a = d.rules.indexOf(rule)
        const b = d.rules.indexOf(swapWith)
        const rules = [...d.rules]
        rules[a] = swapWith
        rules[b] = rule
        return { ...d, rules }
      }),

    updateScreen: (screen, patch, group) =>
      change(
        (d) => ({ ...d, screens: { ...d.screens, [screen]: { ...d.screens[screen], ...patch } } }),
        group ? `${screen}:${group}` : undefined,
      ),

    // Dragging a colour picker fires many changes; the group makes them one undo step.
    updateTheme: (patch, group) =>
      change(
        (d) => ({
          ...d,
          theme: { ...d.theme, ...patch, colors: { ...d.theme.colors, ...patch.colors } },
        }),
        group ? `theme:${group}` : undefined,
      ),

    setTheme: (theme) => change((d) => ({ ...d, theme: structuredClone(theme) })),

    setFormLocale: (locale) => change((d) => withLocale(d, locale)),
  }
})

export function useBuilder<T>(selector: (state: BuilderState) => T): T {
  return useStore(builderStore, selector)
}

/** The selected question, if a question (not a screen) is selected. */
export function useSelectedQuestion() {
  return useBuilder((s) => s.draft.questions.find((q) => q.id === s.selected) ?? null)
}
