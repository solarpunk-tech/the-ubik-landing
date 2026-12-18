import { appIcons } from "@/lib/apps";
import { cn } from "@/lib/utils";

/** Self-hosted mark for a file type, by extension. Never a generic file glyph for a branded format. */
const fileLogos: Record<string, string> = {
  xlsx: "/logos/excel.svg",
  xls: "/logos/excel.svg",
  pdf: "/logos/pdf.svg",
  psd: "/logos/photoshop.svg",
  ai: "/logos/illustrator.svg"
};

export function fileLogo(name: string) {
  return fileLogos[name.split(".").pop()?.toLowerCase() ?? ""];
}

/** An app or file-type mark at its natural colours: no tile, no tint behind it. */
export function AppMark({ src, className }: { src?: string; className?: string }) {
  if (!src) return null;
  return <img src={src} alt="" aria-hidden className={cn("size-4 shrink-0 object-contain", className)} />;
}

export const mark = (app: string) => appIcons[app];
