# Valet Overdrive — Summative Assessment 1 Presentation

Interactive HTML presentation rebuilt to match the design DNA of the reference
[Sheep Grazing Scene Editor](https://recent.design/i/w2vz8gw-sheep-grazing-scene-editor)
(recent.design/i/w2vz8gw-sheep-grazing-scene-editor): a warm pastoral 3D scene editor aesthetic
applied to a game showcase deck.

## Structure

```
valet-presentation/
├── index.html        # 6-slide deck + navigation
├── css/style.css     # Design DNA tokens (measured palette, Lora + Instrument Sans)
├── js/main.js        # Navigation + Three.js interactive 3D car-lot background
├── vercel.json       # Vercel static deployment config
├── .gitignore
└── README.md
```

## Design DNA

All colors were measured from the reference image using k-means clustering (see
`valet/design-dna.json` and `valet/sheep-measurement.json`):

| Token | Hex | Role |
|-------|-----|------|
| `--bg` | `#ffffff` | Background |
| `--surface-card` | `#eae2d5` | Card surfaces |
| `--accent` | `#80a83f` | CTA emphasis / selected state |
| `--text` | `#446f2a` | Primary text |
| `--border-light` | `#e8e3d8` | Hairline borders |

## Local development

Open `index.html` in a browser. The Three.js CDN loads over HTTPS so it works both
locally and when deployed.

For a local server (recommended to test WebGL as it would run on Vercel):

```bash
cd /Volumes/A/Projects/valet-presentation
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy to Vercel

1. **Create a GitHub repo** (e.g. `valet-overdrive-presentation`) and push this folder:

```bash
cd /Volumes/A/Projects/valet-presentation
git init
git add .
git commit -m "Initial presentation build"
git remote add origin https://github.com/pringles344/valet-overdrive-presentation.git
git branch -M main
git push -u origin main
```

2. **Connect to Vercel:**
   - Go to https://vercel.com/dashboard → "Add New" → "Project"
   - Import the `valet-overdrive-presentation` repo
   - Framework preset: "Other" (static site)
   - Build command: none / Output directory: `.` (root)
   - Deploy

3. **Result:** Your presentation is live at `https://valet-overdrive-presentation.vercel.app` (or your chosen domain), served over HTTPS — Three.js and all animations will work without `file://` restrictions.

## Controls

- `→` / `←` / `Space` — navigate slides
- Prev/Next buttons — bottom right
- Click a car in the 3D background → select it → toggle its state via the floating toolbar (Parked / Driving / Retrieving / Waiting)
