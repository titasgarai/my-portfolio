const profilePath = new URL("./data/portfolio.json", window.location.href);
const grid = document.querySelector("#project-grid");
const emptyState = document.querySelector("#empty-state");
const filterButtons = [...document.querySelectorAll(".filter")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const prefersReduced = () => reducedMotion.matches;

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

function renderProjects(projects, selected = "all", options = {}) {
  const previous = new Map();
  if (options.flip) {
    grid.querySelectorAll(".project-card").forEach((card) => {
      previous.set(card.dataset.projectId, card.getBoundingClientRect());
    });
  }

  const visible = projects
    .filter((project) => selected === "all" || projectCategory(project) === selected)
    .sort((left, right) => Number(Boolean(right.featured)) - Number(Boolean(left.featured)));

  grid.innerHTML = visible.map((project, index) => {
    const sourceUrl = safeUrl(project.githubUrl);
    const liveUrl = safeUrl(project.liveUrl);
    const links = [
      sourceUrl ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(project.title)} source code on GitHub (opens in a new tab)">SOURCE <span aria-hidden="true">↗</span></a>` : "",
      liveUrl ? `<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(project.title)} live site (opens in a new tab)">LIVE <span aria-hidden="true">↗</span></a>` : "",
    ].filter(Boolean).join("");
    const highlights = project.highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("");
    const technologies = project.techStack.map((technology) =>
      `<span class="project-tag">${escapeHtml(technology)}</span>`).join("");
    const footer = (technologies || links)
      ? `<div class="project-card__bottom">${technologies ? `<div class="project-tags">${technologies}</div>` : ""}${links ? `<div class="project-links">${links}</div>` : ""}</div>`
      : "";
    const entering = options.flip ? "" : " data-reveal";
    return `<article class="project-card" data-project-id="${escapeHtml(project.id)}" style="--card-index:${index}"${entering}>
      <div class="project-card__top">
        <span class="project-index">PROJECT ${String(index + 1).padStart(2, "0")}</span>
        <span class="project-status">${escapeHtml(project.status)}</span>
      </div>
      <p class="project-event">${escapeHtml(project.event)}</p>
      <h3>${escapeHtml(project.title)}</h3>
      <p class="project-summary">${escapeHtml(project.summary)}</p>
      <ul class="project-highlights">${highlights}</ul>
      ${footer}
    </article>`;
  }).join("");

  const rendered = [...grid.children];
  if (rendered.length > 1 && rendered.length % 2 === 1) rendered[rendered.length - 1].classList.add("is-wide");

  emptyState.hidden = visible.length > 0;
  document.querySelector("#project-count").textContent = `${String(visible.length).padStart(2, "0")} BUILDS`;
  document.querySelectorAll(".filter span").forEach((counter) => {
    const filter = counter.parentElement.dataset.filter;
    const count = filter === "all" ? projects.length : projects.filter((project) => projectCategory(project) === filter).length;
    counter.textContent = String(count).padStart(2, "0");
  });

  if (options.flip) {
    grid.querySelectorAll(".project-card").forEach((card) => {
      const before = previous.get(card.dataset.projectId);
      if (!before) {
        card.classList.add("is-entering");
        return;
      }
      if (prefersReduced()) return;
      const after = card.getBoundingClientRect();
      const deltaX = before.left - after.left;
      const deltaY = before.top - after.top;
      if (!deltaX && !deltaY) return;
      card.animate(
        [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: "none" }],
        { duration: 460, easing: "cubic-bezier(.16, 1, .3, 1)" },
      );
    });
  } else {
    setupReveal(grid);
  }
}

function renderHighlights(highlights) {
  document.querySelector("#hero-highlights").innerHTML = highlights.map((item, index) =>
    `<div class="highlight"><span class="highlight__number">0${index + 1}</span><div><span class="highlight__label">${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></div></div>`,
  ).join("");
}

function renderFocusAreas(areas) {
  document.querySelector("#focus-areas").innerHTML = areas.map((area, index) =>
    `<div class="focus-item" data-reveal style="--reveal-delay:${index * 70}ms"><span>0${index + 1}</span><p>${escapeHtml(area)}</p><i aria-hidden="true">↗</i></div>`,
  ).join("");
}

function renderSkills(skills) {
  document.querySelector("#skill-groups").innerHTML = Object.entries(skills).map(([key, values], index) =>
    `<section class="skill-group" data-reveal style="--reveal-delay:${(index % 2) * 90}ms">
      <h3><span>0${index + 1}</span>${escapeHtml(skillLabels[key] || key)}</h3>
      <div class="skill-chips">${values.map((skill) => `<span>${escapeHtml(skill)}</span>`).join("")}</div>
    </section>`,
  ).join("");
}

function renderEducation(items) {
  document.querySelector("#education-list").innerHTML = items.map((item, index) =>
    `<article class="timeline-item" data-reveal style="--reveal-delay:${index * 90}ms">
      <span class="timeline-dot" aria-hidden="true"></span>
      <p class="timeline-status">${escapeHtml(item.status)}</p>
      <h4>${escapeHtml(item.degree)}</h4>
      <p class="timeline-org">${escapeHtml(item.institution)}</p>
      ${item.coursework.length ? `<details class="coursework"><summary>COURSEWORK <span aria-hidden="true">＋</span></summary><ul>${item.coursework.map((course) => `<li>${escapeHtml(course)}</li>`).join("")}</ul></details>` : ""}
    </article>`,
  ).join("");
}

function renderExperience(items) {
  document.querySelector("#experience-list").innerHTML = items.map((item, index) =>
    `<article class="timeline-item" data-reveal style="--reveal-delay:${index * 90}ms">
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
  document.querySelector("#achievement-list").innerHTML = achievements.map((item, index) =>
    `<article class="recognition-item" data-reveal style="--reveal-delay:${index * 60}ms">
      <span class="recognition-year">${escapeHtml(item.year)}</span>
      <div><h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.role)}</p></div>
    </article>`,
  ).join("");
  document.querySelector("#certification-list").innerHTML = certifications.map((item, index) =>
    `<article class="recognition-item" data-reveal style="--reveal-delay:${index * 60}ms">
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
    const label = socialLabels[key] || key;
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(label)} profile (opens in a new tab)"><span>${escapeHtml(label)}</span><span aria-hidden="true">↗</span></a>`;
  }).join("");
  if (footer?.copyright) document.querySelector("#copyright").textContent = footer.copyright;
}

function bindPortfolio(data) {
  const { profile, hero, about } = data;
  document.querySelectorAll("[data-profile]").forEach((element) => {
    const value = profile[element.dataset.profile];
    if (value) element.textContent = element.dataset.short || value;
  });
  document.querySelector("#hero-greeting").textContent = hero.greeting;
  document.querySelector("#hero-tagline").textContent = hero.tagline;
  document.querySelector("#hero-subtagline").textContent = hero.subtagline;
  document.querySelector("#about-summary").textContent = about.summary;
  document.querySelector("#spoken-languages").textContent = about.languagesSpoken.join(" · ");

  const avatar = document.querySelector("#profile-avatar");
  avatar.src = profile.avatarUrl;
  const revealAvatar = () => avatar.classList.add("is-loaded");
  if (avatar.complete && avatar.naturalWidth > 0) revealAvatar();
  else {
    avatar.addEventListener("load", revealAvatar, { once: true });
    avatar.addEventListener("error", revealAvatar, { once: true });
  }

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

/* ---------- interaction ---------- */

function setupNavigation() {
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  const header = document.querySelector("#site-header");
  const close = () => {
    toggle.setAttribute("aria-expanded", "false");
    links.classList.remove("is-open");
  };
  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    links.classList.toggle("is-open", !isOpen);
  });
  links.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      close();
      toggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!links.classList.contains("is-open")) return;
    if (links.contains(event.target) || toggle.contains(event.target)) return;
    close();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) close();
  });

  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function setupActiveSection() {
  const links = [...document.querySelectorAll("[data-nav]")];
  const sections = links
    .map((link) => document.querySelector(`#${link.dataset.nav}`))
    .filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => link.classList.toggle("is-active", link.dataset.nav === entry.target.id));
    });
  }, { rootMargin: "-45% 0px -48% 0px", threshold: 0 });
  sections.forEach((section) => observer.observe(section));
}

function setupScrollProgress() {
  const bar = document.querySelector("#scroll-progress span");
  if (!bar) return;
  let queued = false;
  const update = () => {
    queued = false;
    const height = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = height > 0 ? Math.min(1, Math.max(0, window.scrollY / height)) : 0;
    bar.style.transform = `scaleX(${ratio})`;
  };
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  update();
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
}

function setupReveal(scope = document) {
  const targets = [...scope.querySelectorAll("[data-reveal]")];
  if (!targets.length) return;
  if (!("IntersectionObserver" in window) || prefersReduced()) {
    targets.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries, instance) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      instance.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  targets.forEach((element) => {
    if (element.classList.contains("is-visible")) return;
    observer.observe(element);
  });
}

function setupClock() {
  const display = document.querySelector("#local-time");
  if (!display) return;
  const update = () => {
    const time = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(new Date());
    display.textContent = `LOCAL TIME — ${time} IST`;
  };
  update();
  window.setInterval(update, 30_000);
}

function setupFilters(projects) {
  filterButtons.forEach((button) => button.addEventListener("click", () => {
    if (button.classList.contains("is-active")) return;
    filterButtons.forEach((filter) => {
      const active = filter === button;
      filter.classList.toggle("is-active", active);
      filter.setAttribute("aria-pressed", String(active));
    });
    renderProjects(projects, button.dataset.filter, { flip: true });
  }));
}

function setupCardSpotlight() {
  if (prefersReduced() || !window.matchMedia("(hover: hover)").matches) return;
  let frame = 0;
  grid.addEventListener("pointermove", (event) => {
    const card = event.target.closest(".project-card");
    if (!card) return;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const bounds = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - bounds.left}px`);
      card.style.setProperty("--my", `${event.clientY - bounds.top}px`);
    });
  });
}

function setupPortraitTilt() {
  const portrait = document.querySelector("[data-tilt]");
  if (!portrait || prefersReduced() || !window.matchMedia("(hover: hover)").matches) return;
  const frame = portrait.querySelector(".portrait-frame");
  let queued = false;
  let targetX = 0;
  let targetY = 0;
  const apply = () => {
    queued = false;
    frame.style.transform = `perspective(900px) rotateX(${targetY}deg) rotateY(${targetX}deg)`;
  };
  portrait.addEventListener("pointermove", (event) => {
    const bounds = portrait.getBoundingClientRect();
    targetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 7;
    targetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * -7;
    if (!queued) {
      queued = true;
      requestAnimationFrame(apply);
    }
  });
  portrait.addEventListener("pointerleave", () => {
    targetX = 0;
    targetY = 0;
    if (!queued) {
      queued = true;
      requestAnimationFrame(apply);
    }
  });
  frame.style.transition = "transform .5s cubic-bezier(.16, 1, .3, 1)";
}

function setupMagnetic() {
  if (prefersReduced() || !window.matchMedia("(hover: hover)").matches) return;
  document.querySelectorAll("[data-magnetic]").forEach((element) => {
    element.addEventListener("pointermove", (event) => {
      const bounds = element.getBoundingClientRect();
      const x = (event.clientX - bounds.left - bounds.width / 2) * 0.08;
      const y = (event.clientY - bounds.top - bounds.height / 2) * 0.14;
      element.style.transform = `translate(${x}px, ${y}px)`;
    });
    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });
}

function setupTicker() {
  const track = document.querySelector("#ticker-track");
  if (!track) return;
  track.innerHTML += track.innerHTML;
}

function setupTimelineProgress() {
  const timelines = [...document.querySelectorAll(".timeline")];
  if (!timelines.length) return;
  let queued = false;
  const update = () => {
    queued = false;
    const viewport = window.innerHeight;
    timelines.forEach((timeline) => {
      const bounds = timeline.getBoundingClientRect();
      const travelled = viewport * 0.72 - bounds.top;
      const ratio = Math.min(1, Math.max(0, travelled / Math.max(bounds.height, 1)));
      timeline.style.setProperty("--timeline-progress", prefersReduced() ? "1" : ratio.toFixed(3));
    });
  };
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  update();
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
}

async function loadPortfolio() {
  if (window.__PORTFOLIO__) return window.__PORTFOLIO__;
  const response = await fetch(profilePath);
  if (!response.ok) throw new Error(`Portfolio data request failed: ${response.status}`);
  return response.json();
}

async function init() {
  setupNavigation();
  setupActiveSection();
  setupScrollProgress();
  setupClock();
  setupTicker();
  setupCardSpotlight();
  setupPortraitTilt();
  setupMagnetic();
  setupTimelineProgress();
  setupReveal();
  requestAnimationFrame(() => document.documentElement.classList.add("is-loaded"));

  try {
    const data = await loadPortfolio();
    const required = ["meta", "profile", "hero", "about", "skills", "projects", "education", "experience", "certifications", "hackathonsAndAchievements", "competitiveProgramming"];
    if (required.some((key) => data[key] == null) || !Array.isArray(data.projects)) {
      throw new Error("Portfolio data has an invalid shape");
    }
    bindPortfolio(data);
    setupFilters(data.projects);
    setupReveal();
    setupTimelineProgress();
  } catch (error) {
    console.error(error);
    document.querySelector("#site-error").hidden = false;
  }
}

init();
