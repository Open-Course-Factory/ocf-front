import { defineStore } from 'pinia'
import { useBaseStore } from './baseStore'

const ENDPOINT = '/learning-path-follows'

/** A learner following a learning path (LearningPathFollow in ocf-core). */
export interface LearningPathFollow {
  id: string
  user_id: string
  learning_path_id: string
  created_at: string
}

/** The learning paths the signed-in learner follows: ocf-core answers with their own follows only. */
export const useLearningPathFollowsStore = defineStore('learning-path-follows', () => {
  const base = useBaseStore()
  const follows = () => base.entities as LearningPathFollow[]

  async function loadFollows(): Promise<void> {
    const all = await base.fetchAllEntities(ENDPOINT)
    base.entities.splice(0, base.entities.length, ...all)
  }

  const followOf = (pathId: string) => follows().find(follow => follow.learning_path_id === pathId)
  const isFollowing = (pathId: string) => !!followOf(pathId)

  const follow = (pathId: string) => base.createEntity(ENDPOINT, { learning_path_id: pathId })

  async function unfollow(pathId: string): Promise<void> {
    const found = followOf(pathId)
    if (found) await base.deleteEntity(ENDPOINT, found.id)
  }

  return { ...base, loadFollows, isFollowing, follow, unfollow }
})
