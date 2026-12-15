const profilePath = new URL("./data/portfolio.json", window.location.href);
const grid = document.querySelector("#project-grid");
const emptyState = document.querySelector("#empty-state");
const filterButtons = [...document.querySelectorAll(".filter")];

const categoryFor = (project) => {
  const tech = project.technologies.map((value) => value.toLowerCase());
  if (tech.some((value) => /ai|gemini|rag|agent|mcp|a2a|embedding|ocr/.test(value))) return "ai";
  if (tech.some((value) => /leaflet|chart|map|data/.test(value))) return "data";
  return "web";
};

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

const safeUrl = (value) => {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

function renderProjects(projects, category = "all") {
  const visible = projects.filter((project) => category === "all" || categoryFor(project) === category);
  grid.innerHTML = visible.map((project, index) => {
    const repoUrl = safeUrl(project.url);
    const demoUrl = safeUrl(project.demoUrl);
    const links = [
      repoUrl ? `<a href="${escapeHtml(repoUrl)}" target="_blank" rel="noreferrer">SOURCE ↗</a>` : "",
      demoUrl ? `<a href="${escapeHtml(demoUrl)}" target="_blank" rel="noreferrer">LIVE ↗</a>` : "",
    ].filter(Boolean).join("");
    const technologies = project.technologies.map((technology) =>
      `<span class="project-card__tag">${escapeHtml(technology)}</span>`).join("");
    return `<article class="project-card" style="animation-delay:${index * 65}ms">
      <div class="project-card__top"><span class="project-card__index">PROJECT / ${String(index + 1).padStart(2, "0")}</span><span>${categoryFor(project).toUpperCase()}</span></div>
      <h3 class="project-card__title">${escapeHtml(project.name)}</h3>
      <p class="project-card__description">${escapeHtml(project.description)}</p>
      <div class="project-card__bottom"><div class="project-card__tags">${technologies}</div><div class="project-card__links">${links}</div></div>
    </article>`;
  }).join("");
  emptyState.hidden = visible.length > 0;
  document.querySelector("#project-count").textContent = `PROJECT INDEX / ${String(visible.length).padStart(2, "0")}`;
  document.querySelectorAll(".filter span").forEach((counter) => {
    const filter = counter.parentElement.dataset.filter;
    const count = filter === "all" ? projects.length : projects.filter((project) => categoryFor(project) === filter).length;
    counter.textContent = String(count).padStart(2, "0");
  });
}

function bindProfile(profile) {
  document.querySelectorAll("[data-profile]").forEach((element) => {
    const key = element.dataset.profile;
    if (profile[key]) element.textContent = key === "location" ? String(profile[key]).toUpperCase() : profile[key];
  });
  document.querySelector("#skill-list").innerHTML = profile.skills
    .map((skill) => `<span class="skill-chip">${escapeHtml(skill)}</span>`).join("");
  document.querySelector("#social-links").innerHTML = profile.socials.map((social) => {
    const url = safeUrl(social.url);
    if (!url) return "";
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer"><span>${escapeHtml(social.label)}</span><span aria-hidden="true">↗</span></a>`;
  }).join("");
}

function setupNavigation() {
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    links.classList.toggle("is-open", !isOpen);
  });
  links.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", "false");
    links.classList.remove("is-open");
  }));
}

function setupParticles() {
  const canvas = document.querySelector("#particle-field");
  const context = canvas.getContext("2d");
  const countLabel = document.querySelector("#particle-count");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let particles = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let pointer = { x: -1000, y: -1000 };

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.max(100, Math.min(230, Math.round(width * height / 1050)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      length: Math.random() > .83 ? 5 : 2,
      opacity: .12 + Math.random() * .72,
      phase: Math.random() * Math.PI * 2,
      speed: .12 + Math.random() * .35,
    }));
    countLabel.textContent = String(count).padStart(3, "0");
    draw();
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const time = frame * .012;
    for (const point of particles) {
      const drift = reducedMotion ? 0 : Math.sin(time + point.phase) * 4;
      const dx = point.x - pointer.x;
      const dy = point.y - pointer.y;
      const distance = Math.hypot(dx, dy);
      const nudge = distance < 75 ? (75 - distance) / 75 * 8 : 0;
      const x = point.x + drift + (distance ? dx / distance * nudge : 0);
      const y = point.y + (reducedMotion ? 0 : Math.cos(time * point.speed + point.phase) * 3) + (distance ? dy / distance * nudge : 0);
      context.globalAlpha = point.opacity;
      context.fillStyle = point.opacity > .69 ? "#ffffff" : point.opacity > .4 ? "#bababa" : "#858484";
      context.fillRect(x, y, point.length, point.length === 2 ? 2 : 1);
    }
    context.globalAlpha = 1;
    if (!reducedMotion) {
      frame += 1;
      requestAnimationFrame(draw);
    }
  }

  canvas.addEventListener("pointermove", (event) => {
    const bounds = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  });
  canvas.addEventListener("pointerleave", () => { pointer = { x: -1000, y: -1000 }; });
  window.addEventListener("resize", resize);
  resize();
}

function setupReveal() {
  const targets = document.querySelectorAll(".work-heading, .filters, .project-card, .manifesto__intro, .manifesto-row, .toolkit__layout, .contact__body");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    targets.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries, instance) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        instance.unobserve(entry.target);
      }
    });
  }, { threshold: .12 });
  targets.forEach((element) => {
    element.dataset.reveal = "";
    observer.observe(element);
  });
}

function setupClock() {
  const display = document.querySelector("#local-time");
  const update = () => {
    const time = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(new Date());
    display.textContent = `LOCAL TIME — ${time}`;
  };
  update();
  window.setInterval(update, 60_000);
}

async function init() {
  setupNavigation();
  setupParticles();
  setupClock();
  document.querySelector("#year").textContent = String(new Date().getFullYear());
  try {
    const response = await fetch(profilePath);
    if (!response.ok) throw new Error(`Portfolio data request failed: ${response.status}`);
    const portfolio = await response.json();
    if (!portfolio.profile || !Array.isArray(portfolio.projects) || !Array.isArray(portfolio.skills) || !Array.isArray(portfolio.socials)) {
      throw new Error("Portfolio data has an invalid shape");
    }
    bindProfile({ ...portfolio.profile, skills: portfolio.skills, socials: portfolio.socials });
    renderProjects(portfolio.projects);
    filterButtons.forEach((button) => button.addEventListener("click", () => {
      filterButtons.forEach((filter) => {
        const active = filter === button;
        filter.classList.toggle("is-active", active);
        filter.setAttribute("aria-pressed", String(active));
      });
      renderProjects(portfolio.projects, button.dataset.filter);
      setupReveal();
    }));
    setupReveal();
  } catch (error) {
    console.error(error);
    document.querySelector("#site-error").hidden = false;
  }
}

init();
