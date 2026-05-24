import type { Role } from '@prisma/client'

export const canEdit = (role: Role) => role !== 'viewer'
export const isAdmin = (role: Role) => role === 'admin'
