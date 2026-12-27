import { useCallback, useEffect, useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'

const STUDY_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function formatStudyDate(value: string): string {
  const match = STUDY_DATE.exec(value)
  return match === null ? value : `${match[3]}.${match[2]}.${match[1]}`
}

export function fieldValue(value: string): string {
  return value.trim().length === 0 ? '—' : value
}

export interface XrayStudyGroup {
  studyDate: string
  studies: XrayStudyDto[]
}

/** The word v1 puts in front of the conclusion inside the description column. */
const CONCLUSION_MARKER = 'Заключение:'

/** The two fields of the study window; both live in the single description column. */
export interface StudyDescriptionParts {
  description: string
  conclusion: string
}

/**
 * Splits the stored description column into the description and the conclusion: v1 wrote the
 * conclusion as the last «Заключение: …» line, and that is the shape the study window saves.
 */
export function splitStudyDescription(value: string): StudyDescriptionParts {
  const lines = value.split('\n')
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index]
    if (line.startsWith(CONCLUSION_MARKER)) {
      return {
        description: lines.slice(0, index).join('\n').trimEnd(),
        conclusion: line.slice(CONCLUSION_MARKER.length).trim()
      }
    }
  }
  return { description: value.trimEnd(), conclusion: '' }
}

/** Joins the two fields back into the stored shape; an empty conclusion is not written at all. */
export function joinStudyDescription({ description, conclusion }: StudyDescriptionParts): string {
  const body = description.trim()
  const tail = conclusion.trim()
  if (tail.length === 0) return body
  if (body.length === 0) return `${CONCLUSION_MARKER} ${tail}`
  return `${body}\n\n${CONCLUSION_MARKER} ${tail}`
}

/**
 * The clipboard text: description and conclusion separated by a blank line, with a newline above
 * and below so the pasted text never sticks to the neighbouring lines.
 */
export function clipboardStudyDescription({
  description,
  conclusion
}: StudyDescriptionParts): string {
  const segments = [description.trim(), conclusion.trim()].filter((part) => part.length > 0)
  return segments.length === 0 ? '' : `\n${segments.join('\n\n')}\n`
}

export function groupStudiesByDate(studies: XrayStudyDto[]): XrayStudyGroup[] {
  const groups = new Map<string, XrayStudyDto[]>()

  for (const study of studies) {
    const sameDate = groups.get(study.studyDate)
    if (sameDate === undefined) groups.set(study.studyDate, [study])
    else sameDate.push(study)
  }

  return [...groups].map(([studyDate, items]) => ({ studyDate, studies: items }))
}

export type XrayStudiesState =
  | { status: 'loading' }
  | { status: 'loaded'; items: XrayStudyDto[]; total: number }
  | { status: 'error' }

export function useXrayStudies(patientId: number): {
  state: XrayStudiesState
  retry: () => void
  refresh: () => void
} {
  const [state, setState] = useState<XrayStudiesState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    void Promise.all([window.api.xray.studies(patientId), window.api.xray.count()])
      .then(([items, total]) => {
        if (cancelled) return
        setState({ status: 'loaded', items, total })
      })
      .catch((cause) => {
        if (cancelled) return
        console.error('[xray] failed to read the studies:', cause)
        setState({ status: 'error' })
      })

    return () => {
      cancelled = true
    }
  }, [patientId, attempt])

  const retry = useCallback((): void => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }, [])

  const refresh = useCallback((): void => {
    setAttempt((value) => value + 1)
  }, [])

  return { state, retry, refresh }
}
