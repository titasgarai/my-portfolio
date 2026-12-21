<p align="center">
  <img src="./readme-banner.svg" alt="Titas Garai — portfolio" width="100%">
</p>

<p align="center">
  <a href="https://titasgarai.github.io/my-portfolio/">Open the portfolio</a> ·
  <a href="https://titasgarai.github.io/my-portfolio/resume.pdf">Download resume</a> ·
  <a href="https://github.com/titasgarai/my-portfolio#explore">Explore this project</a>
</p>

<p align="center">
  A warm, interactive portfolio about the work, learning, and curiosity behind each project.
</p>

## Explore

| [Portfolio](https://titasgarai.github.io/my-portfolio/) | [Projects](https://titasgarai.github.io/my-portfolio/#projects) | [About](https://titasgarai.github.io/my-portfolio/#about) | [Journey](https://titasgarai.github.io/my-portfolio/#journey) | [Contact](https://titasgarai.github.io/my-portfolio/#contact) |
|:--:|:--:|:--:|:--:|:--:|

<details>
  <summary><strong>What can I explore?</strong></summary>
  <br>
  Browse selected projects, filter them by area, open coursework details, and follow the education and experience timeline. The page reveals sections as you scroll, the project grid animates between filters, and cards respond to the pointer, while everything stays readable and keyboard friendly.
</details>

<details>
  <summary><strong>What's inside the portfolio?</strong></summary>
  <br>
  The page is built with plain HTML, CSS, and JavaScript, with no framework and no build step. Profile and project content is loaded from <a href="./data/portfolio.json">the portfolio data file</a>. Typography pairs a system sans with a self-hosted display serif (<code>assets/fonts/</code>). The layout adapts to mobile screens, and every animation is switched off under <code>prefers-reduced-motion</code>.
</details>

<details>
  <summary><strong>Run it locally</strong></summary>
  <br>

  ```bash
  python3 -m http.server 8000
  ```

  Then open <a href="http://localhost:8000">localhost:8000</a>.
</details>

## Explore this project

The site is published with GitHub Pages and deploys from `main`. The portfolio data is kept separate from the page structure, making it straightforward to update the public profile and project details.
