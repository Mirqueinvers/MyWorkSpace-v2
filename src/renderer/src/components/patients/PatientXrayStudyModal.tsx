import { Fragment, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { XrayStudyDto } from '@shared/ipc'
import { fieldValue, formatStudyDate } from '../../lib/xray'

interface PatientXrayStudyModalProps {
  /** Исследование, открытое кликом в списке. */
  study: XrayStudyDto
  onClose: () => void
}

/** Поля карточки: подпись → значение; описание показывается отдельным блоком ниже. */
function studyFields(study: XrayStudyDto): Array<[string, string]> {
  return [
    ['Дата исследования', formatStudyDate(study.studyDate)],
    ['Вид', fieldValue(study.studyType)],
    ['Область', fieldValue(study.studyArea)],
    ['Кассета', fieldValue(study.cassette)],
    ['Снимков', String(study.studyCount)],
    ['Доза', fieldValue(study.radiationDose)],
    ['Направил', fieldValue(study.referredBy)],
    ['Направительный диагноз', fieldValue(study.referralDiagnosis)]
  ]
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/**
 * Карточка рентген-исследования: те же поля, что и столбцы строки в списке, плюс описание
 * целиком.
 *
 * В строке таблицы описания нет: в строку оно не помещается, и сам текст (в v1 он доходит
 * до ~1300 знаков и содержит заключение) открывается этим окном. Правок исследования в v2
 * нет: строка — запись о выполненном снимке. Заводится она формой «Новое исследование»
 * (PatientXrayStudyFormModal) в навигаторе разделов карты, и поле «Описание» в неё не входит:
 * у заведённых так исследований текст пустой и здесь читается как «Описание не заполнено».
 */
export default function PatientXrayStudyModal({
  study,
  onClose
}: PatientXrayStudyModalProps): React.JSX.Element {
  // Escape закрывает окно — как в остальных модальных окнах приложения.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const title = `Исследование от ${formatStudyDate(study.studyDate)}`
  const description = study.description.trim()

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-100 px-4 py-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-neutral-800">{title}</h3>
          {/* Фокус достаётся «Закрыть»: других действий в окне нет, поэтому содержимое
              обходить с клавиатуры не нужно. */}
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            autoFocus
            onClick={onClose}
            className={closeButtonClassName}
          >
            ✕
          </button>
        </header>

        <dl className="grid shrink-0 grid-cols-[max-content_1fr] gap-x-4 gap-y-1 border-b border-neutral-100 px-4 py-3 text-sm">
          {studyFields(study).map(([label, value]) => (
            <Fragment key={label}>
              <dt className="text-neutral-500">{label}</dt>
              {/* min-w-0: направительный диагноз бывает длинной строкой и должен
                  переноситься, а не растягивать окно. */}
              <dd className="min-w-0 text-neutral-900">{value}</dd>
            </Fragment>
          ))}
        </dl>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {description.length === 0 ? (
            <p className="text-sm italic text-neutral-400">Описание не заполнено.</p>
          ) : (
            // whitespace-pre-line: описание приходит с переносами строк и абзацами.
            <p className="text-sm leading-relaxed whitespace-pre-line text-neutral-800">
              {description}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
