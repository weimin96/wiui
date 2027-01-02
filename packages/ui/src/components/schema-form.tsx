import { useState, type ComponentPropsWithRef, type FormEvent } from 'react'
import { Button } from './button.js'
import { Checkbox } from './checkbox.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { Select } from './select.js'

export type SchemaFormFieldType = 'text' | 'number' | 'boolean' | 'select' | 'date'

export type SchemaFormValues = Record<string, string | number | boolean>

export type SchemaFormField = {
  name: string
  label: string
  type: SchemaFormFieldType
  required?: boolean
  placeholder?: string
  description?: string
  defaultValue?: string | number | boolean
  options?: Array<{ value: string; label: string }>
  visibleWhen?: (values: SchemaFormValues) => boolean
  validate?: (value: string | number | boolean | undefined, values: SchemaFormValues) => string | undefined
}

export type SchemaFormProps = Omit<ComponentPropsWithRef<'form'>, 'onSubmit'> & {
  fields: SchemaFormField[]
  defaultValues?: SchemaFormValues
  onSubmit?: (values: SchemaFormValues) => void
  submitLabel?: string
}

export function SchemaForm({
  fields,
  defaultValues,
  onSubmit,
  submitLabel = 'Submit',
  className,
  ...props
}: SchemaFormProps) {
  const [values, setValues] = useState<SchemaFormValues>(() => {
    const initial: SchemaFormValues = {}
    for (const f of fields) {
      if (defaultValues && f.name in defaultValues) initial[f.name] = defaultValues[f.name]!
      else if (f.defaultValue !== undefined) initial[f.name] = f.defaultValue
      else initial[f.name] = f.type === 'boolean' ? false : ''
    }
    return initial
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const visibleFields = fields.filter(f => (f.visibleWhen ? f.visibleWhen(values) : true))

  const setField = (name: string, nextVal: string | number | boolean) => {
    setValues(prev => ({ ...prev, [name]: nextVal }))
    setErrors(prev => {
      if (!(name in prev)) return prev
      const copy = { ...prev }
      delete copy[name]
      return copy
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    for (const f of visibleFields) {
      const val = values[f.name]
      if (f.required && (val === '' || val === undefined)) {
        nextErrors[f.name] = `${f.label} is required`
        continue
      }
      const custom = f.validate?.(val, values)
      if (custom) nextErrors[f.name] = custom
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload: SchemaFormValues = {}
    for (const f of visibleFields) payload[f.name] = values[f.name] ?? ''
    onSubmit?.(payload)
  }

  return (
    <form
      {...props}
      noValidate
      data-wii-schema-form=""
      className={cn('wii-schema-form', className)}
      onSubmit={handleSubmit}
    >
      {visibleFields.map(field => {
        const val = values[field.name]
        const err = errors[field.name]
        const fieldId = `wii-sf-${field.name}`

        return (
          <div key={field.name} className="wii-schema-form-field" data-invalid={err ? '' : undefined}>
            <label htmlFor={fieldId} className="wii-schema-form-label">
              <span>{field.label}</span>
              {field.required && <span className="wii-schema-form-req">*</span>}
            </label>

            {field.type === 'select' ? (
              <Select
                aria-label={field.label}
                value={String(val ?? '')}
                onValueChange={v => setField(field.name, v)}
                options={field.options ?? []}
              />
            ) : field.type === 'boolean' ? (
              <Checkbox
                id={fieldId}
                size="sm"
                checked={Boolean(val)}
                className="wii-schema-form-check"
                onCheckedChange={checked => setField(field.name, checked)}
              />
            ) : (
              <Input
                id={fieldId}
                type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                placeholder={field.placeholder}
                aria-invalid={err ? true : undefined}
                value={String(val ?? '')}
                onChange={e =>
                  setField(
                    field.name,
                    field.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value,
                  )
                }
              />
            )}

            {field.description && <span className="wii-schema-form-desc">{field.description}</span>}
            {err && (
              <span role="alert" className="wii-schema-form-error">
                {err}
              </span>
            )}
          </div>
        )
      })}

      <div className="wii-schema-form-actions">
        <Button type="submit" variant="primary" size="sm">
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
