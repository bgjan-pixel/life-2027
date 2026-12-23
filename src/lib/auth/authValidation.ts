import { z } from 'zod'

export interface AuthValidationResult {
  valid: boolean
  message?: string
}

const emailSchema = z
  .string()
  .trim()
  .email('Bitte eine gültige E-Mail-Adresse eingeben.')

const passwordSchema = z
  .string()
  .min(8, 'Das Passwort muss mindestens 8 Zeichen lang sein.')
  .regex(/[A-ZÄÖÜ]/, 'Das Passwort muss einen Großbuchstaben enthalten.')
  .regex(/[a-zäöüß]/, 'Das Passwort muss einen Kleinbuchstaben enthalten.')
  .regex(/[0-9]/, 'Das Passwort muss eine Zahl enthalten.')

export function validateEmail(email: string): AuthValidationResult {
  const result = emailSchema.safeParse(email)
  return result.success
    ? { valid: true }
    : { valid: false, message: result.error.issues[0]?.message }
}

export function validatePassword(password: string): AuthValidationResult {
  const result = passwordSchema.safeParse(password)
  return result.success
    ? { valid: true }
    : { valid: false, message: result.error.issues[0]?.message }
}

export function validateLogin(
  email: string,
  password: string,
): AuthValidationResult {
  const emailResult = validateEmail(email)
  if (!emailResult.valid) return emailResult
  if (!password) {
    return { valid: false, message: 'Bitte ein Passwort eingeben.' }
  }
  return { valid: true }
}

export function validateRegistration(
  displayName: string,
  email: string,
  password: string,
  confirmPassword: string,
): AuthValidationResult {
  if (displayName.trim().length < 2) {
    return {
      valid: false,
      message: 'Der Anzeigename muss mindestens 2 Zeichen lang sein.',
    }
  }
  const emailResult = validateEmail(email)
  if (!emailResult.valid) return emailResult
  const passwordResult = validatePassword(password)
  if (!passwordResult.valid) return passwordResult
  if (password !== confirmPassword) {
    return {
      valid: false,
      message: 'Die beiden Passwortfelder stimmen nicht überein.',
    }
  }
  return { valid: true }
}
