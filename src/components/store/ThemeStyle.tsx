import type { Theme } from "@/lib/types";

const HEX = /^#[0-9a-fA-F]{6}$/;
const FONT = /^[A-Za-z0-9 ]{2,40}$/;
const safe = (v: string, fb: string, re: RegExp) => (re.test(v) ? v : fb);

export const FONT_OPTIONS = {
  display: ["Cormorant Garamond", "Playfair Display", "Bodoni Moda", "Marcellus", "Cinzel", "DM Serif Display", "Italiana"],
  body: ["Manrope", "Inter", "Jost", "Outfit", "Lato", "Work Sans"],
};

/** Tenant brand → CSS variables. Values are validated so a bad save can't inject CSS. */
export function ThemeStyle({ theme }: { theme: Theme }) {
  const display = safe(theme.fontDisplay, "Cormorant Garamond", FONT);
  const body = safe(theme.fontBody, "Manrope", FONT);
  const css = `:root{--c-primary:${safe(theme.primary, "#C9A45C", HEX)};--c-accent:${safe(theme.accent, "#9B2F24", HEX)};--c-bg:${safe(
    theme.background,
    "#0D0A07",
    HEX,
  )};--c-surface:${safe(theme.surface, "#17120D", HEX)};--c-text:${safe(theme.text, "#F2E9DA", HEX)};--c-muted:${safe(theme.muted, "#A89A86", HEX)};--r-brand:${
    /^\d{1,2}px$/.test(theme.radius) ? theme.radius : "18px"
  };--f-display:"${display}",Georgia,serif;--f-body:"${body}",system-ui,sans-serif;}`;

  const fam = (f: string, w: string) => `family=${f.replace(/ /g, "+")}:${w}`;
  const href = `https://fonts.googleapis.com/css2?${[
    fam(display, "wght@400;500;600;700"),
    fam(body, "wght@400;500;600;700"),
    "family=Amiri:wght@400;700",
    "family=IBM+Plex+Sans+Arabic:wght@400;500;600",
    "family=Noto+Nastaliq+Urdu:wght@400;600",
  ].join("&")}&display=swap`;

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={href} />
      <style dangerouslySetInnerHTML={{ __html: css }} />
    </>
  );
}
