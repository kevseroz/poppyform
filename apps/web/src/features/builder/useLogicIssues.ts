import { useMemo } from 'react'
import { ruleProblems, ruleWarnings } from '@poppyform/shared'
import { useBuilder } from './store'

/** Broken rules (block publishing) and rules that skip nothing (usually after a reorder). */
export function useLogicIssues() {
  const draft = useBuilder((s) => s.draft)
  return useMemo(() => {
    const problems = ruleProblems(draft)
    const warnings = ruleWarnings(draft, problems)
    return { problems, warnings, count: problems.size + warnings.size }
  }, [draft])
}
