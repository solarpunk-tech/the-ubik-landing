import { useRef, useState, type MouseEvent } from "react";
import { Link, useLocalizedNavigate } from "@/lib/locale-link";
import { useTranslation } from "react-i18next";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { trackEvent } from "@/lib/posthog";
import { cn } from "@/lib/utils";

const TAP_PLAY_MS = 280;

/**
 * Request demo as a discover button: the blue square grows across the button on hover
 * (styles: .discover-cta in index.css). Touch screens have no hover, so a tap plays the
 * same fill quickly and then opens the page, and the visitor still sees the motion.
 */
export function DiscoverCta({
  to = "/demo/",
  label,
  size = "lg",
  className,
  onNavigate
}: {
  to?: string;
  label: string;
  size?: "lg" | "sm";
  className?: string;
  onNavigate?: () => void;
}) {
  const navigate = useLocalizedNavigate();
  const [playing, setPlaying] = useState(false);
  const pointerType = useRef<string>("mouse");

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onNavigate?.();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = pointerType.current !== "mouse" || window.matchMedia("(hover: none)").matches;
    if (!touch || reduce || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    setPlaying(true);
    window.setTimeout(() => {
      navigate(to);
      setPlaying(false);
    }, TAP_PLAY_MS);
  };

  return (
    <Link
      to={to}
      className={cn("discover-cta", size === "sm" && "discover-cta--sm", className)}
      data-playing={playing ? "true" : undefined}
      onPointerDown={(event) => (pointerType.current = event.pointerType)}
      onClick={onClick}
    >
      <span className="discover-cta-fill" aria-hidden />
      <span className="discover-cta-icon" aria-hidden>
        <ArrowRightIcon weight="bold" />
      </span>
      <span className="discover-cta-text">{label}</span>
    </Link>
  );
}

/**
 * The one commercial next step. Every "discuss" CTA goes to /demo, which says
 * what the session covers before handing off to the calendar, so a buyer never
 * lands on a bare booking page (or the app) without knowing what they booked.
 */
export function DiscussButton({ location, label, className }: { location: string; label?: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <DiscoverCta
      label={label ?? t("cta.discuss")}
      className={className}
      onNavigate={() => trackEvent("cta_clicked", { cta: "discuss_workflow", location })}
    />
  );
}
