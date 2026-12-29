import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Dialog from '../components/Dialog'
import Icon from '../components/Icon'
import { pickFile, readBackup } from '../lib/backup'
import DayScreen from '../program/DayScreen'
import ProgramCard from '../program/ProgramCard'
import TemplateList from '../program/TemplateList'
import WeekVolume from '../program/WeekVolume'
import { usePrograms } from '../store/programs'
import { useUi } from '../store/ui'
import StartRow from '../workout/StartRow'

/** The table of programs. A row opens to its days, and a day opens to its own page. */
export default function ProgramScreen() {
  const { t } = useTranslation()
  const { programs, activeId, setActive, create, addAll } = usePrograms()
  const view = useUi((s) => s.programView)
  const [closed, setClosed] = useState(false)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')
  const program = programs.find((p) => p.id === activeId) ?? programs[0]

  if (view === 'day' && program) return <DayScreen program={program} />

  const importFile = async () => {
    const file = await pickFile()
    if (!file) return
    try {
      const { programs: list } = await readBackup(file)
      addAll(list)
      setClosed(false)
      setAdding(false)
      setMessage(t('prog.imported', { count: list.length }))
    } catch {
      setAdding(false)
      setMessage(t('prog.importFailed'))
    }
  }
  const blank = () => {
    create(t('prog.defaultName'))
    setClosed(false)
    setAdding(false)
  }
  const status = (
    <p role="status" className={message ? 'my-3 text-muted' : 'sr-only'}>
      {message}
    </p>
  )

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl px-4 pt-6 pb-12 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <h1 className="display text-[2.4rem]">{t('prog.backToList')}</h1>
          {program && (
            <button className="tap flex items-center gap-2 rounded-full bg-accent px-5 font-medium text-accent-ink" onClick={() => setAdding(true)}>
              <Icon name="plus" className="size-5" />
              {t('prog.new')}
            </button>
          )}
        </header>

        {!program ? (
          <>
            <p className="mt-4 text-muted">{t('prog.empty')}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <button className="tap rounded-full bg-accent px-6 font-medium text-accent-ink" onClick={blank}>
                {t('prog.create')}
              </button>
              <button className="tap rounded-full border border-line px-6" onClick={importFile}>
                {t('prog.import')}
              </button>
            </div>
            {status}
            <h2 className="mt-10 text-lg font-semibold">{t('tpl.title')}</h2>
            <p className="mt-1 mb-4 text-muted">{t('tpl.note')}</p>
            <TemplateList />
            <StartRow />
          </>
        ) : (
          <>
            {status}
            <ul className="mt-4 space-y-3">
              {programs.map((p) => {
                const open = p.id === program.id && !closed
                return (
                  <ProgramCard
                    key={p.id}
                    program={p}
                    open={open}
                    onMessage={setMessage}
                    onToggle={() => {
                      setClosed(open)
                      setActive(p.id)
                    }}
                  />
                )
              })}
            </ul>
            <StartRow />
            <div className="mt-8">
              <WeekVolume program={program} named={programs.length > 1} />
            </div>
          </>
        )}
      </div>

      {adding && (
        <Dialog title={t('prog.newTitle')} onClose={() => setAdding(false)}>
          <div className="overflow-y-auto px-5 pb-5">
            <div className="mb-5 flex flex-wrap gap-2">
              <button className="tap grow rounded-full bg-accent px-6 font-medium text-accent-ink" onClick={blank}>
                {t('prog.blank')}
              </button>
              <button className="tap grow rounded-full border border-line px-6" onClick={importFile}>
                {t('prog.import')}
              </button>
            </div>
            <h3 className="mb-3 font-semibold">{t('tpl.title')}</h3>
            <TemplateList
              onPicked={() => {
                setClosed(false)
                setAdding(false)
              }}
            />
          </div>
        </Dialog>
      )}
    </div>
  )
}
