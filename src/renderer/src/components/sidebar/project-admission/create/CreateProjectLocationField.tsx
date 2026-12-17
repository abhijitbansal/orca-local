import { useId } from 'react'
import { Folder, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'

type CreateProjectLocationFieldProps = {
  createParent: string
  isCreating: boolean
  manualParentEntry: boolean
  onParentChange: (value: string) => void
  onPickParent: () => void
}

export function CreateProjectLocationField({
  createParent,
  isCreating,
  manualParentEntry,
  onParentChange,
  onPickParent
}: CreateProjectLocationFieldProps): React.JSX.Element {
  const t = useTranslate()
  const locationLabelId = useId()
  return (
    <div className="space-y-1">
      <span id={locationLabelId} className="text-[11px] font-medium text-muted-foreground block">
        {t('auto.components.sidebar.CreateProjectLocationField.134e37f711', 'Location')}
      </span>

      {manualParentEntry ? (
        <div className="flex gap-2">
          <Input
            aria-labelledby={locationLabelId}
            value={createParent}
            onChange={(e) => onParentChange(e.target.value)}
            placeholder={t(
              'auto.components.sidebar.CreateProjectLocationField.2a20a603a3',
              '/home/user/projects'
            )}
            className="h-11 min-w-0 flex-1 text-sm font-mono"
            disabled={isCreating}
            spellCheck={false}
          />
        </div>
      ) : createParent ? (
        <div className="group flex items-center gap-2.5 rounded-md border border-border bg-background/40 h-11 min-w-0 px-3 text-sm">
          <span className="flex-1 min-w-0 truncate font-mono text-[12px]" title={createParent}>
            {createParent}
          </span>
          <button
            type="button"
            onClick={onPickParent}
            disabled={isCreating}
            className="shrink-0 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:cursor-not-allowed"
            aria-label={t(
              'auto.components.sidebar.CreateProjectLocationField.afaf54f245',
              'Change parent folder'
            )}
          >
            <Pencil className="size-3" />
            {t('auto.components.sidebar.CreateProjectLocationField.632b456b1b', 'Change')}
          </button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={onPickParent}
          disabled={isCreating}
          className="w-full h-11 justify-start text-sm text-muted-foreground font-normal gap-2.5"
        >
          <span className="shrink-0 inline-flex items-center justify-center size-7 rounded-md border border-border/70 bg-background/40">
            <Folder className="size-3.5" />
          </span>
          {t(
            'auto.components.sidebar.CreateProjectLocationField.95548e33bf',
            'Choose parent folder...'
          )}
        </Button>
      )}
    </div>
  )
}
