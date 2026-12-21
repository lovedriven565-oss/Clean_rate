"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { trackClick } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { TrackedOutboundLink } from "@/components/analytics/TrackedOutboundLink";

interface StickyCallBarProps {
  /** Название компании/контекста для подписи кнопки */
  label: string;
  phone?: string;
  telegramUrl?: string;
  companyId?: string;
  categoryId?: string;
  /** Куда вести, если у компании нет прямого телефона (например, на /rating) */
  fallbackHref?: string;
  fallbackLabel?: string;
  /** Порог скролла в px, после которого панель появляется */
  showAfter?: number;
  /** Плейсмент для сквозной воронки */
  placement?: string;
}

/**
 * Закреплённая внизу панель для мобильных: звонок/telegram всегда доступны в один тап,
 * без необходимости скроллить страницу назад к блоку контактов.
 */
export function StickyCallBar({
  label,
  phone,
  telegramUrl,
  companyId,
  categoryId,
  fallbackHref,
  fallbackLabel = "Смотреть рейтинг",
  showAfter = 420,
  placement,
}: StickyCallBarProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > showAfter;
      setVisible((prev) => (prev !== next ? next : prev));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [showAfter]);

  const hasDirectContact = Boolean(phone || telegramUrl);
  if (!hasDirectContact && !fallbackHref) return null;

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_hsl(var(--shadow-tint)/0.08)] transition-transform duration-200 lg:hidden",
        visible ? "visible translate-y-0" : "invisible translate-y-full pointer-events-none"
      )}
      role="region"
      aria-label="Быстрый контакт"
      aria-hidden={!visible}
    >
      <div className="mx-auto flex max-w-xl items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">{label}</span>
        {hasDirectContact ? (
          <>
            {phone && (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                onClick={() => companyId && trackClick({ companyId, categoryId, clickType: "phone", placement })}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                <Phone className="h-4 w-4" />
                Позвонить
              </a>
            )}
            {telegramUrl && (
              companyId ? (
                <TrackedOutboundLink
                  outbound={{ entityType: "company", entityId: companyId, targetType: "telegram", categoryId, placement }}
                  aria-label={`Telegram ${label}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <MessageCircle className="h-4 w-4" />
                </TrackedOutboundLink>
              ) : (
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Telegram ${label}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
              )
            )}
          </>
        ) : (
          fallbackHref && (
            <Link
              href={fallbackHref}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <Phone className="h-4 w-4" />
              {fallbackLabel}
            </Link>
          )
        )}
      </div>
    </div>
  );
}
