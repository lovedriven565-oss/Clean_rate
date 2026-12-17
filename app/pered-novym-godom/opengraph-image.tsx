import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/template";
import { SITE_NAME } from "@/lib/site";

export const alt = `Уборка перед Новым годом — ${SITE_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard({
    eyebrow: "План без ночной генеральной",
    title: "Что гости действительно заметят перед Новым годом",
    subtitle: "Кухня, санузел, хрустальная люстра, холодильник и окна: 8 понятных протоколов с запретами и временем.",
    metric: { value: "150", label: "минут на видимый результат" },
  });
}
