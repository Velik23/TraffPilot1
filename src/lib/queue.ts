import { Queue } from 'bullmq'
import IORedis from 'ioredis'

export const redis = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
})

export interface WelcomeJobData {
  projectId: string
  subscriberId: string
  channelChatId: number
  userId: number
}

export const welcomeQueue = new Queue<WelcomeJobData>('welcome-messages', {
  connection: redis,
  defaultJobOptions: { removeOnComplete: 100, removeOnFail: 200 },
})

export interface BroadcastJobData {
  broadcastId: string
}

export const broadcastQueue = new Queue<BroadcastJobData>('broadcasts', {
  connection: redis,
  defaultJobOptions: { removeOnComplete: 50, removeOnFail: 100 },
})

export interface ScenarioStepJobData {
  scenarioId: string
  stepId: string
  stepOrder: number
  subscriberId: string
  projectId: string
}

export const scenarioQueue = new Queue<ScenarioStepJobData>('scenario-steps', {
  connection: redis,
  defaultJobOptions: { removeOnComplete: 200, removeOnFail: 500 },
})
