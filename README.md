# Titas Garai — Interactive Portfolio

A responsive personal portfolio with a warm, easy-on-the-eyes palette. It introduces Titas, his BCA and IIT Madras Data Science studies, full-stack and AI work, projects, skills, education, internship, achievements, and competitive-programming practice. Project filters, coursework details, and gentle reveal transitions keep it interactive without making the page noisy.

## Portfolio content

The page reads profile, project, skill, education, experience, certification, achievement, and programming-practice details from [`data/portfolio.json`](data/portfolio.json). Unknown contact details, handles, and credentials are left empty rather than displayed as TODO placeholders.

## Edit project tiles without code

Open [`admin.html`](admin.html) (or choose **Project Editor** in the portfolio footer) to add, edit, feature, or remove project cards with a form. Draft edits are saved in that browser only; use **Download JSON** to export the updated portfolio, then upload it as `data/portfolio.json` in the GitHub web interface to publish. The editor intentionally has no login or GitHub token because this static site has no secure server-side write path.

## Run locally

Serve this directory over HTTP (the page fetches its JSON data at runtime):

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Publish with GitHub Pages

Before the first deployment, make the repository public and set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Then run the workflow from the Actions tab or push to `main`. The site URL will be `https://titasgarai.github.io/my-portfolio/`.
