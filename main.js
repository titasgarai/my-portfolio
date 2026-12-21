const profilePath = new URL("./data/portfolio.json", window.location.href);
const grid = document.querySelector("#project-grid");
const emptyState = document.querySelector("#empty-state");
const filterButtons = [...document.querySelectorAll(".filter")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const prefersReduced = () => reducedMotion.matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const canHover = () => finePointer.matches;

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
  takeuforward: "takeUforward",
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

const projectImage = (value) => {
  try {
    return new URL(value, window.location.href).href;
  } catch {
    return null;
  }
};

const padNumber = (value, pad = 2) => {
  const text = String(value);
  return text.length >= pad ? text : "0".repeat(pad - text.length) + text;
};

function projectCategory(project) {
  const category = project.category.toLowerCase();
  if (/\bai\b|agent|rag|retrieval/.test(category)) return "ai";
  if (/geo|data|map|3d/.test(category)) return "data";
  return "web";
}

/* ---------- numbers that count up ---------- */

let countObserver = null;
const revealObservers = [];
let revealFallbackActive = false;
let observerAlive = false;

function observeCount(element) {
  if (revealFallbackActive || !("IntersectionObserver" in window)) {
    element.textContent = padNumber(Number(element.dataset.count) || 0, Number(element.dataset.pad ?? 2));
    return;
  }
  if (!countObserver) {
    countObserver = new IntersectionObserver((entries, instance) => {
      observerAlive = true;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        instance.unobserve(entry.target);
        animateCount(entry.target);
      });
    }, { threshold: 0.4 });
  }
  countObserver.observe(element);
}

function animateCount(element) {
  const end = Number(element.dataset.count) || 0;
  const pad = Number(element.dataset.pad ?? 2);
  if (prefersReduced()) {
    element.textContent = padNumber(end, pad);
    return;
  }
  const started = performance.now();
  const duration = 880;
  const tick = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = padNumber(Math.round(end * eased), pad);
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function setCount(element, value, pad = 2) {
  if (!element) return;
  element.dataset.count = String(value);
  element.dataset.pad = String(pad);
  if (prefersReduced() || revealFallbackActive) {
    element.textContent = padNumber(value, pad);
    return;
  }
  element.textContent = padNumber(0, pad);
  observeCount(element);
}

/* ---------- rendering ---------- */

let projectsById = new Map();
let lastDetailTrigger = null;

function projectCardMarkup(project, index, entering) {
  const sourceUrl = safeUrl(project.githubUrl);
  const liveUrl = safeUrl(project.liveUrl);
  const links = [
    sourceUrl ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(project.title)} source code on GitHub (opens in a new tab)">SOURCE <span aria-hidden="true">↗</span></a>` : "",
    liveUrl ? `<a href="${escapeHtml(liveUrl)}" data-live="true" target="_blank" rel="noreferrer" aria-label="${escapeHtml(project.title)} live site (opens in a new tab)">LIVE <span aria-hidden="true">↗</span></a>` : "",
  ].filter(Boolean).join("");
  const highlights = project.highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("");
  const technologies = project.techStack.map((technology) =>
    `<span class="project-tag">${escapeHtml(technology)}</span>`).join("");
  const footer = (technologies || links)
    ? `<div class="project-card__bottom">${technologies ? `<div class="project-tags">${technologies}</div>` : ""}${links ? `<div class="project-links">${links}</div>` : ""}</div>`
    : "";
  const imageUrl = project.image ? projectImage(project.image) : null;
  return `<article class="project-card" data-project-id="${escapeHtml(project.id)}" style="--card-index:${index}"${entering}>
      <div class="project-card__top">
        <span class="project-index">PROJECT ${padNumber(index + 1)}</span>
        <span class="project-status">${escapeHtml(project.status)}</span>
      </div>
      ${imageUrl ? `<div class="project-card__frame"><img class="project-card__media" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(project.imageAlt || project.title)}" loading="lazy" decoding="async" width="1264" height="720"></div>` : ""}
      <p class="project-event">${escapeHtml(project.event)}</p>
      <h3><button class="project-open" type="button" data-open-project="${escapeHtml(project.id)}" aria-haspopup="dialog">${escapeHtml(project.title)}<span class="project-open__cue" aria-hidden="true">↗</span></button></h3>
      <p class="project-summary">${escapeHtml(project.summary)}</p>
      <ul class="project-highlights">${highlights}</ul>
      ${footer}
    </article>`;
}

function renderProjects(projects, selected = "all", options = {}) {
  const previous = new Map();
  if (options.flip) {
    grid.querySelectorAll(".project-card").forEach((card) => {
      previous.set(card.dataset.projectId, card.getBoundingClientRect());
    });
  }

  projectsById = new Map(projects.map((project) => [project.id, project]));

  const visible = projects
    .filter((project) => selected === "all" || projectCategory(project) === selected)
    .sort((left, right) => Number(Boolean(right.featured)) - Number(Boolean(left.featured)));

  grid.innerHTML = visible.map((project, index) =>
    projectCardMarkup(project, index, options.flip ? "" : " data-reveal")).join("");

  const rendered = [...grid.children];
  if (rendered.length > 1 && rendered.length % 2 === 1) rendered[rendered.length - 1].classList.add("is-wide");

  emptyState.hidden = visible.length > 0;
  setCount(document.querySelector("#project-count-number"), visible.length);
  document.querySelectorAll(".filter").forEach((button) => {
    const filter = button.dataset.filter;
    const count = filter === "all" ? projects.length : projects.filter((project) => projectCategory(project) === filter).length;
    setCount(button.querySelector(".filter__count"), count);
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
    `<div class="highlight"><span class="highlight__number"><span data-count="${index + 1}" data-pad="2">0${index + 1}</span></span><div><span class="highlight__label">${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></div></div>`,
  ).join("");
  document.querySelectorAll("#hero-highlights [data-count]").forEach(observeCount);
}

function renderFocusAreas(areas) {
  document.querySelector("#focus-areas").innerHTML = areas.map((area, index) =>
    `<div class="focus-item" data-reveal style="--reveal-delay:${index * 70}ms"><span>0${index + 1}</span><p>${escapeHtml(area)}</p><i aria-hidden="true">↗</i></div>`,
  ).join("");
}

function renderSkills(skills) {
  let chipIndex = 0;
  const groups = Object.entries(skills).map(([key, values], index) => {
    const label = skillLabels[key] || key;
    return `<section class="skill-group" data-reveal style="--reveal-delay:${(index % 2) * 90}ms">
      <h3><span>0${index + 1}</span>${escapeHtml(label)}</h3>
      <div class="skill-chips">${values.map((skill) => {
        const delay = chipIndex++ * 26;
        return `<span class="skill-chip" data-reveal data-group="${escapeHtml(label)}" style="--reveal-delay:${delay}ms" tabindex="0">${escapeHtml(skill)}</span>`;
      }).join("")}</div>
    </section>`;
  }).join("");
  const aside = `<aside class="skills-aside" id="skills-aside" data-reveal>
      <span class="skills-aside__mark" aria-hidden="true">✳</span>
      <p class="skills-aside__text" id="skills-aside-text"></p>
    </aside>`;
  document.querySelector("#skill-groups").innerHTML = groups + aside;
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
  setCount(document.querySelector("#education-count"), items.length);
}

function renderExperience(items) {
  const list = document.querySelector("#experience-list");
  const column = list.closest(".journey-column");
  const grid = list.closest(".journey-grid");
  column.hidden = items.length === 0;
  grid.classList.toggle("is-single", items.length === 0);
  list.innerHTML = items.map((item, index) =>
    `<article class="timeline-item" data-reveal style="--reveal-delay:${index * 90}ms">
      <span class="timeline-dot" aria-hidden="true"></span>
      <p class="timeline-status">${escapeHtml(item.duration)} · ${escapeHtml(item.location)}</p>
      <h4>${escapeHtml(item.role)}</h4>
      <p class="timeline-org">${escapeHtml(item.organization)}</p>
      <p class="timeline-summary">${escapeHtml(item.summary)}</p>
      <ul class="timeline-highlights">${item.highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("")}</ul>
    </article>`,
  ).join("");
  setCount(document.querySelector("#experience-count"), items.length);
}

function renderRecognition(achievements) {
  document.querySelector("#achievement-list").innerHTML = achievements.map((item, index) =>
    `<article class="recognition-item" data-reveal style="--reveal-delay:${index * 60}ms">
      <span class="recognition-year">${escapeHtml(item.year)}</span>
      <div><h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.role)}</p></div>
    </article>`,
  ).join("");
}

function renderCertificates(certifications) {
  const host = document.querySelector("#cert-grid");
  if (!host) return;
  const withPreview = certifications.filter((item) => item.preview);
  const withoutPreview = certifications.filter((item) => !item.preview);
  const initials = (value) => String(value || "")
    .split(/[^A-Za-z0-9]+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("");
  host.innerHTML = withPreview.map((item, index) => {
    const link = safeUrl(item.link);
    const yearLabel = item.year
      ? escapeHtml(item.year) + (item.dateNote ? ` <em class="cert-card__note">${escapeHtml(item.dateNote)}</em>` : "")
      : "CERTIFICATE";
    const meta = `<p class="cert-card__meta"><span>${yearLabel}</span>${item.credential ? `<span class="cert-card__id">ID ${escapeHtml(item.credential)}</span>` : ""}</p>`;
    return `<article class="cert-card" data-reveal style="--reveal-delay:${Math.min(index, 6) * 55}ms">
      <div class="cert-card__preview"><img src="${escapeHtml(item.preview)}" alt="Preview of the ${escapeHtml(item.title)} certificate" loading="lazy" width="900" height="600"></div>
      <div class="cert-card__body">${meta}<h3>${escapeHtml(item.title)}</h3>${item.issuer ? `<p class="cert-card__issuer">${escapeHtml(item.issuer)}</p>` : ""}${item.details ? `<p class="cert-card__detail">${escapeHtml(item.details)}</p>` : ""}${link ? `<a class="cert-card__link" href="${escapeHtml(link)}" target="_blank" rel="noreferrer" aria-label="Open the ${escapeHtml(item.title)} certificate (opens in a new tab)">VIEW CERTIFICATE <span aria-hidden="true">\u2197</span></a>` : ""}</div>
    </article>`;
  }).join("");

  const compact = document.querySelector("#cert-compact");
  const list = document.querySelector("#cert-compact-list");
  if (!compact || !list) return;
  compact.hidden = withoutPreview.length === 0;
  list.innerHTML = withoutPreview.map((item) => {
    const link = safeUrl(item.link);
    const year = item.year ? escapeHtml(item.year) : "CERTIFICATE";
    const title = link
      ? `<a href="${escapeHtml(link)}" target="_blank" rel="noreferrer" aria-label="Open the ${escapeHtml(item.title)} certificate (opens in a new tab)">${escapeHtml(item.title)}<span aria-hidden="true"> \u2197</span></a>`
      : escapeHtml(item.title);
    const metaBits = [item.issuer, item.count ? `${item.count} certificates` : null, item.credential ? "ID " + item.credential : null].filter(Boolean);
    const detail = item.count && item.details ? `<p class="cert-chip__detail">${escapeHtml(item.details.replace(/^\d+ certificates: /, ""))}</p>` : "";
    return `<li class="cert-chip${item.count ? " cert-chip--group" : ""}" data-reveal><span class="cert-chip__year">${year}</span><div class="cert-chip__body"><p class="cert-chip__title">${title}</p><p class="cert-chip__meta">${metaBits.map(escapeHtml).join(" \u00b7 ")}</p>${detail}</div></li>`;
  }).join("");
}

function renderCompetitiveProgramming(data) {
  document.querySelector("#coding-languages").innerHTML = data.primaryLanguages
    .map((language) => `<span>${escapeHtml(language)}</span>`).join("");
  const practice = Array.isArray(data.dailyPractice) && data.dailyPractice.length
    ? data.dailyPractice
    : data.platforms.map((platform) => ({ platform, url: null }));
  const host = document.querySelector("#coding-platforms");
  if (host) {
    host.innerHTML = practice.map((item) => {
      const url = safeUrl(item.url);
      const name = escapeHtml(item.platform);
      return url
        ? `<li><a href="${escapeHtml(url)}" target="_blank" rel="noreferrer" aria-label="${name} profile (opens in a new tab)">${name}<span class="practice__cue" aria-hidden="true">↗</span></a></li>`
        : `<li><span>${name}</span></li>`;
    }).join("");
  }
  const proofHost = document.querySelector("#practice-proof");
  const proof = data.practiceProof;
  if (proofHost) {
    const purl = proof && safeUrl(proof.url);
    proofHost.innerHTML = purl
      ? `<a href="${escapeHtml(purl)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(`${proof.headline}, ${proof.detail}, ${proof.period} (opens his ${proof.source} in a new tab)`)}"><strong>${escapeHtml(proof.headline)}</strong><em>${escapeHtml(proof.detail)}</em><em>${escapeHtml(proof.period)}</em><span class="practice__cue" aria-hidden="true">↗</span></a>`
      : "";
  }
  document.querySelector("#coding-milestones").innerHTML = data.milestones
    .map((milestone) => `<p><span aria-hidden="true">↗</span>${escapeHtml(milestone)}</p>`).join("");
}

function renderSocials(profile) {
  const socials = profile.socials || {};
  const links = Object.entries(socials).filter(([, value]) => safeUrl(value));
  const email = profile.contact && profile.contact.email;
  const copyButton = email
    ? `<button class="contact-copy" type="button" data-copy="${escapeHtml(email)}"><span>${escapeHtml(email)}</span><span class="contact-copy__cue" aria-hidden="true">COPY</span></button>`
    : "";
  document.querySelector("#social-links").innerHTML = copyButton + links.map(([key, value]) => {
    const url = safeUrl(value);
    const label = socialLabels[key] || key;
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(label)} profile (opens in a new tab)"><span>${escapeHtml(label)}</span><span aria-hidden="true">↗</span></a>`;
  }).join("");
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
  const asideText = document.querySelector("#skills-aside-text");
  const asideNote = data.notes && data.notes.skillsAside;
  if (asideText && asideNote) asideText.textContent = asideNote;
  else document.querySelector("#skills-aside")?.remove();
  renderEducation(data.education);
  renderExperience(data.experience);
  renderRecognition(data.hackathonsAndAchievements);
  renderCertificates(data.certifications);
  renderCompetitiveProgramming(data.competitiveProgramming);
  renderSocials(profile);
}

/* ---------- theme ---------- */

function setupTheme() {
  const root = document.documentElement;
  const toggle = document.querySelector("#theme-toggle");
  const meta = document.querySelector('meta[name="theme-color"]');

  const read = () => {
    try { return localStorage.getItem("tg-theme"); } catch { return null; }
  };
  const apply = (theme, persist) => {
    root.dataset.theme = theme;
    if (persist) {
      try { localStorage.setItem("tg-theme", theme); } catch { /* private mode */ }
    }
    if (meta) meta.setAttribute("content", theme === "dark" ? "#141510" : "#f4f0e6");
    if (!toggle) return;
    const dark = theme === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    toggle.title = dark ? "Switch to light mode" : "Switch to dark mode";
  };

  apply(read() === "dark" ? "dark" : "light", false);
  toggle?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    if (typeof document.startViewTransition === "function" && !prefersReduced()) {
      document.startViewTransition(() => apply(next, true));
    } else {
      apply(next, true);
    }
    showToast(next === "dark" ? "Dark mode on" : "Light mode on");
  });
}

/* ---------- toast ---------- */

let toastTimer = 0;

function showToast(message) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function setupCopy() {
  document.addEventListener("click", async (event) => {
    const trigger = event.target.closest("[data-copy]");
    if (!trigger) return;
    const value = trigger.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      showToast("Email copied to clipboard");
      trigger.classList.add("is-copied");
      window.setTimeout(() => trigger.classList.remove("is-copied"), 1400);
    } catch {
      showToast("Copy failed — the address is " + value);
    }
  });
}

/* ---------- intro curtain ---------- */

function setupCurtain(onDone) {
  const curtain = document.querySelector("#curtain");
  const finish = () => {
    document.documentElement.classList.remove("has-curtain");
    if (typeof onDone === "function") onDone();
  };
  if (!curtain) { finish(); return; }

  let seen = false;
  try { seen = sessionStorage.getItem("tg-intro") === "1"; } catch { /* private mode */ }

  if (seen || prefersReduced()) {
    curtain.remove();
    finish();
    return;
  }

  document.documentElement.classList.add("has-curtain");
  requestAnimationFrame(() => curtain.classList.add("is-in"));
  window.setTimeout(() => curtain.classList.add("is-out"), 640);
  window.setTimeout(() => {
    curtain.remove();
    finish();
  }, 1360);
  try { sessionStorage.setItem("tg-intro", "1"); } catch { /* private mode */ }
}

/* ---------- custom cursor ---------- */

function setupCursor() {
  const cursor = document.querySelector("#cursor");
  if (!cursor) return;
  if (prefersReduced() || !canHover()) {
    cursor.remove();
    return;
  }
  document.documentElement.classList.add("has-cursor");

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let x = targetX;
  let y = targetY;
  let frame = 0;
  let visible = false;

  const paint = () => {
    x += (targetX - x) * 0.2;
    y += (targetY - y) * 0.2;
    cursor.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    const settled = Math.abs(targetX - x) < 0.15 && Math.abs(targetY - y) < 0.15;
    frame = settled ? 0 : requestAnimationFrame(paint);
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };

  window.addEventListener("pointermove", (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    if (!visible) {
      visible = true;
      cursor.classList.add("is-visible");
      x = targetX;
      y = targetY;
    }
    queue();
  }, { passive: true });

  document.addEventListener("pointerover", (event) => {
    const interactive = event.target.closest("a, button, [data-cursor-grow], input, textarea, select, summary");
    cursor.classList.toggle("is-grown", Boolean(interactive));
  });

  document.addEventListener("pointerleave", () => {
    cursor.classList.remove("is-visible");
    visible = false;
  });
}

/* ---------- project detail panel ---------- */

let openProjectById = null;

function setupDetail() {
  const dialog = document.querySelector("#detail");
  if (!dialog || typeof dialog.showModal !== "function") return;

  const title = dialog.querySelector("#detail-title");
  const kicker = dialog.querySelector("#detail-kicker");
  const event = dialog.querySelector("#detail-event");
  const summary = dialog.querySelector("#detail-summary");
  const highlights = dialog.querySelector("#detail-highlights");
  const tags = dialog.querySelector("#detail-tags");
  const links = dialog.querySelector("#detail-links");
  const closeButton = dialog.querySelector(".detail__close");

  const close = () => {
    if (!dialog.open) return;
    dialog.classList.add("is-closing");
    clearHash();
    window.setTimeout(() => {
      dialog.classList.remove("is-closing");
      dialog.close();
      if (lastDetailTrigger && document.contains(lastDetailTrigger)) lastDetailTrigger.focus({ preventScroll: true });
    }, 200);
  };

  const open = (project) => {
    if (!project) return;
    lastDetailTrigger = document.activeElement;
    kicker.textContent = `${project.status} · ${project.category}`;
    title.textContent = project.title;
    event.textContent = project.event;
    summary.textContent = project.summary;
    highlights.innerHTML = project.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    tags.innerHTML = project.techStack.map((item) => `<span class="project-tag">${escapeHtml(item)}</span>`).join("");
    const sourceUrl = safeUrl(project.githubUrl);
    const liveUrl = safeUrl(project.liveUrl);
    links.innerHTML = [
      sourceUrl ? `<a class="button button--ghost" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer">VIEW SOURCE <span aria-hidden="true">↗</span></a>` : "",
      liveUrl ? `<a class="button button--ghost" href="${escapeHtml(liveUrl)}" data-live="true" target="_blank" rel="noreferrer">OPEN LIVE SITE <span aria-hidden="true">↗</span></a>` : "",
    ].filter(Boolean).join("");
    if (!links.innerHTML) links.innerHTML = `<p class="detail__nolinks">No public links for this one yet.</p>`;
    dialog.dataset.projectId = project.id;
    dialog.showModal();
    dialog.querySelector(".detail__inner").focus({ preventScroll: true });
    try { history.replaceState(null, "", `#project-${project.id}`); } catch { /* sandboxed */ }
  };

  const clearHash = () => {
    try { history.replaceState(null, "", `${location.pathname}${location.search}`); } catch { /* sandboxed */ }
  };

  const copyButton = dialog.querySelector("[data-copy-link]");
  copyButton?.addEventListener("click", async () => {
    const id = dialog.dataset.projectId;
    if (!id) return;
    const url = `${location.origin}${location.pathname}${location.search}#project-${id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied");
    } catch {
      showToast("Copy failed — the address bar has the link");
    }
  });

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open-project]");
    const card = event.target.closest(".project-card");
    if (!card) return;
    if (event.target.closest("a")) return;
    const id = trigger?.dataset.openProject || card.dataset.projectId;
    open(projectsById.get(id));
  });

  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  openProjectById = (id) => open(projectsById.get(id));

  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = [...dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

/* ---------- navigation ---------- */

function setupNavigation() {
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  const header = document.querySelector("#site-header");
  const close = () => {
    toggle.setAttribute("aria-expanded", "false");
    links.classList.remove("is-open");
    document.documentElement.classList.remove("menu-open");
  };
  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    links.classList.toggle("is-open", !isOpen);
    document.documentElement.classList.toggle("menu-open", !isOpen);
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

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
    header.classList.toggle("is-condensed", window.scrollY > window.innerHeight * 0.72);
  };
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

function setupSmoothAnchors() {
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href");
    if (!id || id === "#") return;
    const target = document.querySelector(id);
    if (!target) return;
    event.preventDefault();
    const header = document.querySelector("#site-header");
    const offset = (header?.offsetHeight || 0) + 12;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: prefersReduced() ? "auto" : "smooth" });
    history.replaceState(null, "", id);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });
}

/* ---------- reveal ---------- */

function setupReveal(scope = document) {
  const targets = [...scope.querySelectorAll("[data-reveal]")];
  if (!targets.length) return;
  if (revealFallbackActive || !("IntersectionObserver" in window) || prefersReduced()) {
    targets.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries, instance) => {
    observerAlive = true;
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      instance.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  revealObservers.push(observer);
  targets.forEach((element) => {
    if (element.classList.contains("is-visible")) return;
    observer.observe(element);
  });
}

/* Nothing may stay hidden waiting for an observer that never fires: a blocked
   script, a browser without IntersectionObserver, or a tool that never scrolls
   would otherwise show a blank grid and a "00" counter. */
function applyRevealFallback() {
  revealFallbackActive = true;
  document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((element) => element.classList.add("is-visible"));
  document.querySelectorAll("[data-count]").forEach((element) => {
    element.textContent = padNumber(Number(element.dataset.count) || 0, Number(element.dataset.pad ?? 2));
  });
  document.querySelectorAll(".timeline").forEach((timeline) => timeline.style.setProperty("--timeline-progress", "1"));
  while (revealObservers.length) revealObservers.pop().disconnect();
  if (countObserver) {
    countObserver.disconnect();
    countObserver = null;
  }
}

function armRevealSafetyNet() {
  if (!("IntersectionObserver" in window)) {
    applyRevealFallback();
    return;
  }
  window.setTimeout(() => {
    if (observerAlive) return;
    applyRevealFallback();
  }, 2500);
  window.addEventListener("beforeprint", applyRevealFallback);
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
  if (prefersReduced()) return;
  let frame = 0;
  let pending = null;
  grid.addEventListener("pointermove", (event) => {
    if (!canHover()) return;
    const card = event.target.closest(".project-card");
    if (!card) return;
    pending = { card, x: event.clientX, y: event.clientY };
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!pending) return;
      const { card: active, x, y } = pending;
      const bounds = active.getBoundingClientRect();
      const px = (x - bounds.left) / bounds.width - 0.5;
      const py = (y - bounds.top) / bounds.height - 0.5;
      const depth = window.innerWidth < 760 ? 1.6 : 3.4;
      active.style.setProperty("--mx", `${x - bounds.left}px`);
      active.style.setProperty("--my", `${y - bounds.top}px`);
      active.style.setProperty("--tilt-x", `${(-py * depth).toFixed(2)}deg`);
      active.style.setProperty("--tilt-y", `${(px * depth).toFixed(2)}deg`);
    });
  });
  grid.addEventListener("pointerout", (event) => {
    const card = event.target.closest(".project-card");
    if (!card || card.contains(event.relatedTarget)) return;
    card.style.setProperty("--tilt-x", "0deg");
    card.style.setProperty("--tilt-y", "0deg");
  });
}

/* ---------- scene depth: the camera leans with the scroll ---------- */

function setupSceneDepth() {
  if (prefersReduced()) return;
  const root = document.documentElement;
  const sections = [...document.querySelectorAll(".section-pad")];
  if (!sections.length) return;

  let boxes = [];
  let frame = 0;

  const measure = () => {
    boxes = sections.map((element) => {
      const box = element.getBoundingClientRect();
      return { element, top: box.top + window.scrollY, height: box.height };
    });
  };

  const paint = () => {
    frame = 0;
    const centre = window.scrollY + window.innerHeight / 2;
    const viewport = window.innerHeight;
    boxes.forEach(({ element, top, height }) => {
      const next = Math.max(-1.1, Math.min(1.1, ((top + height / 2) - centre) / viewport));
      const previous = Number(element.style.getPropertyValue("--p") || 0);
      if (Math.abs(next - previous) > 0.01) element.style.setProperty("--p", next.toFixed(3));
    });
  };

  let idleTimer = 0;
  window.addEventListener("scroll", () => {
    root.classList.add("is-scrolling");
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => root.classList.remove("is-scrolling"), 180);
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });

  window.addEventListener("resize", () => { measure(); if (!frame) frame = requestAnimationFrame(paint); });
  measure();
  requestAnimationFrame(paint);
  window.setTimeout(measure, 1200);
}

function setupPortraitTilt() {
  const portrait = document.querySelector("[data-tilt]");
  if (!portrait || prefersReduced() || !canHover()) return;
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
  if (prefersReduced() || !canHover()) return;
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

function setupChipTips() {
  const tip = document.querySelector("#chip-tip");
  if (!tip) return;
  let hideTimer = 0;

  const hide = () => tip.classList.remove("is-visible");

  const show = (chip) => {
    const label = chip.dataset.group;
    if (!label) return;
    tip.textContent = label;
    tip.classList.add("is-visible");
    const box = chip.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    const pad = 10;
    const centre = Math.min(Math.max(box.left + box.width / 2, pad + width / 2), window.innerWidth - pad - width / 2);
    const top = Math.max(box.top - 9, height + pad + 6);
    tip.style.left = `${Math.round(centre)}px`;
    tip.style.top = `${Math.round(top)}px`;
  };

  document.addEventListener("pointerover", (event) => {
    const chip = event.target.closest(".skill-chip");
    if (chip && canHover()) show(chip);
  });
  document.addEventListener("pointerout", (event) => {
    const chip = event.target.closest(".skill-chip");
    if (chip && canHover() && !chip.contains(event.relatedTarget)) hide();
  });
  document.addEventListener("focusin", (event) => {
    const chip = event.target.closest(".skill-chip");
    if (chip) show(chip);
  });
  document.addEventListener("focusout", (event) => {
    if (event.target.closest(".skill-chip")) hide();
  });
  document.addEventListener("pointerdown", (event) => {
    const chip = event.target.closest(".skill-chip");
    if (!chip || canHover()) return;
    show(chip);
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hide, 1900);
  });
  window.addEventListener("scroll", hide, { passive: true });
  window.addEventListener("resize", hide);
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


/* ---------- spider on a thread ---------- */

function setupSpider() {
  const spider = document.querySelector("#spider");
  if (!spider) return;
  if (prefersReduced()) {
    spider.remove();
    return;
  }

  const thread = spider.querySelector(".spider__thread");
  const body = spider.querySelector(".spider__body");
  const root = document.documentElement;
  spider.classList.add("is-hidden");

  let x = window.innerWidth - 46;
  let y = 220;
  let settleTimer = 0;
  let moveToken = 0;
  let busy = false;
  let teaseTarget = null;
  let teaseTimer = 0;
  let lastTease = 0;
  let liveAttempts = 0;
  let activeMs = 0;
  let lastActivity = 0;
  let webAt = 18000 + Math.random() * 8000;
  let climbAt = 70000 + Math.random() * 40000;
  let webCount = 0;
  let ticker = 0;
  const usedSections = new Set();

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
  const bodyWidth = () => body.offsetWidth || 30;
  const bodyHeight = () => body.offsetHeight || 32;

  const apply = (nextX, nextY) => {
    x = nextX;
    y = nextY;
    spider.style.transform = `translate3d(${nextX.toFixed(1)}px, 0, 0)`;
    thread.style.height = `${Math.max(0, nextY).toFixed(1)}px`;
    body.style.top = `${Math.max(0, nextY).toFixed(1)}px`;
    spider.style.setProperty("--drop", Math.max(0, nextY).toFixed(0));
  };

  const setMode = (mode) => {
    spider.classList.toggle("is-travelling", mode === "travel");
    spider.classList.toggle("is-quick", mode === "quick");
  };

  /* ---------- keep off anything readable or clickable ---------- */

  const avoidRects = () => {
    const selector = "h1, h2, h3, h4, p, li, a, button, img, summary, .filter, .section-kicker, .eyebrow, .skills-aside, .top-note, .site-header, .highlight, .project-tag, .project-status";
    const solid = new Set(["A", "BUTTON", "IMG", "SVG"]);
    const rects = [];
    document.querySelectorAll(selector).forEach((element) => {
      if (element.closest(".spider")) return;
      const box = element.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return;
      if (box.bottom < 6 || box.top > window.innerHeight - 6) return;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || Number(style.opacity) < 0.05) return;

      // clickable things block their whole box; text only blocks its own lines
      if (solid.has(element.tagName) || element.matches(".filter, .project-tag, .project-status, .site-header, .top-note")) {
        rects.push(box);
        return;
      }
      let lines = [];
      try {
        const range = document.createRange();
        range.selectNodeContents(element);
        lines = [...range.getClientRects()].filter((line) => line.width > 2 && line.height > 2);
      } catch (error) {
        lines = [];
      }
      if (!lines.length) {
        rects.push(box);
        return;
      }
      lines.forEach((line) => rects.push(line));
    });
    return rects;
  };

  const findFreeSpot = (preferredX, preferredY, width, height, rects) => {
    const pad = window.innerWidth < 420 ? 7 : 10;
    const minY = 96;
    const maxY = window.innerHeight - height - 24;
    const minX = width / 2 + 10;
    const maxX = window.innerWidth - width / 2 - 10;
    if (maxY < minY || maxX < minX) return null;
    const hits = (centreX, topY) => rects.some((box) =>
      centreX + width / 2 + pad > box.left &&
      centreX - width / 2 - pad < box.right &&
      topY + height + pad > box.top &&
      topY - pad < box.bottom);

    const offsetsX = [0, -40, 40, -84, 84, -128, 128];
    const offsetsY = [0, -36, 36, -76, 76, -120];
    for (const offsetY of offsetsY) {
      for (const offsetX of offsetsX) {
        const centreX = clamp(preferredX + offsetX, minX, maxX);
        const topY = clamp(preferredY + offsetY, minY, maxY);
        if (!hits(centreX, topY)) return { x: centreX, y: topY };
      }
    }

    let best = null;
    let bestDistance = Infinity;
    for (let topY = minY; topY <= maxY; topY += 16) {
      for (let centreX = maxX; centreX >= minX; centreX -= 16) {
        if (hits(centreX, topY)) continue;
        const distance = Math.hypot(centreX - preferredX, topY - preferredY);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { x: centreX, y: topY };
        }
      }
    }
    return best;
  };

  /* ---------- where it likes to hang ---------- */

  const scenes = () => [
    { el: document.querySelector("#home"), offset: (box) => Math.min(230, box.height * 0.26) },
    { el: document.querySelector("#projects"), offset: () => 46 },
    { el: document.querySelector(".project-grid"), offset: () => 104 },
    { el: document.querySelector("#skills"), offset: () => 46 },
    { el: document.querySelector("#skills-aside"), offset: () => -54, x: (box) => box.right + 30 },
    { el: document.querySelector("#contact"), offset: () => 58 },
  ].filter((scene) => scene.el);

  const chooseScene = () => {
    // when the margin note is comfortably on screen, hang beside it
    const aside = document.querySelector("#skills-aside");
    if (aside) {
      const box = aside.getBoundingClientRect();
      if (box.top > 130 && box.bottom < window.innerHeight - 70) {
        return { scene: { el: aside, offset: () => -54, x: (b) => b.right + 30 }, box };
      }
    }
    const focus = window.innerHeight * 0.42;
    let best = null;
    let bestDistance = Infinity;
    scenes().forEach((scene) => {
      const box = scene.el.getBoundingClientRect();
      const centre = clamp(box.top + box.height / 2, 0, window.innerHeight);
      const distance = Math.abs(centre - focus);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { scene, box };
      }
    });
    return best;
  };

  /* ---------- movement ---------- */

  const moveTo = async (spot) => {
    const token = ++moveToken;
    const far = Math.abs(spot.x - x) > 48 || Math.abs(spot.y - y) > 48;
    if (!far) {
      setMode("drop");
      apply(spot.x, spot.y);
      return;
    }
    setMode("travel");
    apply(x, 104);
    await wait(250);
    if (token !== moveToken) return;
    apply(spot.x, 104);
    await wait(300);
    if (token !== moveToken) return;
    setMode("drop");
    apply(spot.x, spot.y);
  };

  const settle = () => {
    if (document.hidden) return;
    const pick = chooseScene();
    if (!pick) return;
    const width = bodyWidth();
    const height = bodyHeight();
    const preferredX = pick.scene.x ? pick.scene.x(pick.box) : window.innerWidth - 46;
    const preferredY = pick.box.top + pick.scene.offset(pick.box);
    const spot = findFreeSpot(preferredX, preferredY, width, height, avoidRects());
    if (!spot) {
      spider.classList.add("is-hidden");
      return;
    }
    spider.classList.remove("is-hidden");
    if (Math.abs(spot.x - x) < 6 && Math.abs(spot.y - y) < 6) return;
    moveTo(spot);
  };

  const schedule = (delay) => {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, delay);
  };

  /* ---------- teasing, darting, webbing, climbing ---------- */

  const TEASE_SELECTOR = "a, button, .filter, .project-open, summary";
  const WEB_TARGETS = ".button--primary, .project-links a, .contact-links a, .filter, .project-open";

  const sectionOf = (element) => {
    const section = element.closest("section[id], footer");
    return section ? (section.id || "footer") : "misc";
  };

  const aboveSpot = (element, gap) => {
    const box = element.getBoundingClientRect();
    const width = bodyWidth();
    const height = bodyHeight();
    return {
      x: clamp(box.left + box.width / 2, width / 2 + 10, window.innerWidth - width / 2 - 10),
      y: clamp(box.top - height - gap, 96, window.innerHeight - height - 20),
    };
  };

  const dartAway = (element) => {
    const box = element.getBoundingClientRect();
    const width = bodyWidth();
    const height = bodyHeight();
    const away = x < box.left + box.width / 2 ? -1 : 1;
    setMode("quick");
    apply(
      clamp(x + away * (74 + Math.random() * 52), width / 2 + 10, window.innerWidth - width / 2 - 10),
      clamp(y - (58 + Math.random() * 70), 96, window.innerHeight - height - 20),
    );
    const live = element.closest("[data-live]") || element.matches("[data-live]");
    if (live && liveAttempts < 2) {
      liveAttempts += 1;
      window.setTimeout(() => { if (!document.hidden) tease(element); }, 1500);
    } else {
      window.setTimeout(() => { if (!document.hidden) { setMode("drop"); settle(); } }, 700);
    }
  };

  const stopTease = () => {
    window.clearTimeout(teaseTimer);
    spider.classList.remove("is-teasing");
    busy = false;
  };

  const tease = (element) => {
    if (busy || document.hidden || !canHover()) return;
    const now = performance.now();
    if (now - lastTease < 3400) return;
    if (element === teaseTarget && now - lastTease < 9000) return;
    lastTease = now;
    teaseTarget = element;
    busy = true;
    liveAttempts = element.matches("[data-live]") ? liveAttempts : 0;
    const spot = aboveSpot(element, 6);
    setMode("quick");
    apply(spot.x, spot.y);
    spider.classList.add("is-teasing");
    window.clearTimeout(teaseTimer);
    teaseTimer = window.setTimeout(() => {
      spider.classList.remove("is-teasing");
      busy = false;
      dartAway(element);
    }, 700 + Math.random() * 520);
  };

  const clearWeb = (element) => {
    const web = element.querySelector(".web");
    if (!web) return;
    web.classList.add("is-clearing");
    window.setTimeout(() => {
      web.remove();
      element.classList.remove("is-webbed");
    }, 260);
  };

  const webButton = (element) => {
    if (element.querySelector(".web")) return;
    element.classList.add("is-webbed");
    const web = document.createElement("span");
    web.className = "web";
    web.setAttribute("aria-hidden", "true");
    web.innerHTML = `<svg viewBox="0 0 120 60" preserveAspectRatio="none" focusable="false">
      <g fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round">
        <path d="M2 2 L118 58 M118 2 L2 58 M60 1 V59 M1 30 H119"/>
        <path d="M60 30 m-42 0 a42 21 0 1 0 84 0 a42 21 0 1 0 -84 0"/>
        <path d="M60 30 m-26 0 a26 13 0 1 0 52 0 a26 13 0 1 0 -52 0"/>
        <path d="M60 30 m-12 0 a12 6 0 1 0 24 0 a12 6 0 1 0 -24 0"/>
      </g>
    </svg>`;
    element.appendChild(web);
    element.addEventListener("click", () => clearWeb(element), { capture: true });
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") clearWeb(element);
    });
  };

  const fireWeb = () => {
    if (document.hidden || webCount >= 2) return false;
    const candidates = [...document.querySelectorAll(WEB_TARGETS)].filter((element) => {
      const box = element.getBoundingClientRect();
      if (box.width < 44 || box.height < 20) return false;
      if (box.top < 88 || box.bottom > window.innerHeight - 16) return false;
      if (element.closest(".detail")) return false;
      if (element.querySelector(".web")) return false;
      return !usedSections.has(sectionOf(element));
    });
    if (!candidates.length) return false;
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    usedSections.add(sectionOf(target));
    webCount += 1;
    const token = ++moveToken;
    busy = true;
    const spot = aboveSpot(target, 4);
    setMode("quick");
    apply(spot.x, spot.y);
    window.setTimeout(() => {
      if (token !== moveToken) return;
      webButton(target);
      window.setTimeout(() => {
        if (token !== moveToken) return;
        busy = false;
        setMode("drop");
        settle();
      }, 900);
    }, 220);
    return true;
  };

  const climb = () => {
    if (busy || document.hidden) return;
    busy = true;
    moveToken += 1;
    setMode("travel");
    apply(x, -70);
    window.setTimeout(() => {
      window.setTimeout(() => {
        busy = false;
        setMode("drop");
        settle();
      }, 1700 + Math.random() * 1500);
    }, 620);
  };

  /* ---------- schedule the mischief ---------- */

  const markActivity = () => { lastActivity = performance.now(); };
  ["pointermove", "pointerdown", "scroll", "keydown", "touchstart"].forEach((type) => {
    window.addEventListener(type, markActivity, { passive: true });
  });

  const startTicker = () => {
    window.clearInterval(ticker);
    ticker = window.setInterval(() => {
      if (document.hidden) return;
      if (performance.now() - lastActivity < 2500) activeMs += 1000;
      if (activeMs >= webAt) {
        webAt = activeMs + 20000 + Math.random() * 10000;
        fireWeb();
      }
      if (activeMs >= climbAt) {
        climbAt = activeMs + 80000 + Math.random() * 40000;
        climb();
      }
    }, 1000);
  };

  /* ---------- input ---------- */

  document.addEventListener("pointerover", (event) => {
    if (!canHover() || document.hidden) return;
    const element = event.target.closest(TEASE_SELECTOR);
    if (!element || element.closest(".detail__bar")) return;
    if (element.closest("#spider")) return;
    tease(element);
  }, { passive: true });

  document.addEventListener("pointerdown", (event) => {
    if (canHover() && teaseTarget && busy && event.target.closest(TEASE_SELECTOR)) {
      stopTease();
      dartAway(teaseTarget);
      return;
    }
    if (!canHover()) {
      spider.classList.add("is-jiggling");
      window.setTimeout(() => spider.classList.remove("is-jiggling"), 420);
    }
  }, { passive: true });

  let resettleTimer = 0;
  const scheduleWithFollowUp = () => {
    schedule(150);
    window.clearTimeout(resettleTimer);
    resettleTimer = window.setTimeout(() => { if (!document.hidden && !busy) settle(); }, 1500);
  };

  window.addEventListener("scroll", () => {
    if (document.hidden) return;
    if (busy) {
      stopTease();
      moveToken += 1;
    }
    scheduleWithFollowUp();
  }, { passive: true });
  window.addEventListener("resize", () => schedule(220));
  document.addEventListener("visibilitychange", () => {
    root.classList.toggle("is-paused", document.hidden);
    if (!document.hidden) schedule(60);
  });

  apply(x, Math.min(y, window.innerHeight * 0.4));
  scheduleWithFollowUp();
  startTicker();

  if (window.location.hash === "#spider-debug") {
    window.__spider = { settle, tease, fireWeb, climb, clearWeb, get state() { return { x, y, busy, webCount }; } };
  }
}
async function loadPortfolio() {
  if (window.__PORTFOLIO__) return window.__PORTFOLIO__;
  const response = await fetch(profilePath);
  if (!response.ok) throw new Error(`Portfolio data request failed: ${response.status}`);
  return response.json();
}

function revealHero() {
  requestAnimationFrame(() => document.documentElement.classList.add("is-loaded"));
}

async function init() {
  setupTheme();
  setupCopy();
  setupNavigation();
  setupActiveSection();
  setupScrollProgress();
  setupSmoothAnchors();
  setupClock();
  setupTicker();
  setupCursor();
  setupCardSpotlight();
  setupSceneDepth();
  setupPortraitTilt();
  setupMagnetic();
  setupChipTips();
  setupDetail();
  setupTimelineProgress();
  setupReveal();
  setupCurtain(revealHero);
  armRevealSafetyNet();

  try {
    const data = await loadPortfolio();
    const required = ["meta", "profile", "hero", "about", "skills", "projects", "education", "experience", "certifications", "hackathonsAndAchievements", "competitiveProgramming"];
    if (required.some((key) => data[key] == null) || !Array.isArray(data.projects)) {
      throw new Error("Portfolio data has an invalid shape");
    }
    bindPortfolio(data);
    const linked = /^#project-([\w-]+)$/.exec(location.hash);
    if (linked && openProjectById) openProjectById(decodeURIComponent(linked[1]));
    setupSpider();
    setupFilters(data.projects);
    setupReveal();
    setupTimelineProgress();
  } catch (error) {
    console.error(error);
    document.querySelector("#site-error").hidden = false;
  }
}

init();
