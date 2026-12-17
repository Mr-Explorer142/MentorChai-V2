# Hero image credits

`hero-student.webp` — homepage hero cutout (720×888, WebP with alpha).

- Source: user-provided `hero-student.jpg` (3456×5184, black background),
  added to `src/assets/` for this purpose; the processed WebP replaces it.
- Processing (local, one-off):
  - Background removed with rembg (u2net) against the black matte.
  - Cropped to a waist-up bust (top 70% of the subject).
  - Purple clothing hue-shifted to teal (median hue 248° → 179°) to match
    the MentorChai primary/accent theme; skin, hair and laptop untouched.
  - Resized to 720px wide, saved as WebP (quality 84).
- Note: brand marks visible in the photo (cap, hoodie text, laptop) are
  part of the source image and were left as-is.
