import { defineStore } from 'pinia'
import { useBaseStore } from './baseStore'

/** The weekly e-mails sent, one row per challenge (GET /challenge-mailings): counts, no address. */
export const useChallengeMailingsStore = defineStore('challengeMailings', () => ({ ...useBaseStore() }))
