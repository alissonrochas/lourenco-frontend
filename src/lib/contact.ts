import { readContactConfig } from './contactConfig'

/** Public contact information supplied by the owner at build time; empty by default. */
export const contact = readContactConfig(import.meta.env)
