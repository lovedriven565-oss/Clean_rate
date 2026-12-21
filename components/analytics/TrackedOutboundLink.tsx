"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, type ComponentPropsWithoutRef, type MouseEvent } from "react";
import { getAcquisitionMetadataForTracking, getCurrentPageViewIdForTracking } from "@/lib/analytics";
import { buildOutboundHref, type OutboundHrefOptions } from "@/lib/analytics/outbound";

interface TrackedOutboundLinkProps extends Omit<ComponentPropsWithoutRef<"a">, "href"> {
  outbound: OutboundHrefOptions;
}

/**
 * Внешняя ссылка через server-side `/go`: переход записывается до redirect,
 * поэтому не теряется при быстрой выгрузке страницы в отличие от sendBeacon.
 * Цель всегда разрешается сервером по id сущности, а не произвольным URL.
 */
export function TrackedOutboundLink({ outbound, children, onClick, ...props }: TrackedOutboundLinkProps) {
  const pathname = usePathname();
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const baseHref = buildOutboundHref({ ...outbound, path: pathname });

  const enrichHref = useCallback(() => {
    if (!anchorRef.current) return;
    anchorRef.current.href = buildOutboundHref({
      ...outbound,
      path: pathname,
      acquisition: getAcquisitionMetadataForTracking(),
      pageViewId: getCurrentPageViewIdForTracking(),
    });
  }, [outbound, pathname]);

  // PageViewTracker — поздний sibling в root layout, поэтому passive effect ссылки
  // может выполниться до создания pageViewId. Повторный кадр дожидается всех effects,
  // а click-handler страхует даже самый быстрый переход до первого кадра.
  useEffect(() => {
    enrichHref();
    const frame = requestAnimationFrame(enrichHref);
    return () => cancelAnimationFrame(frame);
  }, [enrichHref]);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    enrichHref();
    onClick?.(event);
  }

  return (
    <a
      {...props}
      ref={anchorRef}
      href={baseHref}
      onClick={handleClick}
      target={props.target ?? "_blank"}
      rel={props.rel ?? "noopener noreferrer"}
      referrerPolicy={props.referrerPolicy ?? "origin"}
    >
      {children}
    </a>
  );
}
