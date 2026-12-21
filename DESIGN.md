# DESIGN.md — GitPulse

Direction grounded in rules from:
- `funboy322/avoid-ai-design` (banning both purple-gradient defaults AND second-order defaults: cream + terracotta, serif + mono, all-caps eyebrows, `01/02/03` grids)
- `LeoStehlik/no-slop-ui` (no floating glassmorphism, no eyebrow labels, no hero sections inside internal tools, no metric-card grids as default, no status dots, no decorative copy, dense scannable rows)
- `nexu-io/open-design/craft/anti-ai-slop.md` (derive visual language from the product's actual materials, cap accent uses per screen, concise real copy)

## Product Vernacular
GitPulse inspects GitHub profiles, repositories, commits, and diffs. Its visual reference is a **printed technical spec sheet and source code review interface** — not a SaaS marketing site, not a literary magazine, not a dark-mode sci-fi HUD.

## Color System (5 core roles)
### Light (default)
| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg` | `#ffffff` | Primary sheet canvas |
| `--surface-muted` | `#f6f7f9` | Table headers, code blocks, secondary controls |
| `--border` | `#e1e4e8` | Primary 1px structural rules |
| `--border-strong` | `#c5cbd3` | Input borders, hover states |
| `--ink` | `#16181d` | Primary text and headings |
| `--ink-muted` | `#4d5562` | Secondary prose and labels |
| `--ink-subtle` | `#697381` | Tertiary metadata, timestamps |
| `--accent` | `#0b57d0` | Links, focus ring, active underline (capped sparingly) |
| `--positive` | `#177245` | Active/merged/licensed semantic marker only |

### Dark
| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg` | `#0d1117` | Primary canvas |
| `--surface-muted` | `#161b22` | Table headers, code blocks, secondary controls |
| `--border` | `#2b333d` | Primary 1px structural rules |
| `--border-strong` | `#3d4652` | Input borders, hover states |
| `--ink` | `#e6edf3` | Primary text and headings |
| `--ink-muted` | `#9aa4b2` | Secondary prose and labels |
| `--ink-subtle` | `#7d8794` | Tertiary metadata, timestamps |
| `--accent` | `#58a6ff` | Links, focus ring, active underline |
| `--positive` | `#3fb950` | Active/merged/licensed semantic marker only |

## Typography
- **UI & Headings:** `IBM Plex Sans` (400, 500, 600). Tight tracking (`-0.02em`) on page titles only.
- **Data, handles, repos, SHAs, dates:** `IBM Plex Mono` (400, 500, 600) with `tabular-nums`.
- No display serif, no gradient text fills, no bold-bombing.

## Layout & Surface Rules
- **Solid sticky header** with 1px bottom border (no backdrop blur bleeding text underneath).
- **Flat surfaces divided by 1px rules** — avoid card-inside-card nesting and avoid drop shadows except on dialogs/drawers.
- **Sharp corners:** `4px` (`rounded`) for controls/badges/inputs, `6px` (`rounded-md`) for panels.
- **Tables over card grids** for repositories and metrics wherever users scan and compare.
- **No eyebrow labels** above headings.
- **No `01 / 02 / 03` numbered feature grids.**
- **No decorative dots** pretending to be live telemetry. Use plain text labels (`Active today`, `Pushed 14d ago`).
- **Accent restraint:** keep `--accent` for links, active tab underlines, focus states, and the single primary comparison series. Neutral ink handles stars, icons, and secondary bars.
- **Zero marketing fluff:** button labels and descriptions state exactly what the software does.

## Motion
- High-frequency interactions (tab switches, filters, hover rows): `0ms`–`120ms` color/border transitions only. No hover lift/scale transforms.
