import { clsx, type ClassValue } from 'clsx'

/** Joins class names, skipping empty values. */
export const cn = (...values: ClassValue[]) => clsx(values)
