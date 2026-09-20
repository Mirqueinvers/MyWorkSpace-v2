import { useState } from 'react'
import type { PatientDto } from '@shared/ipc'
import PatientEditModal from './PatientEditModal'

interface PatientCardProps {
  patient: PatientDto
  onBack: () => void
  /** Правки сохранены: карточка и выдача поиска обновляются на месте. */
  onUpdated: (patient: PatientDto) => void
}

/** Дата рождения из main приходит в формате ДД.ММ.ГГГГ (см. formatBirthDate в main/patients.ts). */
const BIRTH_DATE = /^(\d{2})\.(\d{2})\.(\d{4})$/

function BackIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  )
}

function EditIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

/**
 * Кнопка «РМИС» под адресом: открывает карту пациента в РМИС системным браузером.
 * Клик по ссылке перехватывает setWindowOpenHandler в main (shell.openExternal).
 * Если ссылки нет, кнопка серая и не кликается — состояние видно сразу.
 */
function RmisButton({ url }: { url: string | null }): React.JSX.Element {
  const baseClassName =
    'mt-3 inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium text-white'

  if (url === null) {
    return (
      <span
        aria-disabled="true"
        title="Ссылка на карту в РМИС не заполнена — добавьте её в правке карточки"
        className={`${baseClassName} bg-neutral-300`}
      >
        РМИС
      </span>
    )
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title="Открыть карту в РМИС"
      className={
        `${baseClassName} bg-sky-700 outline-none transition-colors duration-100 ` +
        'hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'
      }
    >
      РМИС
    </a>
  )
}

/** Полных лет на сегодня; null — если формат даты незнакомый. */
function getAge(birthDate: string, today: Date = new Date()): number | null {
  const match = BIRTH_DATE.exec(birthDate)
  if (match === null) return null

  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])

  let age = today.getFullYear() - year
  // День рождения в этом году ещё не наступил — год не засчитываем.
  const monthDiff = today.getMonth() + 1 - month
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) age -= 1

  return age >= 0 ? age : null
}

export default function PatientCard({
  patient,
  onBack,
  onUpdated
}: PatientCardProps): React.JSX.Element {
  const [isEditing, setIsEditing] = useState(false)

  const name = [patient.lastName, patient.firstName, patient.patronymic].filter(Boolean).join(' ')
  const age = getAge(patient.birthDate)
  const birthDateLabel =
    age === null ? patient.birthDate || '—' : `${patient.birthDate} (${age} лет)`

  return (
    // Карта открывается вместо поиска и занимает всю ширину рабочей области,
    // поднимаясь выше его — без рамки, чтобы читалась как страница, а не как блок.
    // Текст отступает от края: pt-10 сверху, px-20 по бокам.
    <div className="flex h-full w-full flex-col px-20 pt-10">
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className={
            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ' +
            'font-medium text-neutral-600 outline-none transition-colors duration-100 ' +
            'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'
          }
        >
          <BackIcon />
          Назад к поиску
        </button>
      </div>

      <section className="mt-3 min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-xl font-semibold tracking-tight">{name}</h2>
          <p className="inline-flex items-center gap-1.5 text-sm tabular-nums text-neutral-500">
            <span>{birthDateLabel}</span>
            {/* Правка данных пациента открывается модальным окном поверх карточки. */}
            <button
              type="button"
              aria-label="Редактировать данные пациента"
              title="Редактировать"
              onClick={() => setIsEditing(true)}
              className={
                'inline-flex shrink-0 items-center justify-center rounded-full p-1 ' +
                'text-neutral-500 outline-none transition-colors duration-100 hover:bg-neutral-100 ' +
                'hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'
              }
            >
              <EditIcon />
            </button>
          </p>
        </div>

        <p className="mt-1.5 text-sm text-neutral-600">{patient.address || '—'}</p>

        <RmisButton url={patient.rmisUrl} />
      </section>

      {isEditing && (
        <PatientEditModal
          patient={patient}
          onClose={() => setIsEditing(false)}
          onSaved={(updated) => {
            onUpdated(updated)
            setIsEditing(false)
          }}
        />
      )}
    </div>
  )
}
