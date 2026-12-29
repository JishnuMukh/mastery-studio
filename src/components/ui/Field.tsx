import { forwardRef, useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Shared look for text inputs, text areas and selects. */
export const controlClass = cn(
  'block w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint',
  'transition-colors hover:border-line-strong focus-visible:border-focus focus-visible:outline-none',
  'aria-[invalid=true]:border-danger-line',
)

interface FieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: string | null
  className?: string
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
}

/** Label, control, hint and error wired together for screen readers. */
export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-[0.8125rem] font-medium text-ink">
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export const TextInput = forwardRef<HTMLInputElement, ComponentProps<'input'>>(function TextInput({ className, ...props }, ref) {
  return <input ref={ref} autoComplete="off" {...props} className={cn(controlClass, 'h-9 py-0', className)} />
})

export const TextArea = forwardRef<HTMLTextAreaElement, ComponentProps<'textarea'>>(function TextArea({ className, ...props }, ref) {
  return <textarea ref={ref} {...props} className={cn(controlClass, 'resize-y leading-relaxed', className)} />
})

export const Select = forwardRef<HTMLSelectElement, ComponentProps<'select'>>(function Select({ className, ...props }, ref) {
  return <select ref={ref} {...props} className={cn(controlClass, 'h-9 py-0 pr-8', className)} />
})
