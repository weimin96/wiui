import { Children, cloneElement, isValidElement, useId, type ComponentPropsWithRef, type MouseEventHandler, type ReactNode, type Ref } from 'react'
import { assignRef, cn } from './cn.js'

export type ListRootProps = ComponentPropsWithRef<'div'> & {
  /** Choose a smaller row inset without hiding content. */
  density?: 'default' | 'compact'
  /** Separate adjacent items with a hairline. */
  dividers?: boolean
  /** Lay items out vertically, or in a horizontally scrollable strip. */
  orientation?: 'vertical' | 'horizontal'
}

function ListRoot({ density = 'default', dividers = false, orientation = 'vertical', role = 'list', className, ...props }: ListRootProps) {
  return <div {...props} role={role} data-wii-list="" data-density={density}
    data-dividers={dividers ? '' : undefined} data-orientation={orientation === 'horizontal' ? 'horizontal' : undefined} className={cn('wii-list', className)} />
}

type ListItemShared = {
  children?: ReactNode
  className?: string
  /** The current item; this is a navigation/selection state, not a toggle. */
  selected?: boolean
  /** Disables the primary action only. Independent actions have their own state. */
  disabled?: boolean
  /** Separate interacting controls outside the primary native button. */
  actions?: ReactNode
  /** Optional ref to the outer list item. */
  itemRef?: Ref<HTMLDivElement>
}

export type ListInteractiveItemProps = ListItemShared &
  Omit<ComponentPropsWithRef<'button'>, 'children' | 'type' | 'className' | 'disabled' | 'onClick' | 'itemRef'> & {
    onClick: MouseEventHandler<HTMLButtonElement>
  }

export type ListStaticItemProps = ListItemShared &
  Omit<ComponentPropsWithRef<'div'>, 'children' | 'className' | 'onClick' | 'itemRef'> & {
    onClick?: undefined
  }

export type ListItemProps = ListInteractiveItemProps | ListStaticItemProps

/** Assign distinct IDs to the actual supplied title/meta/trailing slots.
 * A custom child component can still provide explicit aria-label/description. */
function labelChildren(children: ReactNode, baseId: string) {
  const labels: string[] = []
  const descriptions: string[] = []
  let sequence = 0
  const visit = (nodes: ReactNode): ReactNode => Children.map(nodes, child => {
    if (!isValidElement<{ id?: string; children?: ReactNode }>(child)) return child
    const title = child.type === ListTitle
    if (title || child.type === ListMeta || child.type === ListTrailing) {
      const id = child.props.id ?? `${baseId}-slot-${sequence++}`
      ;(title ? labels : descriptions).push(id)
      return cloneElement(child, { id })
    }
    return child.props.children != null ? cloneElement(child, {}, visit(child.props.children)) : child
  })
  return { body: visit(children), labels, descriptions }
}

function ListItem(props: ListItemProps) {
  const generatedId = useId()
  const { children, className, selected = false, disabled = false, actions, itemRef, ...rest } = props
  const itemClass = cn('wii-list-item', className)
  // Independent actions are always siblings, never descendants of the primary
  // button. A disabled primary does not silently disable unrelated actions.
  const extra = actions != null ? <div className="wii-list-independent">{actions}</div> : null

  if (props.onClick) {
    const { body, labels, descriptions } = labelChildren(children, generatedId)
    const primary = rest as Omit<ListInteractiveItemProps, keyof ListItemShared>
    return (
      <div role="listitem" ref={itemRef} className={itemClass} data-wii-list-item="" data-selected={selected ? '' : undefined}>
        <button {...primary} type="button" disabled={disabled} data-wii-list-action=""
          aria-labelledby={primary['aria-labelledby'] ?? (!primary['aria-label'] ? labels.join(' ') || undefined : undefined)}
          aria-describedby={[...(primary['aria-describedby']?.split(/\s+/) ?? []), ...descriptions]
            .filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).join(' ') || undefined}
          aria-pressed={primary['aria-pressed'] ?? (primary['aria-current'] == null && props.selected !== undefined ? selected : undefined)}
          className="wii-list-primary">
          {body}
        </button>
        {extra}
      </div>
    )
  }

  const { ref, role = 'listitem', ...staticProps } = rest as Omit<ListStaticItemProps, keyof ListItemShared>
  return (
    <div {...staticProps} role={role} ref={itemRef ? el => { assignRef(ref, el); assignRef(itemRef, el) } : ref}
      className={itemClass} data-wii-list-item="" data-selected={selected ? '' : undefined}
      aria-current={staticProps['aria-current'] ?? (selected ? 'true' : undefined)}>
      <div className="wii-list-primary" data-static="" aria-disabled={disabled || undefined}>{children}</div>
      {extra}
    </div>
  )
}

function ListLeading({ className, ...props }: ComponentPropsWithRef<'span'>) {
  return <span {...props} className={cn('wii-list-leading', className)} />
}

function ListContent({ className, ...props }: ComponentPropsWithRef<'span'>) {
  return <span {...props} className={cn('wii-list-content', className)} />
}

export type ListTextProps = ComponentPropsWithRef<'span'> & {
  /** Allow wrapping instead of a single ellipsized line. */
  wrap?: boolean
}

function ListTitle({ wrap = false, className, id, ...props }: ListTextProps) {
  return <span {...props} id={id} data-wrap={wrap ? '' : undefined} className={cn('wii-list-title', className)} />
}

function ListMeta({ wrap = false, className, id, ...props }: ListTextProps) {
  return <span {...props} id={id} data-wrap={wrap ? '' : undefined} className={cn('wii-list-meta', className)} />
}

function ListTrailing({ className, id, ...props }: ComponentPropsWithRef<'span'>) {
  return <span {...props} id={id} className={cn('wii-list-trailing', className)} />
}

function ListActions({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} className={cn('wii-list-actions', className)} />
}

export const List = {
  Root: ListRoot,
  Item: ListItem,
  Leading: ListLeading,
  Content: ListContent,
  Title: ListTitle,
  Meta: ListMeta,
  Trailing: ListTrailing,
  Actions: ListActions,
}
