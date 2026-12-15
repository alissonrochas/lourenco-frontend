import { loadEnv } from 'vite'
import {
  readContactConfig,
  contactConfigErrors,
} from '../src/lib/contactConfig.ts'
const errors = contactConfigErrors(
  readContactConfig(loadEnv('production', process.cwd(), 'VITE_')),
)
if (errors.length) {
  for (const error of errors) console.error(error)
  process.exitCode = 1
} else {
  console.log(
    'Contact configuration has valid syntax. Owner must verify account/location and real communication; no delivery is certified by this check.',
  )
}
