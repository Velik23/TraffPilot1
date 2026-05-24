import { createProject } from '@/lib/actions/projects'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'
import { getTranslations } from 'next-intl/server'

export default async function NewProjectPage() {
  const t = await getTranslations('Projects')
  const tc = await getTranslations('Common')

  return (
    <div className="max-w-lg">
      <div className="mb-6">
        <Link
          href="/projects"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-micro mb-3 w-fit"
        >
          <ChevronLeft size={13} /> {t('backToProjects')}
        </Link>
        <h1 className="text-xl font-semibold">{t('new')}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {t('newDesc')}
        </p>
      </div>

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5">
        <form action={createProject} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-medium">{t('form.name')} *</Label>
            <Input
              id="name"
              name="name"
              placeholder={t('form.namePlaceholder')}
              required
              autoFocus
              className="h-9"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-xs font-medium">{t('form.description')}</Label>
            <Input
              id="description"
              name="description"
              placeholder={t('form.descPlaceholder')}
              className="h-9"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="joinDelay" className="text-xs font-medium">
                {t('form.joinDelay')}
              </Label>
              <Input
                id="joinDelay"
                name="joinDelay"
                type="number"
                min={0}
                max={60}
                defaultValue={0}
                className="h-9"
              />
              <p className="text-[11px] text-muted-foreground">{t('form.joinDelayHint')}</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t('form.autoApprove')}</Label>
              <div className="flex items-center gap-2 h-9">
                <input
                  id="autoApprove"
                  name="autoApprove"
                  type="checkbox"
                  defaultChecked
                  className="rounded"
                />
                <Label htmlFor="autoApprove" className="text-xs font-normal cursor-pointer">
                  {tc('enabled')}
                </Label>
              </div>
            </div>
          </div>

          <div className="pt-2 flex gap-2">
            <Button type="submit" size="sm" className="h-8">
              {t('create')}
            </Button>
            <Link
              href="/projects"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8')}
            >
              {tc('cancel')}
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
