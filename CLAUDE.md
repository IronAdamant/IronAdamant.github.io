# CLAUDE.md

Guidance for AI assistants working in this repository.

## What This Is

Personal site (ironadamant.com). Vanilla HTML/CSS/JS, no framework, no package.json, no tests. Deployed to GitHub Pages via GitHub Actions on push to `main` (allowlisted files only).

**Positioning:** The public offer is open-source tools that keep AI coding agents useful over long sessions: memory that survives compaction, a shared board, and stamps on their work. Aron builds them with AI coding agents. Web app testing and WCAG 2.2 AA checks stay as a secondary offer, so people who want testing can still find him. The Work page lists the tools. Plain language. No neon or circuit decoration. No CTO or advisory angle.

**Offer rules (keep this block):**

Offer: open-source tools for AI coding agents. The hero H1 is "Open-source tools for AI coding agents." The line under it is "I build them with AI coding agents, so a long session can pick up where it left off: memory that survives compaction, a shared board, and stamps on their work." Name Mem-Harness, Libellus, Relatum, CoordinationHub and Sigillum, and do not state a tool count anywhere (the READMEs and the MCP Registry disagree). One-liners follow the GitHub READMEs. Mem-Harness is one MCP server and Claude Code hooks in front of the suite, so the brief comes back after compaction. Libellus is a private notepad, cost ledger and shared task board, so the work survives compaction. Relatum is pass-by-reference notes: a parent writes a fact once, and children read it by id. CoordinationHub is a shared board for who is working, who holds which file, and which tasks are open. It is Rust. Do not call it Pure Python. Sigillum canonicalises and hashes content so you can check later it hasn't changed. They are on npm as @iron_adamant and on the MCP Registry as io.github.IronAdamant. Web app testing stays secondary. A free first look is one customer journey, with no findings count and no "top 5". Accessibility is "automated checks against WCAG 2.2 AA plus a manual pass" (checks, never compliance). WCAG is 2.2 AA only. No screen-reader testing claims. No security wording at all, including security, penetration testing, vulnerability, and security checks. That work is on hold until a lawyer approves it. No performance, speed or accuracy numbers unless they come from a published Benchmarks section in a README. Do not claim Aron hand-writes code. "I build with AI coding agents" is fine. Never: secure, compliant, compliance, certified, guaranteed, penetration testing, pentest, red-team, attacker, audit, authorisation. No em or en dashes anywhere. Only systems the client owns, only with their written go-ahead, never third-party providers. No invented clients, testimonials, metrics, history or reply-time promises. The example report is labelled "Example report: illustrative format, not a real client" and uses the made-up name Example App only. The approved DOER case study on case-study.html uses its approved copy only. The Visit DOER link points at https://itsadoerthing.com/aron-amos-172753/iron-adamant. atlas-workshop.html is approved public-site notes for Atlas Workshop, using only the heading and two paragraphs Rick Burgess agreed on 11 November 2026. It is not a testimonial. Do not add quotes, findings, results, prices, or wording that says the Atlas look was paid work. Do not describe that accessibility work as a VPAT, an ACR, or a compliance sign-off. case-studies.html lists both pieces with their existing titles and one-line summaries. The nav and footer say Case studies and link there. Do not add a third piece or a testimonial. The long-session tools are the main work. The Work page also lists other things shipped, including the testing tools. Do not name the game engine; say "my open-source game engine" if a name is required. Western Sydney, NSW or Australia only. No phone. No hearing-impairment line on the site. Prices are the three packages Aron confirmed on 16 November 2026, in US dollars to match his DOER listing: Quick Check US$165, Standard Review US$330, Full Review US$650. No other dollar figures. Keep USD (international buyers later); do not convert to AUD. Aron is not registered for GST, so the prices say no GST is added; change that line only when he registers. The prices live in the homepage `#prices` section and in llms.txt, and must match the DOER listing. Below the fold, paid testing is "Paid testing: written scope, fixed price agreed before work starts". Voice: plain, short sentences, contractions, no hype. "web app" with no hyphen. The homepage title and H1 name the open-source tools. The word AI belongs there. Copy is written for human readers. Do not add hidden text or hidden instructions.

Do not put security wording back on a public page until a lawyer has approved it. The public contact email is aron.amos@ironadamant.com. Do not switch the displayed address back to info@. Do not name which AI coding agents Aron uses to build, apart from a tool's own documented hooks (Mem-Harness documents Claude Code hooks). privacy.html is the short note Aron set on 15 November 2026: forms go to Aron via Formspree, used only to reply, not sold or shared, deletion via aron.amos@ironadamant.com, analytics if enabled are cookie-free and aggregate. Do not expand it into a lawyer-reviewed policy. Aron has an ABN. Do not add an ABN line until he confirms the business-name registration for the footer. Keep the Interpres description neutral. Do not add a hearing line. The Cloudflare Web Analytics snippet in the footer is live with Aron's real site token. Do not change or invent a token.

`bash scripts/copy-gates.sh` checks public copy. It does not scan this file, because this file lists the banned words. Do not add this file to that script, and do not delete rules from this file to make the script pass.

## Commands

```bash
python -m http.server 8000   # local static server

node build.js                # patch version + full rebuild
node build.js minor          # minor bump + rebuild
node build.js major          # major bump + rebuild
node build.js 1.2.3          # set explicit version
node build.js --css-only     # full rebuild, no manifest version bump

bash scripts/copy-gates.sh   # public-copy gates
bash scripts/verify-card.sh  # card page
```

No lint or test tooling.

## Build Pipeline (`build.js`)

1. Concatenates `css/base.css` + `layout.css` + `components.css` + `accessibility.css` into **`css/bundle.css`** (what pages load).
2. Injects `css/critical.css` at `<!-- CRITICAL_CSS -->` (page-specific blocks via `/* page:filename.html */`).
3. Injects `partials/header.html` / `partials/footer.html` between `INJECT_*` / `END_INJECT_*` markers; marks active nav.
4. Renders work cards from **`data/work.json`** into featured / work list / products markers.
5. Bumps `manifest.json` version + timestamp (skipped by `--css-only`). The manifest description is set in this script and overwrites `manifest.json` on a full build.
6. Content-hash cache busting on every build: `?v=<hash>` on local CSS/JS, and `CACHE_VERSION` in `sw.js` = version + hash of the precached assets (the SW serves them cache-first, so this must change whenever they do).
7. Writes `sitemap.xml`; `lastmod` is each page's last git commit date (today if uncommitted). The live Auspex URL is included with a fixed lastmod because that page is not a file in this repo.

A rebuild with no source edits produces no diff. The deploy workflow relies on this: it runs `node build.js --css-only` and fails if anything changes.

**Edit sources, not generated regions:** never hand-edit injected header/footer/work blocks or the inlined critical `<style>`. Change partials, `critical.css`, or `data/work.json` and re-run the build.

## Architecture

### Pages
- `index.html`: hero (the tools), featured tool cards, then web app testing and accessibility checks, how paid testing works, the ownership guardrail, prices (`#prices`), case studies (DOER and Atlas Workshop), products, about. JSON-LD stays Person, with no telephone, and the email is aron.amos@ironadamant.com.
- `work.html`: full portfolio plus category filters (`js/work-filters.js`), including a Testing filter. Mem-Harness, Libellus, Relatum, CoordinationHub and Sigillum lead. Auspex and Chisel are the testing tools. A note points to the DOER case study. A second note links to the Atlas Workshop public-site notes. Do not state a tool count. Do not call CoordinationHub Pure Python.
- `case-studies.html`: list of both pieces. Each card uses the existing title, the existing one-line summary, and a link to that page. In the nav.
- `case-study.html`: approved DOER case study. Kept at this URL. Use the approved copy only.
- `atlas-workshop.html`: approved Atlas Workshop public-site notes. Kept at this URL. Use the approved heading and two paragraphs only. No quote, no findings list, and no claim that fixes were implemented.
- `contact.html`: email first (aron.amos@ironadamant.com), then the free first look form at `#free-first-look` (link, email, and a required "This is my website or app, and I'm happy for you to look at it." tick that is sent with the request as the written go-ahead; hidden subject "Free first look", honeypot kept). Both forms link to privacy.html. The sent message reads "Thanks, it's with me. I'll reply by email.", then the full Formspree form for other enquiries (`js/contact-form.js`). Same ownership guardrail as the homepage. No reply-time promise.
- `checklist.html`: public checklist, Common holes in AI-built apps. In the nav. No email capture.
- `sample-report.html`: illustrative Example App report. Linked from the homepage and the contact page. Not in the nav.
- `privacy.html`: short privacy note. Footer link on every page. Not in the nav.
- `llms.txt`: factual summary of the same offer as the homepage, in the llmstxt.org shape.
- `projects.html` / `apps.html`: SEO redirect stubs to `work.html`.
- `small-business.html`: noindex redirect stub to the homepage. Kept for old links. Not in the nav or the sitemap.
- `404.html`: root-absolute assets (GitHub Pages catch-all). Nav and footer are hardcoded, not injected. Mirror the main nav, and include the privacy link in the footer.
- `card/index.html`: digital business card (`noindex`). Standalone, no site nav. `build.js` does not process it. Update `card/aron-amos.vcf` with the same note, and do not add a TEL line.
- Auspex lives at `https://ironadamant.com/auspex/` and is not generated by this repo. Do not add an `auspex/` directory here. Link it from Work and keep the fixed-date sitemap entry.

There is no terms page. Do not add one until a lawyer has reviewed the text. Do not expand privacy.html beyond the short note.

### Work content
- Single source: `data/work.json` (`type`: `oss` | `product` | `app`, `category`, `featuredIds` on root). `app` is a browser web app, not open source and not a commercial product.
- HTML is **static after build** (crawlable without JS).

### CSS
- Sources: `base`, `layout`, `components`, `accessibility`, `critical`.
- Browser loads **`css/bundle.css` only** (plus critical inline).
- Do not reintroduce `@import` waterfalls for production pages.

### JS
- `navigation.js`: mobile nav and focus trap
- `work-filters.js`: filter `.work-item[data-category]`
- `image-modal.js`: native `<dialog>` lightbox
- `contact-form.js`: validation and Formspree
- `main.js`: init orchestration
- `sw-register.js` + `sw.js`: slim PWA shell

### Icons
Self-hosted sprite `images/icons.svg`. Markup:
`<svg class="icon" aria-hidden="true"><use href="/images/icons.svg#github"/></svg>`

### Nav
Home | Work | Case studies | Checklist | Contact, via `partials/header.html` (desktop and mobile). The Case studies item points at `case-studies.html`. `case-study.html` and `atlas-workshop.html` mark that nav item active. Checklist points at `checklist.html`. `404.html` is hardcoded with root-absolute hrefs. The card page stays out of the nav. Example report and Privacy are footer links, not nav items.

## Deploy

`.github/workflows/deploy.yml` copies an **allowlist** (HTML shell, `card/`, `css/`, `js/`, `images/`, `sw.js`, manifest, CNAME, robots, sitemap). Do not rely on a denylist for secrets or tooling. A new HTML page must be registered in the file itself, `PRIMARY_HTML`, `navKeyFor` if it is in the nav, the sitemap list, `PRECACHE` in `sw.js`, and the deploy allowlist. A file missing from the allowlist is silently skipped.

## Repo hygiene

Local AI tooling (`trammel.db`, `.stele*`, `.chisel/`, `wiki-local/`, and similar) must never be committed. `CNAME`, `robots.txt`, and `sitemap.xml` are deployment-critical.
