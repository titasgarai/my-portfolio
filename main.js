const profilePath = new URL("./data/portfolio.json", window.location.href);
const draftStorageKey = "titas-portfolio-project-draft-v1";
const grid = document.querySelector("#project-grid");
const emptyState = document.querySelector("#empty-state");
const filterButtons = [...document.querySelectorAll(".filter")];

const skillLabels = {
  programmingLanguages: "Programming languages",
  frontendAndVisualization: "Frontend & visualization",
  backendAndDatabases: "Backend & databases",
  aiAndData: "AI & data",
  toolsAndDeployment: "Tools & deployment",
};

const socialLabels = {
  github: "GitHub",
  linkedin: "LinkedIn",
  leetcode: "LeetCode",
  geeksforgeeks: "GeeksforGeeks",
  hackerrank: "HackerRank",
  unstop: "Unstop",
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

function projectCategory(project) {
  const category = project.category.toLowerCase();
  if (/\bai\b|agent|rag|retrieval/.test(category)) return "ai";
  if (/geo|data|map|3d/.test(category)) return "data";
  return "web";
}

function renderProjects(projects, selected = "all") {
  const visible = projects
    .filter((project) => selected === "all" || projectCategory(project) === selected)
    .sort((left, right) => Number(Boolean(right.featured)) - Number(Boolean(left.featured)));
  grid.innerHTML = visible.map((project, index) => {
    const sourceUrl = safeUrl(project.githubUrl);
    const liveUrl = safeUrl(project.liveUrl);
    const links = [
      sourceUrl ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer">SOURCE <span aria-hidden="true">↗</span></a>` : "",
      liveUrl ? `<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noreferrer">LIVE <span aria-hidden="true">↗</span></a>` : "",
    ].filter(Boolean).join("");
    const highlights = project.highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("");
    const technologies = project.techStack.map((technology) =>
      `<span class="project-tag">${escapeHtml(technology)}</span>`).join("");
    return `<article class="project-card" style="--card-index:${index}">
      <div class="project-card__top">
        <span class="project-index">PROJECT ${String(index + 1).padStart(2, "0")}</span>
        <span class="project-status">${escapeHtml(project.status)}</span>
      </div>
      <p class="project-event">${escapeHtml(project.event)}</p>
      <h3>${escapeHtml(project.title)}</h3>
      <p class="project-summary">${escapeHtml(project.summary)}</p>
      <ul class="project-highlights">${highlights}</ul>
      <div class="project-card__bottom">
        <div class="project-tags">${technologies}</div>
        ${links ? `<div class="project-links">${links}</div>` : ""}
      </div>
    </article>`;
  }).join("");
  emptyState.hidden = visible.length > 0;
  document.querySelector("#project-count").textContent = `${String(visible.length).padStart(2, "0")} BUILDS`;
  document.querySelectorAll(".filter span").forEach((counter) => {
    const filter = counter.parentElement.dataset.filter;
    const count = filter === "all" ? projects.length : projects.filter((project) => projectCategory(project) === filter).length;
    counter.textContent = String(count).padStart(2, "0");
  });
  setupReveal();
}

function renderHighlights(highlights) {
  document.querySelector("#hero-highlights").innerHTML = highlights.map((item, index) =>
    `<div class="highlight"><span class="highlight__number">0${index + 1}</span><div><span class="highlight__label">${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></div></div>`,
  ).join("");
}

function renderFocusAreas(areas) {
  document.querySelector("#focus-areas").innerHTML = areas.map((area, index) =>
    `<div class="focus-item"><span>0${index + 1}</span><p>${escapeHtml(area)}</p><i aria-hidden="true">↗</i></div>`,
  ).join("");
}

function renderSkills(skills) {
  document.querySelector("#skill-groups").innerHTML = Object.entries(skills).map(([key, values], index) =>
    `<section class="skill-group">
      <h3><span>0${index + 1}</span>${escapeHtml(skillLabels[key] || key)}</h3>
      <div class="skill-chips">${values.map((skill) => `<span>${escapeHtml(skill)}</span>`).join("")}</div>
    </section>`,
  ).join("");
}

function renderEducation(items) {
  document.querySelector("#education-list").innerHTML = items.map((item) =>
    `<article class="timeline-item">
      <span class="timeline-dot" aria-hidden="true"></span>
      <p class="timeline-status">${escapeHtml(item.status)}</p>
      <h4>${escapeHtml(item.degree)}</h4>
      <p class="timeline-org">${escapeHtml(item.institution)}</p>
      ${item.coursework.length ? `<details class="coursework"><summary>COURSEWORK <span aria-hidden="true">＋</span></summary><ul>${item.coursework.map((course) => `<li>${escapeHtml(course)}</li>`).join("")}</ul></details>` : ""}
    </article>`,
  ).join("");
}

function renderExperience(items) {
  document.querySelector("#experience-list").innerHTML = items.map((item) =>
    `<article class="timeline-item">
      <span class="timeline-dot" aria-hidden="true"></span>
      <p class="timeline-status">${escapeHtml(item.duration)} · ${escapeHtml(item.location)}</p>
      <h4>${escapeHtml(item.role)}</h4>
      <p class="timeline-org">${escapeHtml(item.organization)}</p>
      <p class="timeline-summary">${escapeHtml(item.summary)}</p>
      <ul class="timeline-highlights">${item.highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("")}</ul>
    </article>`,
  ).join("");
}

function renderRecognition(achievements, certifications) {
  document.querySelector("#achievement-list").innerHTML = achievements.map((item) =>
    `<article class="recognition-item">
      <span class="recognition-year">${escapeHtml(item.year)}</span>
      <div><h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.role)}</p></div>
    </article>`,
  ).join("");
  document.querySelector("#certification-list").innerHTML = certifications.map((item) =>
    `<article class="recognition-item">
      <span class="recognition-year">${escapeHtml(item.year || "PROGRAM")}</span>
      <div><h4>${escapeHtml(item.title)}</h4><p>${[item.issuer, item.details].filter(Boolean).map(escapeHtml).join(" · ")}</p></div>
    </article>`,
  ).join("");
}

function renderCompetitiveProgramming(data) {
  document.querySelector("#coding-languages").innerHTML = data.primaryLanguages
    .map((language) => `<span>${escapeHtml(language)}</span>`).join("");
  document.querySelector("#coding-platforms").innerHTML = data.platforms
    .map((platform) => `<span>${escapeHtml(platform)}</span>`).join("");
  document.querySelector("#coding-milestones").innerHTML = data.milestones
    .map((milestone) => `<p><span aria-hidden="true">↗</span>${escapeHtml(milestone)}</p>`).join("");
}

function renderSocials(socials, footer) {
  const links = Object.entries(socials).filter(([, value]) => safeUrl(value));
  document.querySelector("#social-links").innerHTML = links.map(([key, value]) => {
    const url = safeUrl(value);
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer"><span>${escapeHtml(socialLabels[key] || key)}</span><span aria-hidden="true">↗</span></a>`;
  }).join("");
  if (footer?.copyright) document.querySelector("#copyright").textContent = footer.copyright;
}

function bindPortfolio(data) {
  const { profile, hero, about } = data;
  document.querySelectorAll("[data-profile]").forEach((element) => {
    const value = profile[element.dataset.profile];
    if (value) element.textContent = value;
  });
  document.querySelector("#hero-greeting").textContent = hero.greeting;
  document.querySelector("#hero-tagline").textContent = hero.tagline;
  document.querySelector("#hero-subtagline").textContent = hero.subtagline;
  document.querySelector("#profile-avatar").src = profile.avatarUrl;
  document.querySelector("#about-summary").textContent = about.summary;
  document.querySelector("#spoken-languages").textContent = about.languagesSpoken.join(" · ");

  document.title = data.meta.siteTitle;
  document.querySelector('meta[name="description"]').content = data.meta.siteDescription;
  renderHighlights(hero.highlights);
  renderFocusAreas(about.focusAreas);
  renderProjects(data.projects);
  renderSkills(data.skills);
  renderEducation(data.education);
  renderExperience(data.experience);
  renderRecognition(data.hackathonsAndAchievements, data.certifications);
  renderCompetitiveProgramming(data.competitiveProgramming);
  renderSocials(profile.socials, data.footer);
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
  if (!canvas) return;
  const context = canvas.getContext("2d");
  if (!context) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let particles = [];
  let width = 0;
  let height = 0;
  let frame = 0;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.max(70, Math.min(150, Math.round(width * height / 1800)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      opacity: .18 + Math.random() * .52,
      phase: Math.random() * Math.PI * 2,
      size: Math.random() > .84 ? 3 : 1.5,
    }));
    draw();
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const time = frame * .008;
    for (const point of particles) {
      const drift = reducedMotion ? 0 : Math.sin(time + point.phase) * 3;
      context.globalAlpha = point.opacity;
      context.fillStyle = point.opacity > .52 ? "#a9664a" : "#7b8068";
      context.fillRect(point.x + drift, point.y + (reducedMotion ? 0 : Math.cos(time + point.phase) * 2), point.size, point.size);
    }
    context.globalAlpha = 1;
    if (!reducedMotion) {
      frame += 1;
      requestAnimationFrame(draw);
    }
  }

  window.addEventListener("resize", resize);
  resize();
}

function setupReveal() {
  const targets = document.querySelectorAll(".focus-item, .project-card, .skill-group, .timeline-item, .recognition-item, .coding-panel");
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

function setupFilters(projects) {
  filterButtons.forEach((button) => button.addEventListener("click", () => {
    filterButtons.forEach((filter) => {
      const active = filter === button;
      filter.classList.toggle("is-active", active);
      filter.setAttribute("aria-pressed", String(active));
    });
    renderProjects(projects, button.dataset.filter);
  }));
}

async function init() {
  setupNavigation();
  setupParticles();
  setupClock();
  try {
    const response = await fetch(profilePath);
    if (!response.ok) throw new Error(`Portfolio data request failed: ${response.status}`);
    const data = await response.json();
    const required = ["meta", "profile", "hero", "about", "skills", "projects", "education", "experience", "certifications", "hackathonsAndAchievements", "competitiveProgramming"];
    if (required.some((key) => data[key] == null) || !Array.isArray(data.projects)) {
      throw new Error("Portfolio data has an invalid shape");
    }
    try {
      const savedDraft = window.localStorage.getItem(draftStorageKey);
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        if (Array.isArray(draft.projects) && draft.projects.every((project) =>
          project.id && project.title && project.category && project.summary &&
          Array.isArray(project.techStack) && Array.isArray(project.highlights))) {
          data.projects = draft.projects;
        }
      }
    } catch (error) {
      console.warn("Could not read the local portfolio draft; showing published content.", error);
    }
    bindPortfolio(data);
    setupFilters(data.projects);
    setupReveal();
  } catch (error) {
    console.error(error);
    document.querySelector("#site-error").hidden = false;
  }
}

init();
