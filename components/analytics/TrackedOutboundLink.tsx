"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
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
export function TrackedOutboundLink({ outbound, children, ...props }: TrackedOutboundLinkProps) {
  const pathname = usePathname();
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const baseHref = buildOutboundHref({ ...outbound, path: pathname });

  useEffect(() => {
    if (!anchorRef.current) return;
    anchorRef.current.href = buildOutboundHref({
      ...outbound,
      path: pathname,
      acquisition: getAcquisitionMetadataForTracking(),
      pageViewId: getCurrentPageViewIdForTracking(),
    });
  }, [outbound, pathname]);

  return (
    <a
      {...props}
      ref={anchorRef}
      href={baseHref}
      target={props.target ?? "_blank"}
      rel={props.rel ?? "noopener noreferrer"}
      referrerPolicy={props.referrerPolicy ?? "origin"}
    >
      {children}
    </a>
  );
}
