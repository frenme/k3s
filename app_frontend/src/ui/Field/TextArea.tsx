import clsx from 'clsx'
import { useId, type TextareaHTMLAttributes } from 'react'
import styles from './Field.module.css'

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  /** Help under the field; an error replaces it. */
  hint?: string
  error?: string
}

/** A labelled input for several lines, such as a wiki entry; it grows with its text. */
export function TextArea({ label, hint, error, id, rows = 3, className, ...rest }: TextAreaProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const noteId = `${inputId}-note`
  const note = error || hint

  return (
    <div className={clsx(styles.field, className)}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>
      <textarea
        id={inputId}
        rows={rows}
        className={clsx(styles.control, styles.textarea, error && styles.invalid)}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        {...rest}
      />
      {note && (
        <span id={noteId} className={clsx(styles.note, error && styles.error)}>
          {note}
        </span>
      )}
    </div>
  )
}
