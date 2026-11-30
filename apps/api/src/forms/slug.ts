import { randomInt } from 'node:crypto'

// No 0/o, 1/l/i: people sometimes type links by hand.
const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'

/** 8 characters from 31 → about 850 billion combinations: unguessable and short. */
export function newSlug(length = 8) {
  let slug = ''
  for (let i = 0; i < length; i++) slug += alphabet[randomInt(alphabet.length)]
  return slug
}
