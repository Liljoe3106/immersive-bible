import { useEffect, useId, useRef, useState } from 'react'
import { CHAPTER_NOTE_MAX, useAppStore } from '../lib/store'

export function chapterNoteHash(book: string, chapter: number) {
  return `chapter-note-${book}-${chapter}`
}

export function shouldRevealChapterNote(book: string, chapter: number) {
  if (typeof window === 'undefined') return false
  if (window.location.hash === `#${chapterNoteHash(book, chapter)}`) return true
  const params = new URLSearchParams(window.location.search)
  if (params.get('note') !== '1' && params.get('note') !== 'true') return false
  // Only the chapter we opened, not later ones infinite scroll loads underneath.
  const path = window.location.pathname.replace(/\/+$/, '')
  return path.endsWith(`/read/${book}/${chapter}`)
}

export function ChapterNoteField({
  book,
  chapter,
  compact = false,
  measureOnly = false,
}: {
  book: string
  chapter: number
  compact?: boolean
  measureOnly?: boolean
}) {
  const saved = useAppStore(
    (s) => s.chapterNotes.find((n) => n.book === book && n.chapter === chapter)?.text ?? '',
  )
  const setChapterNote = useAppStore((s) => s.setChapterNote)
  const [draft, setDraft] = useState(saved)
  const draftRef = useRef(draft)
  const reactId = useId()
  const boxRef = useRef<HTMLDivElement>(null)
  const inputId = measureOnly ? undefined : `chapter-note-input-${book}-${chapter}-${reactId}`

  useEffect(() => {
    if (measureOnly) return
    return () => {
      useAppStore.getState().setChapterNote(book, chapter, draftRef.current)
    }
  }, [book, chapter, measureOnly])

  useEffect(() => {
    if (measureOnly) return
    if (!shouldRevealChapterNote(book, chapter)) return
    const el = boxRef.current
    if (!el) return
    const scroll = () => el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const t1 = window.setTimeout(scroll, 50)
    const t2 = window.setTimeout(scroll, 450)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [book, chapter, measureOnly])

  const commit = (value = draft) => {
    if (measureOnly) return
    setChapterNote(book, chapter, value)
  }

  const stop = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
  }

  return (
    <div
      ref={boxRef}
      className={`chapter-note${compact ? ' is-compact' : ''}`}
      data-chapter-note=""
      id={measureOnly ? undefined : chapterNoteHash(book, chapter)}
      onPointerDown={stop}
      onPointerUp={stop}
      onPointerCancel={stop}
      onTouchStart={stop}
      onTouchEnd={stop}
      onClick={stop}
    >
      <label className="chapter-note-label" htmlFor={inputId}>
        What is this saying to me?
      </label>
      {measureOnly ? (
        <div className="chapter-note-input" aria-hidden>
          &nbsp;
        </div>
      ) : (
        <>
          <input
            id={inputId}
            className="chapter-note-input input"
            type="text"
            enterKeyHint="done"
            autoComplete="off"
            maxLength={CHAPTER_NOTE_MAX}
            value={draft}
            placeholder="A short note, kept on this phone"
            aria-label="What is this saying to me?"
            onChange={(e) => {
              const v = e.target.value.slice(0, CHAPTER_NOTE_MAX)
              draftRef.current = v
              setDraft(v)
            }}
            onBlur={() => commit(draftRef.current)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commit(draftRef.current)
                ;(e.target as HTMLInputElement).blur()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                draftRef.current = saved
                setDraft(saved)
                commit(saved)
                ;(e.target as HTMLInputElement).blur()
              }
            }}
          />
          {draft.trim() !== '' && (
            <button
              type="button"
              className="reader-ghost chapter-note-clear"
              onClick={() => {
                draftRef.current = ''
                setDraft('')
                commit('')
              }}
            >
              Clear
            </button>
          )}
        </>
      )}
    </div>
  )
}
