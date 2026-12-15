# Titas Garai — Interactive Portfolio

A responsive, data-driven portfolio with a midnight observatory visual system: a custom animated particle field, project filters, expandable field notes, reveal-on-scroll transitions, and reduced-motion support. Built as a lightweight static site with HTML, CSS, and vanilla JavaScript.

## Portfolio content

The profile, skills, social links, and project cards are bound from [`data/portfolio.json`](data/portfolio.json). The profile copy is marked as a draft pending Titas's review. Education, work experience, and contact details are intentionally omitted until confirmed.

## Run locally

Serve this directory over HTTP (the page fetches its JSON data at runtime):

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Publish with GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the repository root on every push to `main`. Enable **Settings → Pages → Build and deployment → GitHub Actions** once for the repository. The site URL will be `https://titasgarai.github.io/my-portfolio/`.
