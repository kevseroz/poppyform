import { z } from 'zod'

export const healthSchema = z.object({
  status: z.literal('ok'),
  time: z.string(),
})

export type Health = z.infer<typeof healthSchema>
