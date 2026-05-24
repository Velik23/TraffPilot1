import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChevronLeft, Settings, Users, Bot, Megaphone, Tv2, Webhook, GitBranch } from 'lucide-react'
import { ProjectSettingsForm } from './project-settings-form'
import { ProjectAvatar } from '@/components/project-avatar'
import { ProjectStatusBadge } from '@/components/project-status-badge'
import { BotConnect } from '@/components/projects/bot-connect'
import { WelcomeMessageEditor } from '@/components/projects/welcome-message-editor'
import { AutoResponsesList } from '@/components/projects/auto-responses-list'
import { SubscribersTable } from '@/components/projects/subscribers-table'
import { PixelsList } from '@/components/projects/pixels-list'
import { PostbacksList } from '@/components/projects/postbacks-list'
import { ScenariosList } from '@/components/projects/scenarios-list'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { canEdit } from '@/lib/permissions'
import { getTranslations } from 'next-intl/server'

async function getProject(id: string) {
  return db.project.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      botToken: true,
      webhookSlug: true,
      joinDelay: true,
      autoApprove: true,
      welcomeMessage: {
        select: { text: true, mediaUrl: true, mediaType: true, buttons: true, enabled: true },
      },
      autoResponses: {
        select: { id: true, trigger: true, text: true, enabled: true },
        orderBy: { createdAt: 'asc' },
      },
      pixels: {
        select: { id: true, provider: true, pixelId: true, accessToken: true, testEventCode: true, events: true, enabled: true },
        orderBy: { createdAt: 'asc' },
      },
      postbacks: {
        select: { id: true, eventType: true, method: true, urlTemplate: true, enabled: true },
        orderBy: { createdAt: 'asc' },
      },
      scenarios: {
        select: { id: true, name: true, triggerType: true, enabled: true, stats: true, _count: { select: { steps: true } } },
        orderBy: { createdAt: 'asc' },
      },
      _count: { select: { subscribers: true, broadcasts: true, scenarios: true } },
    },
  })
}

export default async function ProjectPage({ params, searchParams }: { params: { id: string }; searchParams: { page?: string } }) {
  const session = await auth()
  const project = await getProject(params.id)
  if (!project) notFound()

  const userCanEdit = canEdit(session!.user.role)
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1)
  const t = await getTranslations('Projects')

  return (
    <div className="space-y-5 max-w-[1200px]">
      <div>
        <Link
          href="/projects"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-micro mb-3 w-fit"
        >
          <ChevronLeft size={13} /> {t('backToProjects')}
        </Link>
        <div className="flex items-center gap-3">
          <ProjectAvatar name={project.name} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold">{project.name}</h1>
              <ProjectStatusBadge status={project.status} className="text-[10px] px-1.5 py-0" />
            </div>
            <p className="text-sm text-muted-foreground">{project.description || t('noDescription')}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-6 pb-4 border-b border-border flex-wrap">
        {[
          { label: t('stats.subscribers'), value: project._count.subscribers.toLocaleString() },
          { label: t('stats.broadcasts'), value: project._count.broadcasts },
          { label: t('stats.scenarios'), value: project._count.scenarios },
          { label: t('stats.bot'), value: project.botToken ? t('stats.botConnected') : t('stats.botNotSet') },
        ].map((s) => (
          <div key={s.label}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-sm font-medium tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList className="h-8 bg-secondary">
          <TabsTrigger value="settings" className="text-xs h-6 gap-1.5">
            <Settings size={12} /> {t('tabs.settings')}
          </TabsTrigger>
          <TabsTrigger value="bot" className="text-xs h-6 gap-1.5">
            <Bot size={12} /> {t('tabs.bot')}
          </TabsTrigger>
          <TabsTrigger value="subscribers" className="text-xs h-6 gap-1.5">
            <Users size={12} /> {t('tabs.subscribers')}
          </TabsTrigger>
          <TabsTrigger value="broadcasts" className="text-xs h-6 gap-1.5">
            <Megaphone size={12} /> {t('tabs.broadcasts')}
          </TabsTrigger>
          <TabsTrigger value="pixels" className="text-xs h-6 gap-1.5">
            <Tv2 size={12} /> {t('tabs.pixels')}
          </TabsTrigger>
          <TabsTrigger value="postbacks" className="text-xs h-6 gap-1.5">
            <Webhook size={12} /> {t('tabs.postbacks')}
          </TabsTrigger>
          <TabsTrigger value="scenarios" className="text-xs h-6 gap-1.5">
            <GitBranch size={12} /> {t('tabs.scenarios')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <ProjectSettingsForm project={project} canEdit={userCanEdit} />
        </TabsContent>

        <TabsContent value="bot">
          <div className="space-y-4 max-w-lg">
            <BotConnect
              projectId={project.id}
              botToken={project.botToken}
              webhookSlug={project.webhookSlug}
              canEdit={userCanEdit}
            />
            <WelcomeMessageEditor
              projectId={project.id}
              welcome={
                project.welcomeMessage
                  ? {
                      ...project.welcomeMessage,
                      buttons: project.welcomeMessage.buttons as { text: string; url: string }[],
                    }
                  : null
              }
              canEdit={userCanEdit}
            />
            <AutoResponsesList
              projectId={project.id}
              responses={project.autoResponses}
              canEdit={userCanEdit}
            />
          </div>
        </TabsContent>

        <TabsContent value="subscribers">
          <SubscribersTable projectId={project.id} page={page} />
        </TabsContent>

        <TabsContent value="broadcasts">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">{t('broadcastsTab.desc')}</p>
            {userCanEdit && (
              <Link
                href={`/broadcasts/new?projectId=${project.id}`}
                className={cn(buttonVariants({ size: 'sm' }), 'h-8 gap-1.5')}
              >
                {t('broadcastsTab.create')}
              </Link>
            )}
          </div>
          <Link href="/broadcasts" className="text-xs text-muted-foreground hover:text-foreground">
            {t('broadcastsTab.allBroadcasts')}
          </Link>
        </TabsContent>

        <TabsContent value="pixels">
          <div className="max-w-lg">
            <PixelsList
              projectId={project.id}
              pixels={project.pixels}
              canEdit={userCanEdit}
            />
          </div>
        </TabsContent>

        <TabsContent value="postbacks">
          <div className="max-w-2xl">
            <PostbacksList
              projectId={project.id}
              postbacks={project.postbacks}
              canEdit={userCanEdit}
            />
          </div>
        </TabsContent>

        <TabsContent value="scenarios">
          <div className="max-w-2xl">
            <ScenariosList
              projectId={project.id}
              scenarios={project.scenarios.map((s) => ({
                ...s,
                stats: s.stats as { started: number; sent: number; queued: number; errors: number },
              }))}
              canEdit={userCanEdit}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
