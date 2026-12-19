/** True once both fields hold something and differ — an untouched form shows no error. */
export function passwordsMismatch(password: string, confirm: string): boolean {
  return password.length > 0 && confirm.length > 0 && password !== confirm
}

/**
 * The one rule for every password a person sets: sign-up, new password,
 * forced change, and an administrator's create user and set password. The checklist of the shared password field lists these parts in
 * this order. ocf-core enforces the same rule (utils.ValidatePassword, !886):
 * keep the two in step.
 */
export const PASSWORD_RULES = [
  { key: 'length', met: (password: string) => password.length >= 8 },
  { key: 'uppercase', met: (password: string) => /[A-Z]/.test(password) },
  { key: 'digit', met: (password: string) => /\d/.test(password) }
] as const

export type PasswordRuleKey = (typeof PASSWORD_RULES)[number]['key']

/**
 * ocf-core refused the password for the rule (its `password_too_weak`), in
 * whichever field the endpoint answers with: error_message, error or message.
 */
export function passwordTooWeak(err: any): boolean {
  const data = err?.response?.data
  return [data?.error_message, data?.error, data?.message].includes('password_too_weak')
}

export function passwordMeetsRules(password: string): boolean {
  return PASSWORD_RULES.every(rule => rule.met(password))
}

/** The new password meets the rule and its confirmation matches: the form may send it. */
export function newPasswordChosen(password: string, confirm: string): boolean {
  return passwordMeetsRules(password) && password === confirm
}
