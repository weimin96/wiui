import {
  useId,
  type ComponentPropsWithRef,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'

export type FormRootProps = Omit<ComponentPropsWithRef<'form'>, 'onSubmit'> & {
  submitting?: boolean
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
}

function FormRoot({ submitting = false, onSubmit, className, ...props }: FormRootProps) {
  return (
    <form
      {...props}
      noValidate
      aria-busy={submitting || undefined}
      data-wii-form=""
      className={cn('wii-form', className)}
      onSubmit={event => {
        event.preventDefault()
        if (submitting) return
        onSubmit?.(event)
      }}
    />
  )
}

export type FormFieldProps = {
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: (controlProps: {
    id: string
    'aria-describedby'?: string
    invalid: boolean
  }) => ReactNode
}

function FormField({ label, hint, error, required = false, children }: FormFieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="wii-form-field" data-wii-form-field="" data-invalid={error ? '' : undefined}>
      <label className="wii-form-label" htmlFor={id}>
        {label}
        {required && <span className="wii-form-required" aria-hidden="true"> *</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <p id={hintId} className="wii-form-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="wii-form-error">
          {error}
        </p>
      )}
    </div>
  )
}

function FormSubmit({ loading, variant = 'primary', ...props }: ButtonProps) {
  return <Button {...props} type="submit" variant={variant} loading={loading} />
}

export const Form = {
  Root: FormRoot,
  Field: FormField,
  Submit: FormSubmit,
}
