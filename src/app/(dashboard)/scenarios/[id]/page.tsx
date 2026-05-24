import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { canEdit } from '@/lib/permissions'
import { ScenarioEditor } from './scenario-editor'
import { getTranslations } from 'next-intl/server'

export default async function ScenarioPage({ params }: { params: { id: string } }) {
  const session = await auth()
  if (!canEdit(session!.user.role)) redirect('/')
  const t = await getTranslations('Scenarios')

  const scenario = await db.scenario.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      name: true,
      triggerType: true,
      enabled: true,
      projectId: true,
      project: { select: { name: true } },
      steps: {
        select: { id: true, order: true, delayMinutes: true, text: true, mediaUrl: true, mediaType: true, buttons: true },
        orderBy: { order: 'asc' },
      },
    },
  })

  if (!scenario) notFound()

  const steps = scenario.steps.map((s) => ({
    id: s.id,
    order: s.order,
    delayMinutes: s.delayMinutes,
    text: s.text,
    mediaUrl: s.mediaUrl ?? '',
    mediaType: s.mediaType ?? '',
    buttons: s.buttons as { text: string; url: string }[],
  }))

  return (
    <div className="space-y-4">
      <div>
        <Link
          href={`/projects/${scenario.projectId}`}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3 w-fit"
        >
          <ChevronLeft size={13} /> {scenario.project.name}
        </Link>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold">{scenario.name}</h1>
          <span className={`text-xs ${scenario.enabled ? 'text-emerald-500' : 'text-muted-foreground'}`}>
            {scenario.enabled ? t('active') : t('inactive')}
          </span>
        </div>
      </div>
      <ScenarioEditor
        scenario={{ id: scenario.id, name: scenario.name, triggerType: scenario.triggerType, enabled: scenario.enabled, projectId: scenario.projectId }}
        initialSteps={steps}
      />
    </div>
  )
}
