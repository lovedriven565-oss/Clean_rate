import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/template";
import { SITE_NAME } from "@/lib/site";

export const alt = `Уборка после Нового года — ${SITE_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard({
    eyebrow: "Праздничный аварийный план",
    title: "Икра, мандарин, шампанское, глинтвейн, смола ёлки и блёстки",
    subtitle: "13 коротких протоколов: первое действие, точная дозировка, запреты и когда звать мастера.",
    metric: { value: "60", label: "минут на аварийный порядок" },
  });
}
