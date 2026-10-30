import { useCallback, useEffect, useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'

/**
 * Helpers of the X-ray section (PatientXrayStudies and the study windows next to it): the study fields
 * as the list prints them, the tree the list is drawn with, and the hook that loads the studies.
 */

/** Study date from the DB ('YYYY-MM-DD') → 'ДД.ММ.ГГГГ'; any other format is returned as is. */
const STUDY_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function formatStudyDate(value: string): string {
  const match = STUDY_DATE.exec(value)
  return match === null ? value : `${match[3]}.${match[2]}.${match[1]}`
}

/** A field for display: an empty one becomes a dash, because v1 left some of them unfilled. */
export function fieldValue(value: string): string {
  return value.trim().length === 0 ? '—' : value
}

/**
 * Drafts of the study description for the window of the chosen projection (PatientXrayStudyDetailModal).
 * The keys are the very strings the area modal offers on its buttons, so a renamed button has to be
 * renamed here as well; a missing row is a normal state (see studyDescriptionDraft).
 */
const STUDY_DESCRIPTION_DRAFTS: Record<string, Record<string, string> | undefined> = {
  'Коленных суставов': {
    'В прямой проекции': 'Рентгенография коленных суставов в прямой проекции',
    'В прямой и боковой проекциях': 'Рентгенография коленных суставов в прямой и боковой проекциях',
    'Правый прямая + боковая':
      'Рентгенография правого коленного сустава в прямой и боковой проекциях',
    'Левый прямая + боковая': 'Рентгенография левого коленного сустава в прямой и боковой проекциях'
  }
}

/**
 * The phrase the description field starts with: the choice of the previous step written out. An area
 * without drafts gives an empty string — a blank field is typed over, a half-written one corrected.
 */
export function studyDescriptionDraft(areaLabel: string, subOptionLabel: string): string {
  return STUDY_DESCRIPTION_DRAFTS[areaLabel]?.[subOptionLabel] ?? ''
}

/** The studies of one date — a branch of the list: the date headers it, the rows fill it. */
export interface XrayStudyGroup {
  /** The date exactly as stored ('YYYY-MM-DD'; '' — not filled), which is what the branches split by. */
  studyDate: string
  /** The studies of that date in the order main returned them — fresh on top. */
  studies: XrayStudyDto[]
}

/** Builds the tree by date, keeping the order of the rows and of the dates (a Map remembers insertion). */
export function groupStudiesByDate(studies: XrayStudyDto[]): XrayStudyGroup[] {
  const groups = new Map<string, XrayStudyDto[]>()

  for (const study of studies) {
    const sameDate = groups.get(study.studyDate)
    if (sameDate === undefined) groups.set(study.studyDate, [study])
    else sameDate.push(study)
  }

  return [...groups].map(([studyDate, items]) => ({ studyDate, studies: items }))
}

/**
 * What the section knows about its data: loading, the loaded list or a read error. `total` is the number
 * of studies in the whole table, which tells «no v1 import» (0) from «this patient has none».
 */
export type XrayStudiesState =
  | { status: 'loading' }
  | { status: 'loaded'; items: XrayStudyDto[]; total: number }
  | { status: 'error' }

/** The studies of one patient, fresh on top, plus the row count of the whole table. */
export function useXrayStudies(patientId: number): {
  state: XrayStudiesState
  retry: () => void
  refresh: () => void
} {
  const [state, setState] = useState<XrayStudiesState>({ status: 'loading' })
  /** The attempt number: «Повторить» and refresh start the load over. */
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

  // The reference is stable, so a re-render of the panel does not start the load over.
  const retry = useCallback((): void => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }, [])

  /** Re-read the list and keep what is already on screen: no «Загрузка…» flash and no lost badge. */
  const refresh = useCallback((): void => {
    setAttempt((value) => value + 1)
  }, [])

  return { state, retry, refresh }
}
