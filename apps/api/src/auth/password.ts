import { compare, hash, hashSync } from 'bcryptjs'

// Cost 12 ≈ 250 ms per hash: barely noticeable at login, very slow for someone guessing.
const COST = 12

export const hashPassword = (password: string) => hash(password, COST)
export const checkPassword = (password: string, passwordHash: string) =>
  compare(password, passwordHash)

/**
 * A real hash of a random password. Comparing against it when the email doesn't exist
 * makes "no such user" take as long as "wrong password", so timing can't reveal
 * which emails have accounts.
 */
export const DUMMY_HASH = hashSync(crypto.randomUUID(), COST)
