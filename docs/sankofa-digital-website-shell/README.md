# Sankofa Digital Website Shell

A lightweight, framework-free official website starting point based on the supplied visual concepts.

## Run locally

1. Open this folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

You can also run:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Folder structure

```text
sankofa-digital-website-shell/
├── index.html
├── README.md
├── css/
│   └── styles.css
├── js/
│   └── main.js
└── assets/
    ├── icons/
    │   └── favicon.svg
    └── images/
        ├── hero-visual.webp
        ├── heritage-visual.webp
        ├── legacy-visual.webp
        ├── logo-raster.webp
        └── supplied concept images...
```

## Before public launch

- Replace concept-project claims and statistics with verified client evidence.
- Replace the raster logo crop with the approved vector logo (`.svg`).
- Connect the contact form to a real endpoint, CRM or serverless function.
- Add legal pages: Privacy Policy, Terms, POPIA notice and cookie controls where needed.
- Optimise all original PNG references or remove them from production if no longer used.
- Add Open Graph image, analytics and Search Console verification.
- Create real About, Services, Work/Case Studies and Contact routes when content is approved.

## Design system

Core brand tokens live at the top of `css/styles.css`:

- Background: `#080909`
- Gold: `#f0a415`
- Highlight gold: `#ffc450`
- Display font: Barlow Condensed
- Body font: Inter

## Notes

The supplied reference images are used as visual source material. The website itself is rebuilt as responsive HTML/CSS/JavaScript rather than embedding a screenshot of the complete page.
