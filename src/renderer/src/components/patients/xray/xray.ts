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

const STUDY_DESCRIPTION_DRAFTS: Record<string, Record<string, string> | undefined> = {
  'Коленных суставов': {
    'В прямой проекции': 'Рентгенография коленных суставов в прямой проекции',
    'В прямой и боковой проекциях': 'Рентгенография коленных суставов в прямой и боковой проекциях',
    'Правый прямая + боковая':
      'Рентгенография правого коленного сустава в прямой и боковой проекциях',
    'Левый прямая + боковая': 'Рентгенография левого коленного сустава в прямой и боковой проекциях'
  },
  'Тазобедренных суставов': {
    'В прямой проекции': 'Рентгенография тазобедренных суставов в прямой проекции',
    'Правый прямая': 'Рентгенография правого тазобедренного сустава в прямой проекции',
    'Левый прямая': 'Рентгенография левого тазобедренного сустава в прямой проекции'
  },
  Кистей: {
    'В прямой проекции': 'Рентгенография кистей в прямой проекции',
    'В прямой и боковой проекциях': 'Рентгенография кистей в прямой и боковой проекциях',
    'Правая прямая + боковая': 'Рентгенография правой кисти в прямой и боковой проекциях',
    'Левая прямая + боковая': 'Рентгенография левой кисти в прямой и боковой проекциях'
  },
  Стоп: {
    'В прямой проекции': 'Рентгенография стоп в прямой проекции',
    'В боковой проекции': 'Рентгенография стоп в боковой проекции',
    'В прямой и боковой проекциях': 'Рентгенография стоп в прямой и боковой проекциях',
    'Правая прямая + боковая': 'Рентгенография правой стопы в прямой и боковой проекциях',
    'Левая прямая + боковая': 'Рентгенография левой стопы в прямой и боковой проекциях',
    'Продольное плоскостопие':
      'Рентгенография стоп в боковой проекции с физиологической статической нагрузкой'
  },
  'Поясничный отдел позвоночника': {
    'В прямой проекции': 'Рентгенография поясничного отдела позвоночника в прямой проекции',
    'В прямой и боковой проекциях':
      'Рентгенография поясничного отдела позвоночника в прямой и боковой проекциях'
  },
  'Грудной отдел позвоночника': {
    'В прямой проекции': 'Рентгенография грудного отдела позвоночника в прямой проекции',
    'В прямой и боковой проекциях':
      'Рентгенография грудного отдела позвоночника в прямой и боковой проекциях'
  },
  'Грудопоясничный отдел позвоночника': {
    'В прямой проекции':
      'Рентгенография грудного и поясничного отделов позвоночника в прямой проекции',
    'В прямой и боковой проекциях':
      'Рентгенография грудного и поясничного отделов позвоночника в прямой и боковой проекциях'
  },
  'Шейный отдел позвоночника': {
    'В прямой проекции': 'Рентгенография шейного отдела позвоночника в прямой проекции',
    'В прямой и боковой проекциях':
      'Рентгенография шейного отдела позвоночника в прямой и боковой проекциях'
  },
  'Голеностопных суставов': {
    'В прямой проекции': 'Рентгенография голеностопных суставов в прямой проекции',
    'В прямой и боковой проекциях':
      'Рентгенография голеностопных суставов в прямой и боковой проекциях',
    'Правый прямая + боковая':
      'Рентгенография правого голеностопного сустава в прямой и боковой проекциях',
    'Левый прямая + боковая':
      'Рентгенография левого голеностопного сустава в прямой и боковой проекциях'
  },
  'Луче-запястных суставов': {
    'В прямой проекции': 'Рентгенография лучезапястных суставов в прямой проекции',
    'В прямой и боковой проекциях':
      'Рентгенография лучезапястных суставов в прямой и боковой проекциях',
    'Правая прямая + боковая':
      'Рентгенография правого лучезапястного сустава в прямой и боковой проекциях',
    'Левая прямая + боковая':
      'Рентгенография левого лучезапястного сустава в прямой и боковой проекциях'
  }
}

export function studyDescriptionDraft(areaLabel: string, subOptionLabel: string): string {
  return STUDY_DESCRIPTION_DRAFTS[areaLabel]?.[subOptionLabel] ?? ''
}

export interface XrayStudyGroup {
  studyDate: string
  studies: XrayStudyDto[]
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
