import { defineStore } from 'pinia'
import { useBaseStore } from './baseStore'

/** The challenges' mailing list (GET /challenge-subscribers): read-only, administrators only. */
export const useChallengeSubscribersStore = defineStore('challengeSubscribers', () => ({ ...useBaseStore() }))
