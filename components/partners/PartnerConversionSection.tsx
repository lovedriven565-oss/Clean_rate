"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, Check, Users } from "lucide-react";
import { PartnerLeadForm } from "@/components/PartnerLeadForm";
import { useRegion } from "@/components/providers/RegionProvider";
import { SpotlightCard } from "@/components/ui/fx";
import { Button } from "@/components/ui/primitives";
import { getCityByName } from "@/lib/markets";
import {
  NON_OFFER_DISCLAIMER,
  formatProBudget,
  formatProRegularBudget,
  parsePartnerPrefill,
  proBudgetCaption,
  type PartnerPlan,
  type PartnerPrefill,
} from "@/lib/partners";
import { scrollBehavior } from "@/lib/utils";

/** Читает ?company=&city=&plan=&categories= (ссылка из профиля компании). Отдельно — под Suspense для SSG. */
function PartnerPrefillReader({ onPrefill }: { onPrefill: (prefill: PartnerPrefill) => void }) {
  const query = useSearchParams().toString();
  useEffect(() => {
    const prefill = parsePartnerPrefill(new URLSearchParams(query));
    if (prefill) onPrefill(prefill);
  }, [query, onPrefill]);
  return null;
}

const features = [
  "Карточка с прямыми контактами и ценами",
  "Органический рейтинг на основе реальных отзывов",
  "Прямой контакт клиентов без комиссии платформы",
  "Участие в рекомендациях каталога и протоколах",
];

const partnerFeatures = [
  "Бейдж «Спонсор» с открытой маркировкой",
  "Первая строка над рейтингом в вашем городе и категории",
  "Спецразмещение в протоколах решений (блок мастера после DIY-чеклиста)",
  "Спонсорский блок на главной и в выдаче категории",
  "Фиксированная цена за месяц: без оплаты за звонок и отчётности по кликам",
];

/** Интерактивная часть страницы: выбор тарифа, региональная цена и форма заявки. */
export function PartnerConversionSection() {
  const { countryCode } = useRegion();
  const [plan, setPlan] = useState<PartnerPlan>("base");
  const [prefill, setPrefill] = useState<PartnerPrefill | null>(null);
  const budgetCountry = (prefill?.city && getCityByName(prefill.city)?.market.countryCode) || countryCode;
  const proBudget = formatProBudget(budgetCountry);

  const applyPrefill = useCallback((next: PartnerPrefill) => {
    setPrefill(next);
    if (next.plan) setPlan(next.plan);
  }, []);

  function choosePlan(next: PartnerPlan) {
    setPlan(next);
    document.getElementById("partner-form")?.scrollIntoView({ behavior: scrollBehavior() });
  }

  return (
    <>
      <section className="border-y border-border bg-muted/20 py-16 sm:py-24">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="font-display text-3xl font-bold tracking-[-0.035em] text-foreground sm:text-4xl">
              Два варианта размещения
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Органический рейтинг нельзя купить: платное размещение всегда маркируется и не влияет на расчёт баллов.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <SpotlightCard className="flex flex-col p-8 sm:p-10 lg:col-span-2">
              <h3 className="font-display text-2xl font-bold text-foreground">Базовое размещение</h3>
              <p className="mt-1 font-semibold text-teal">Бесплатно навсегда</p>
              <p className="mt-6 font-data text-4xl font-semibold tracking-tight text-foreground">0</p>
              <ul className="mt-7 flex flex-1 flex-col gap-3.5">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                size="lg"
                className="mt-8 w-full"
                onClick={() => choosePlan("base")}
              >
                Разместить бесплатно
              </Button>
            </SpotlightCard>

            <SpotlightCard className="linear-beam flex flex-col border-teal/50 p-8 sm:p-10 lg:col-span-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-foreground">PRO Спонсор</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Индивидуальный расчёт по городу и категориям</p>
                </div>
                <span className="shrink-0 rounded-full bg-lime px-3.5 py-1 text-xs font-bold text-ink">
                  Максимум охвата
                </span>
              </div>
              <p className="mt-6 text-xs font-medium text-muted-foreground">цена основателя:</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3 font-data text-4xl font-semibold tracking-tight text-foreground" aria-live="polite">
                {proBudget}
                <s className="text-base font-medium text-muted-foreground">{formatProRegularBudget(budgetCountry)}</s>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{proBudgetCaption(budgetCountry)}</p>
              <ul className="mt-7 flex flex-1 flex-col gap-3.5">
                {partnerFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Button size="lg" className="mt-8 w-full" onClick={() => choosePlan("pro")}>
                Подключить PRO
              </Button>
              <p className="mt-4 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
                Стоимость зависит от города и категорий. Эксклюзив города по всем категориям — по запросу. Не влияет на органический рейтинг: только охват и позиция в спонсорском блоке.
              </p>
            </SpotlightCard>
          </div>
          <p className="mx-auto mt-6 max-w-2xl text-center text-xs leading-5 text-muted-foreground">{NON_OFFER_DISCLAIMER}</p>
        </div>
      </section>

      <section id="partner-form" className="container py-16 sm:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-[-0.035em] text-foreground sm:text-4xl">
              Оставьте заявку
            </h2>
            <p className="mt-3 max-w-md text-base leading-7 text-muted-foreground">
              Мы перезвоним, поможем оформить карточку и ответим на все вопросы о платформе.
            </p>
            <div className="mt-8 space-y-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal/10 text-teal">
                  <Users className="h-4 w-4" />
                </span>
                <span>Без скрытых комиссий с заказов</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal/10 text-teal">
                  <BadgeCheck className="h-4 w-4" />
                </span>
                <span>Официальная верификация данных</span>
              </div>
            </div>
          </div>
          <Suspense fallback={null}>
            <PartnerPrefillReader onPrefill={applyPrefill} />
          </Suspense>
          <PartnerLeadForm
            key={prefill ? "prefilled" : "blank"}
            prefill={prefill}
            plan={plan}
            onPlanChange={setPlan}
            budgetLabel={proBudget}
          />
        </div>
      </section>
    </>
  );
}
