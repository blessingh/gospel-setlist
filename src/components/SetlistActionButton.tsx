import { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

export type SetlistActionVariant =
  | 'link'
  | 'copy'
  | 'share'
  | 'edit'
  | 'search'
  | 'library'
  | 'create'
  | 'reference'
  | 'stage'

type SharedProps = {
  variant: SetlistActionVariant
  /** Short label under icon (always visible) */
  caption: string
  /** Longer description in hover/focus tooltip */
  tooltip: string
  active?: boolean
  children: ReactNode
  className?: string
  /** Icon only — no caption or tinted box */
  iconOnly?: boolean
}

type ButtonProps = SharedProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { to?: undefined }

type LinkProps = SharedProps & {
  to: string
  onClick?: never
  type?: never
  disabled?: boolean
}

export const SetlistActionButton = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  ButtonProps | LinkProps
>(function SetlistActionButton(
  {
    variant,
    caption,
    tooltip,
    active,
    children,
    className = '',
    iconOnly = false,
    ...rest
  },
  ref,
) {
  const classes = [
    'setlist-action',
    `setlist-action--${variant}`,
    iconOnly ? 'setlist-action--icon-only' : '',
    active ? 'setlist-action--active' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const inner = (
    <>
      <span className="setlist-action__icon">{children}</span>
      {!iconOnly && (
        <span className="setlist-action__caption">{caption}</span>
      )}
      <span className="setlist-action__tooltip">{tooltip}</span>
    </>
  )

  if ('to' in rest && rest.to) {
    const { to, ...linkRest } = rest as LinkProps
    return (
      <Link
        ref={ref as React.Ref<HTMLAnchorElement>}
        to={to}
        className={classes}
        aria-label={tooltip}
        data-tooltip={tooltip}
        {...linkRest}
      >
        {inner}
      </Link>
    )
  }

  const { ...buttonRest } = rest as ButtonProps
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      className={classes}
      aria-label={tooltip}
      data-tooltip={tooltip}
      {...buttonRest}
    >
      {inner}
    </button>
  )
})