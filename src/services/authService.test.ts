import { describe, it, expect } from 'vitest'
import { signupBodySchema, normalizeEmail } from './authService.js'

// ─────────────────────────────────────────────────────
// 2. Valeurs refusées — Validation Zod du prénom
// ─────────────────────────────────────────────────────

describe('signupBodySchema — validation du prénom', () => {
  const validBase = { email: 'test@example.com', password: 'motdepasse8' }

  // CA11 — signup sans prénom → refus
  it('refuse un body sans champ name', () => {
    const result = signupBodySchema.safeParse(validBase)

    expect(result.success).toBe(false)
  })

  it('refuse un body avec name vide (chaîne vide)', () => {
    const result = signupBodySchema.safeParse({ ...validBase, name: '' })

    expect(result.success).toBe(false)
  })

  // CA20 — prénom d'espaces seulement → refus après trim
  it('refuse un name composé uniquement d\'espaces (trim → chaîne vide)', () => {
    const result = signupBodySchema.safeParse({ ...validBase, name: '   ' })

    expect(result.success).toBe(false)
  })

  it('refuse un name composé de tabulations et espaces', () => {
    const result = signupBodySchema.safeParse({ ...validBase, name: ' \t \t ' })

    expect(result.success).toBe(false)
  })

  // Cas passant — un prénom valide est accepté
  it('accepte un name valide non vide', () => {
    const result = signupBodySchema.safeParse({ ...validBase, name: 'Alice' })

    expect(result.success).toBe(true)
  })

  it('accepte un name avec espaces autour (le trim garde le contenu)', () => {
    const result = signupBodySchema.safeParse({ ...validBase, name: '  Alice  ' })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.name).toBe('Alice')
    }
  })
})

// ─────────────────────────────────────────────────────
// 3. Unicité de l'email — Normalisation
// ─────────────────────────────────────────────────────

describe('normalizeEmail — CA21', () => {
  it('met l\'email en minuscules', () => {
    const result = normalizeEmail('MARC@EXAMPLE.COM')

    expect(result).toBe('marc@example.com')
  })

  it('supprime les espaces en début et fin', () => {
    const result = normalizeEmail('  marc@example.com  ')

    expect(result).toBe('marc@example.com')
  })

  it('applique trim ET lowercase ensemble', () => {
    const result = normalizeEmail('  MARC@Example.Com  ')

    expect(result).toBe('marc@example.com')
  })

  it('ne modifie pas un email déjà normalisé', () => {
    const result = normalizeEmail('marc@example.com')

    expect(result).toBe('marc@example.com')
  })
})
