import { useState } from 'react'
import type { PatientDto } from '@shared/ipc'
import { buildRmisLinks, type RmisLinkKind } from '@shared/rmis'
import { useToast } from '../../lib/toast'
import PatientFormModal from './PatientFormModal'
import PatientTabs from './PatientTabs'
import Toast from '../ui/Toast'

interface PatientCardProps {
  patient: PatientDto
  onBack: () => void
  /** Правки сохранены: карточка и выдача поиска обновляются на месте. */
  onUpdated: (patient: PatientDto) => void
  /** Пациент удалён: карточка закрывается, поиск убирает строку и показывает плашку. */
  onDeleted: (id: number) => void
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
 * Кнопки РМИС и подписи к ним — в порядке показа в карточке.
 *
 * «Услуга» открывает создание услуги из общего реестра, «Карта пациента» — дерево
 * случаев пациента, «БЦА» — создание услуги внутри карты пациента. Адреса собираются
 * из id пациента (src/shared/rmis.ts): в базе лежит только id, шаблоны ссылок — код.
 */
const RMIS_BUTTONS: ReadonlyArray<readonly [RmisLinkKind, string]> = [
  ['service', 'Услуга'],
  ['card', 'Карта пациента'],
  ['bca', 'БЦА']
]

const RMIS_DISABLED_TITLE = 'ID пациента в РМИС не заполнен — добавьте его в правке карточки'

/**
 * Открывает ссылку РМИС в системном браузере: клик перехватывает setWindowOpenHandler
 * в main (shell.openExternal). Если id не заполнен, кнопки серые и не кликаются —
 * состояние видно сразу.
 */
function RmisButtons({ patientId }: { patientId: number | null }): React.JSX.Element {
  const links = patientId === null ? null : buildRmisLinks(patientId)
  const baseClassName =
    'inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium text-white outline-none ' +
    'transition-colors duration-100'

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {RMIS_BUTTONS.map(([kind, label]) => {
        if (links === null) {
          return (
            <span
              key={kind}
              aria-disabled="true"
              title={RMIS_DISABLED_TITLE}
              className={`${baseClassName} bg-neutral-300`}
            >
              {label}
            </span>
          )
        }

        return (
          <a
            key={kind}
            href={links[kind]}
            target="_blank"
            rel="noreferrer"
            title={`Открыть в РМИС: ${label}`}
            className={
              `${baseClassName} bg-sky-700 ` +
              'hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'
            }
          >
            {label}
          </a>
        )
      })}
    </div>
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
  onUpdated,
  onDeleted
}: PatientCardProps): React.JSX.Element {
  const [isEditing, setIsEditing] = useState(false)
  // Плашка подтверждения копирования: текст показываем и гасим её через useToast.
  const { toast, showToast } = useToast()

  const name = [patient.lastName, patient.firstName, patient.patronymic].filter(Boolean).join(' ')
  const age = getAge(patient.birthDate)
  const birthDateLabel =
    age === null ? patient.birthDate || '—' : `${patient.birthDate} (${age} лет)`

  // Ключ для копирования: инициалы в нижнем регистре + дата рождения без точек
  // (Кузнецов Дмитрий Юрьевич 12.10.1990 → кдю12101990).
  const copyKey =
    [patient.lastName, patient.firstName, patient.patronymic]
      .filter(Boolean)
      .map((part) => part.charAt(0).toLowerCase())
      .join('') + patient.birthDate.replace(/\D/g, '')

  const handleCopy = (): void => {
    // Плашка появляется только по факту успеха: буфер обмена может быть недоступен,
    // и тогда пользователь получает не «копирование», а честное сообщение об ошибке.
    navigator.clipboard.writeText(copyKey).then(
      () => showToast({ tone: 'success', text: 'Ключ скопирован' }),
      (cause) => {
        console.error('[patients] не удалось скопировать ключ:', cause)
        showToast({ tone: 'error', text: 'Не удалось скопировать ключ' })
      }
    )
  }

  return (
    // Карта открывается вместо поиска и занимает всю ширину рабочей области,
    // поднимаясь выше его — без рамки, чтобы читалась как страница, а не как блок.
    // Текст отступает от края: pt-10 сверху, px-20 по бокам, pb-6 снизу — под окном разделов.
    <div className="flex h-full w-full flex-col px-20 pt-10 pb-6">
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

      {/* Шапка карточки не прокручивается: высоту делят она и окно разделов ниже,
          которое растягивается на остаток (PatientTabs). */}
      <section className="mt-3 shrink-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2
            onClick={handleCopy}
            title={`Скопировать ключ: ${copyKey}`}
            className="cursor-pointer text-xl font-semibold tracking-tight"
          >
            {name}
          </h2>
          <p className="inline-flex items-center gap-1.5 text-sm tabular-nums text-neutral-500">
            <span
              onClick={handleCopy}
              title={`Скопировать ключ: ${copyKey}`}
              className="cursor-pointer"
            >
              {birthDateLabel}
            </span>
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

        <RmisButtons patientId={patient.rmisPatientId} />
      </section>

      {/* Окно разделов пациента: вкладки по верхнему краю переключают содержимое
          внутри окна, высота ограничена остатком карточки. «Рентген» читает
          исследования пациента по его id (PatientXrayStudies). */}
      <PatientTabs patientId={patient.id} />

      {isEditing && (
        <PatientFormModal
          mode="edit"
          patient={patient}
          onClose={() => setIsEditing(false)}
          onSaved={(updated) => {
            onUpdated(updated)
            setIsEditing(false)
          }}
          // Пациента удалили: карточку снимает экран поиска (onDeleted), он же показывает
          // плашку — самой карточки к этому моменту на экране уже нет.
          onDeleted={() => onDeleted(patient.id)}
        />
      )}

      {/* Плашка рендерится порталом в body — здесь только точка её монтирования:
          уход с карточки снимает и плашку, и её таймер. */}
      <Toast toast={toast} />
    </div>
  )
}
