import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import { buttonClass, type StyleProps } from './buttonClass'
import { cn } from '../../lib/cn'

type ButtonProps = StyleProps & ButtonHTMLAttributes<HTMLButtonElement>

export function Button({ variant, size, block, icon, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonClass({ variant, size, block }), className)} {...rest}>
      {icon}
      {children}
    </button>
  )
}

type ButtonLinkProps = StyleProps & LinkProps

/** A link that looks like a button (for moving to another screen). */
export function ButtonLink({ variant, size, block, icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClass({ variant, size, block }), className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}
