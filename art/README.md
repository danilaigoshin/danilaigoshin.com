# Social image sources

These HTML boards export images at the sizes used for link previews and social profiles.
The portfolio preview uses the same local font, portrait, and film projector as the homepage.
The résumé previews pair each role with the typewriter from the download link.
The projector and typewriter were created with built-in ImageGen. Their prompts are in
`generated/portfolio-2026-12-12/projector.txt` and `generated/portfolio-2026-12-12/typewriter.txt`.
Both illustrations live in `public/` at 1536 and 768 pixels wide.

The November 2026 masters and prompts for the other boards are in
`generated/product-engineer-2026-11-26/`.
The LinkedIn headline and About text are in `linkedin-profile.txt`.
Rebuilding the boards uses the local assets and needs no image generation service.

- `app-icon.html` renders `public/favicon.svg` into the 180x180 `public/apple-touch-icon.png`. Run `scripts/build-assets.sh --icon-only` to rebuild just the icon.
- `og-image.html` produces `public/og-image-v2.png` and its identical `public/og-image.png` alias at 2400x1260.
- `og-cv.html` produces `public/og-cv-v2.png` and its identical `public/og-cv.png` alias at 2400x1260.
- `og-cv-full-stack.html` produces `public/og-cv-full-stack.png` at 2400x1260.
- `og-smartway.html` combines the generated artwork with the original dashboard screenshot in `public/smartway.webp` and produces `public/og-smartway.png` at 2400x1260.
- `linkedin-banner.html` produces a lossless `public/linkedin-banner.png` at 3168x792.
- The build resizes the light and dark X masters proportionally to `public/x-banner.png` and `public/x-banner-dark.png` at 1500x500.

The LinkedIn board takes a centered 4:1 crop of the master. The brand mark,
role, headline, and domain fit inside that crop, and the lower-left quarter
stays clear for the profile avatar.

Preview changes at both the full size and a small featured-link thumbnail size.
Check the role on each résumé preview. The 70% rendering result applies to threads with 1,000+ messages.

Run `scripts/build-assets.sh` from the repository root to rebuild these images and both resume PDFs. Use `scripts/build-assets.sh --resumes-only` to rebuild only the Product Engineer and Full-stack editions, or `--social-only` to rebuild only the social images.
