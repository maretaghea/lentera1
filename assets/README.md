# Assets

These SVG files are **hand-drawn illustrations**, not photographs of Kleteran. They were created as stand-ins because image generation was unavailable.

| File | Used for | Suggested real replacement |
|---|---|---|
| `illustration-hero.svg` | Dashboard hero banner | Wide landscape photo of the village / rice fields |
| `poster-profile.svg` | Project display poster | Actual A3/A2 poster exported to PNG/JPG |
| `village-office.svg` | Gallery card | Photo of the Kleteran village office |
| `rice-fields.svg` | Gallery card | Field photo from the study area |

To swap one in, place the file here and change the matching `src` in `index.html`:

```html
<img src="assets/your-photo.jpg" alt="Deskripsi foto" />
```

Keep the captions honest: if an image is a real field photo, remove the "ilustrasi" wording in the surrounding `<figcaption>` / gallery intro.
