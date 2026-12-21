# Translating the site

English (`src/locales/en/common.json`) is the source. Spanish, Dutch and Portuguese
(`es`, `nl`, `pt`) are written by whoever changes English, in the same PR. There is no
translation service and no API key: a person or a Claude session writes them.

## The rule

Any PR that changes `src/locales/en/` updates `es`, `nl` and `pt` and the lock
(`src/locales/translation-lock.json`) in the same PR. `pnpm build` runs `pnpm i18n:check`
first, so Netlify refuses to build a PR that leaves a translation missing or older than
its English.

## Steps

1. `pnpm i18n:todo` prints every stale string with its English, as JSON.
2. Write each translation into `src/locales/{es,nl,pt}/common.json` at the same key.
   Keep the file format: two-space indent, real UTF-8 characters, newline at the end.
3. `pnpm i18n:lock` records them. It refuses a string whose English changed but whose
   translation did not. If the translation really stays the same (a typo fix in English,
   say), rerun with `--same=<key>`: `pnpm i18n:lock -- --same=footer.compare`.
4. `pnpm i18n:check` should report all three languages up to date. Commit the locale
   files and the lock together.

Removed English keys need no work: delete them from the other files too, or leave them;
the check only looks at keys English has.

## Register

- Spanish: neutral international Spanish for food-trade buyers in Latin America and
  Spain. Informal `tú`, never `usted` or `vos`.
- Portuguese: European Portuguese (pt-PT), never Brazilian: `equipa`, `separador`,
  `encomenda`, `ecrã`, `contentor`. Address the reader as the existing file does
  (`a sua equipa`, `pode`), never `tu` or `você`.
- Dutch: the plain, direct register of Dutch B2B software. Address the reader as `je`.

## Rules

- `ubik` is the brand: keep it exactly as written, lowercase when the source is lowercase.
- Keep product and plan names in English: Teammate, Enterprise, Workspace, Trade Notes,
  ubik Meetings. On keys ending in `.app` the string starts with a product name
  (`Gmail · transitario`): keep that name, translate only what follows.
- Keep company, product and system names: Gmail, Outlook, WhatsApp, Zoho, Dynamics 365,
  Business Central, SAP, Maersk, Hapag-Lloyd, LinkedIn.
- Keep identifiers, codes, units, numbers and currency exactly: SO-29481, LOT-87,
  12.4 MT, $1,000, $25M+, 18.4%, +90 bps.
- Keep trade abbreviations: ERP, CRM, ETA, MOQ, FX, BI, FDA, BAP, SOC 2, GDPR, DPDP, LLM, AI.
- Code values are never translated: keys ending in `href`, `slug`, `icon`, `kind`,
  `tone`, `state`, `logo` or `risk`, and any value starting with `/` or `http`. They
  must equal English; the check enforces it. Show a translated risk through `riskLabel`.
- Keep `{{placeholders}}`, HTML tags, ALL CAPS, and symbols such as →, ·, / and +.
  The check fails on a changed placeholder or tag.
- Match the source's length and tone: short labels stay short. Add or drop no claims.
- Voice: ubik is human on the loop. It acts within limits the team sets and flags
  decisions for people. Plain and short, no hype, no full stop at the end of headings
  or short labels.
- Translate quotes from named people; keep the names.

## Glossary

| English | Spanish | Portuguese (pt-PT) | Dutch |
|---|---|---|---|
| workflow | flujo de trabajo | fluxo de trabalho | workflow |
| supplier | proveedor | fornecedor | leverancier |
| PO | PO (orden de compra) | PO (encomenda de compra) | inkooporder (PO) |
| shipment | embarque | expedição | zending |
| container | contenedor | contentor | container |
| limits | límites | limites | grenzen |
| flagged | señalado | sinalizado | gemarkeerd |
| cycle | ciclo | ciclo | cyclus |
| agents | agentes | agentes | agents |
| team | equipo | equipa | team |

Copy hard-coded in components (not in `common.json`) is translated through
`src/lib/i18n-data/` keyed by the English string; the check does not cover those files.
