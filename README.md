# Bhoomi Blueprint

A responsive Python web app for an early land-to-home concept. Flask serves the site and calculates areas, rough material quantities, and preliminary cost ranges. The browser draws the simple room layout. Uploaded photos stay in the visitor's browser and are not sent to Flask.

## Features

- Optional land-photo preview (the photo is not analyzed for dimensions).
- Plot and house dimensions in metres, with area in square metres and square feet.
- Concept room-grid drawing based on comma-separated room names.
- Rough material quantities and editable material rates/factors.
- Editable all-in construction rate and a broad planning range.
- Downloadable SVG floor-plan sketch.
- Mobile-responsive layout and basic search metadata.

## Run locally

Install Python, open a terminal in this folder, then run:

```text
python -m venv .venv
```

Activate the environment (`.venv\\Scripts\\Activate.ps1` on Windows PowerShell), install packages, and start the site:

```text
pip install -r requirements.txt
python app.py
```

Open `http://localhost:7860` in a browser.

## Publish it

The included `render.yaml` gives a deployment setup for Render. Create a repository containing this folder, then connect that repository to Render and create a Web Service from the Blueprint file. The host will provide a public URL. A custom domain is optional and may cost money.

To help Google discover it after it is public:

1. Verify the public site URL in Google Search Console.
2. Use URL Inspection to request indexing. Add a sitemap once you know the final public URL.
3. Allow time for Google to crawl and decide whether to show the site. Submission does not guarantee indexing or a particular search position.

Google needs the final public URL before a sitemap can be written with the correct address. Even after indexing, a search for the name may not place the site at the top of results.

## Important limitations

- A normal ground-level photo has no reliable scale. Enter dimensions from a survey or verified measurement.
- Room boxes are equal-grid concept sketches, not architectural plans. They do not include structural, electrical, plumbing, ventilation, accessibility, zoning, or permit requirements.
- Material factors and example rates are editable placeholders. Replace them with locally checked estimates; actual quantities require a project-specific bill of quantities from a qualified professional.
- The site is an educational planning prototype, not a construction estimate or professional design service.
