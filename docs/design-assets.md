# Discovery Lab artwork

The library combines a graph-paper background, teal controls and pastel navigation illustrations.

## Artwork

Built-in image generation was used for these two production illustrations. No
API key or paid API fallback was used. Both are stylized navigation pictures,
not astronomical photographs or a scientific simulation.

- `app/assets/airy/space.png`: pale lavender/blue illustration of orange and blue
  stars and a small ringed planet, for the existing Space category.
- `app/assets/airy/galaxies.png`: two pastel spiral galaxies sweeping towards one
  another, for the existing galaxy encounter activity (`collision`).
- `app/assets/airy/galaxy-growth.svg`: code-native adaptation of the existing
  `galaxy` symbol in `app/assets/art.svg`, with stronger pastel colors against
  mint; used for `galaxybirth` and the Galaxies collection. Original activity art
  is unchanged.
- `app/assets/club-mark.svg`: code-native flask mark, with teal liquid and golden
  bubbles, adapted to the approved lab mockup. The microscope is a small inline
  SVG in `app/index.html`; grid and ruler ticks are CSS. `app/club.css` implements
  the live gallery; artwork contains no UI text.

- `app/experiences/bubble-level/card.svg`: pastel code-native level with a green
  vial and air bubble, for the saved bubble-level question and its How things
  work category. The workshop uses a larger inline SVG cutaway of the same tool.

Approved layout/branding mockup (preview only; not deployed as a screenshot):

Original illustration style reference: the earlier Airy Arches concept image at

Shared production prompt:

> Create one production illustration asset for the approved Airy Arches design
> of Little Explorer Club, matching the reference's simple light editorial
> illustration style. The reference is only a style reference, not a screenshot
> to copy. Portrait 900x1200 rectangular artwork, very pale pastel background to
> all edges, behind live HTML in an arched card. No text, labels, buttons, frame,
> arches or logo. Beautiful simple painterly shapes, very subtle soft texture,
> large clear silhouettes, airy and bright. No realistic textures, dense scenery,
> heavy fantasy art, people, dogs, dark space background or room. Subjects in the
> central 75%, leaving room at bottom for a live title panel.

Space subject:

> One large orange star and one large blue star, a few little pale stars and dots,
> plus a small softly drawn ringed planet. Friendly stylized astronomy symbols,
> not photographs. Lavender and very pale blue background, gentle light, simple
> confident forms and a small amount of subtle texture.

Galaxy encounter subject:

> Two stylized spiral galaxies, one coral/apricot and one blue/lilac, with curved
> arms sweeping gently towards each other and a few little stars and dots. A
> simple child-friendly picture of galaxies dancing. Pale sky-blue and lavender
> background, light painterly spirals and quiet pale space; no busy cosmic
> photograph or fiery explosion.

The unused butterfly illustration and dense room artwork from earlier concepts
remain outside `app/` and are not published.
