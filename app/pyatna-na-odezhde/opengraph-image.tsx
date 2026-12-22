import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/template";
import { SITE_NAME } from "@/lib/site";

export const alt = `Как вывести пятна с одежды — ${SITE_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard({
    eyebrow: "Базовый протокол текстиля",
    title: "Как вывести пятна с одежды безопасно",
    subtitle: "Белок, кофе, жир, воск, чернила и ржавчина: тип загрязнения, ярлык ткани и контроль до сушки.",
    metric: { value: "6", label: "типов пятен" },
  });
}
