# Social image sources

Run `scripts/build-assets.sh --social-only` from the repository root to export the social images with Chrome and the local Inter variable font. The build needs no network access. Edit the HTML boards and their shared `styles.css` before rebuilding.

## LinkedIn profile

`linkedin-banner.html` lays out a 1584 × 396 cover and exports `public/linkedin-banner.png` at 3168 × 792. LinkedIn adds the profile photo separately. Leave the lower left clear, with the role and stack starting at least 36% across the cover. Check with an overlapping portrait at desktop and phone widths. The profile headline and About text are in `linkedin-profile.txt`.

## Open Graph

Each `og-*.html` board renders to a matching 2400 × 1260 PNG in `public/`. Keep the versioned URL, dimensions and image description in the page metadata in sync with its card. The four case study articles use the same image URL in their structured data.

| Page | Artwork | Illustration |
| --- | --- | --- |
| Portfolio | `og-image.html` | Film projector |
| Product Engineer résumé | `og-cv.html` | Typewriter |
| Full-stack Engineer résumé | `og-cv-full-stack.html` | Typewriter |
| Case studies | `og-cases.html` | D/I keys |
| Smart Online Institute | `og-edtech.html` | Books |
| Morizo Digital | `og-research.html` | Microscope |
| Smartway business travel | `og-smartway.html` | Airliner |
| Smartway support | `og-support.html` | Rotary phone |

The home and Product Engineer résumé pages use `og-image-v2.png` and `og-cv-v2.png`. The unversioned aliases are identical. Check small thumbnails, especially the role on each résumé, the time to first release, and the 1,000+ message qualification on the support result.

## Artwork and other exports

The built-in ImageGen tool produced the still lifes. [The five new objects and prompts](generated/linkedin-2026-12-12/prompts.json) are kept together. The original projector and typewriter live in `public/` with prompts in `generated/portfolio-2026-12-12/`. The orange stroke in `underline.svg` repeats the pen line from the intro video.

The two X covers use the November originals in `generated/product-engineer-2026-11-26/` at 1500 × 500. The icon board uses `public/favicon.svg`.

Run `scripts/build-assets.sh --icon-only` for the Apple touch icon or `scripts/build-assets.sh --resumes-only` for the résumé PDFs. Running without flags builds all assets.
