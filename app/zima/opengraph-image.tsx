import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/template";
import { SITE_NAME } from "@/lib/site";

export const alt = `Зимние протоколы дома — ${SITE_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard({
    eyebrow: "Зимний спасательный круг",
    title: "Соль на обуви, конденсат, увлажнитель и праздничные пятна",
    subtitle: "9 коротких протоколов: первое действие, запреты, домашний бюджет и когда звать мастера.",
    metric: { value: "9", label: "зимних протоколов" },
  });
}
