# Iron Adamant

Personal site for Aron Amos (Iron Adamant), from Western Sydney, NSW.

Open-source tools for AI coding agents: memory that survives compaction, a shared board, and stamps on their work. Built with AI coding agents.

Web app testing and WCAG 2.2 AA checks stay available, including a free first look of one customer journey.

The tools are on the Work page. Mem-Harness, Libellus, Relatum, CoordinationHub and Sigillum are the long-session ones. Auspex and Chisel are the testing tools.

Paid testing: written scope, fixed price agreed before work starts.

**Live:** [ironadamant.com](https://ironadamant.com)

## Pages

| Page | Purpose |
|------|---------|
| `index.html` | Home: the tools, then web app testing, case studies, about |
| `work.html` | Tools and products, with filters. Leads with the long-session tools. |
| `case-studies.html` | Case studies list: DOER and Atlas Workshop |
| `case-study.html` | Case study: DOER |
| `atlas-workshop.html` | Atlas Workshop public-site notes |
| `contact.html` | Free first look form, then the full contact form (Formspree) |
| `checklist.html` | Common holes in AI-built apps |
| `sample-report.html` | Illustrative example report |
| `privacy.html` | Short privacy note |
| `llms.txt` | Short factual summary of the offer |
| `projects.html` / `apps.html` | Redirect stubs to Work |
| `small-business.html` | Redirect stub to the homepage. Not in the sitemap. |
| `card/` | Digital business card (`noindex`, not in the nav) |

Auspex also has a live page at [ironadamant.com/auspex/](https://ironadamant.com/auspex/). That page is not built from this repo. The Work page and the sitemap link to it.

## Local development

```bash
python -m http.server 8000
# open http://localhost:8000
```

Before committing asset or content changes:

```bash
node build.js          # patch version + rebuild
node build.js minor    # minor bump
node build.js --css-only
bash scripts/copy-gates.sh
bash scripts/verify-card.sh
```

`build.js` concatenates CSS into `css/bundle.css`, injects critical CSS, header, and footer, renders work cards from `data/work.json`, and cache-busts asset URLs by content hash. Deploys fail if the committed output does not match a fresh build.

## Stack

- Static HTML/CSS/JS (no framework, no npm runtime deps)
- Modular CSS sources; single `bundle.css` for browsers
- Slim service worker for offline shell
- GitHub Actions to GitHub Pages (allowlisted deploy)

## Content

Edit **`data/work.json`** then run `node build.js`. Featured homepage cards use `featuredIds`.

## Design

Dark theme. System fonts, teal accent, no circuit or neon decoration. Short sentences. No invented history, and no price figure until one is confirmed.
