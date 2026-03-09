import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type BannerTone = 'amber' | 'red' | 'cyan' | 'emerald' | 'violet' | 'default';

interface BannerProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  tone?: BannerTone;
  className?: string;
}

const TONE_STYLES: Record<BannerTone, { activeText: string; container: string; iconWrap: string; icon: string }> = {
  amber: {
    activeText: 'text-amber-900 dark:text-amber-300',
    container: 'border-amber-500/20 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent',
    iconWrap: 'bg-amber-500/15',
    icon: 'text-amber-600 dark:text-amber-400',
  },
  red: {
    activeText: 'text-red-900 dark:text-red-300',
    container: 'border-red-500/20 bg-gradient-to-r from-red-500/10 via-red-500/5 to-transparent',
    iconWrap: 'bg-red-500/15',
    icon: 'text-red-600 dark:text-red-400',
  },
  cyan: {
    activeText: 'text-cyan-900 dark:text-cyan-300',
    container: 'border-cyan-500/20 bg-gradient-to-r from-cyan-500/10 via-cyan-500/5 to-transparent',
    iconWrap: 'bg-cyan-500/15',
    icon: 'text-cyan-600 dark:text-cyan-400',
  },
  emerald: {
    activeText: 'text-emerald-900 dark:text-emerald-300',
    container: 'border-emerald-500/20 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent',
    iconWrap: 'bg-emerald-500/15',
    icon: 'text-emerald-600 dark:text-emerald-400',
  },
  violet: {
    activeText: 'text-violet-900 dark:text-violet-300',
    container: 'border-violet-500/20 bg-gradient-to-r from-violet-500/10 via-violet-500/5 to-transparent',
    iconWrap: 'bg-violet-500/15',
    icon: 'text-violet-600 dark:text-violet-400',
  },
  default: {
    activeText: 'text-foreground',
    container: 'border-border/60 bg-gradient-to-r from-muted/50 via-muted/30 to-transparent',
    iconWrap: 'bg-muted',
    icon: 'text-foreground',
  },
};

export function Banner({ title, description, icon: Icon, tone = 'default', className }: BannerProps) {
  const toneStyles = TONE_STYLES[tone];

  return (
    <div className={cn('rounded-2xl border px-4 py-4 md:px-5', toneStyles.container, className)}>
      <div className="flex items-start gap-3">
        {Icon && (
          <div className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', toneStyles.iconWrap)}>
            <Icon className={cn('h-4 w-4', toneStyles.icon)} />
          </div>
        )}
        <div>
          <h1 className={cn('text-2xl font-bold tracking-tight', toneStyles.activeText)}>{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground md:text-base">{description}</p>
        </div>
      </div>
    </div>
  );
}
