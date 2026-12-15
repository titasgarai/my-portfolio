const dataPath = new URL("./data/portfolio.json", window.location.href);
const storageKey = "titas-portfolio-project-draft-v1";
const projectList = document.querySelector("#project-list");
const editorPanel = document.querySelector("#editor-panel");
const form = document.querySelector("#project-form");
const statusMessage = document.querySelector("#status-message");
let portfolio;
let editingId = null;

function validProjects(projects) {
  return Array.isArray(projects) && projects.every((project) =>
    project.id && project.title && project.category && project.summary &&
    Array.isArray(project.techStack) && Array.isArray(project.highlights));
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

function announce(message) {
  statusMessage.textContent = message;
}

function saveDraft(message = "Draft saved in this browser. Download the JSON file when you’re ready to publish.") {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ projects: portfolio.projects, updatedAt: new Date().toISOString() }));
    render();
    announce(message);
  } catch (error) {
    console.error("Could not save this browser's portfolio draft.", error);
    announce("Could not save a local draft. Check browser storage settings and try again.");
  }
}

function render() {
  const projects = portfolio.projects;
  document.querySelector("#metric-projects").textContent = projects.length;
  document.querySelector("#metric-featured").textContent = projects.filter((project) => project.featured).length;
  document.querySelector("#metric-live").textContent = projects.filter((project) => project.liveUrl).length;
  document.querySelector("#list-count").textContent = `(${projects.length})`;
  projectList.innerHTML = projects.map((project) => `
    <article class="project-row">
      <div class="project-row__main">
        <div class="project-row__title"><h3>${escapeHtml(project.title)}</h3>${project.featured ? '<span class="project-row__badge">FEATURED</span>' : ""}</div>
        <div class="project-row__meta">${escapeHtml(project.category)} · ${escapeHtml(project.status)} · ${project.techStack.length} technologies</div>
      </div>
      <div class="project-row__actions">
        <button type="button" data-action="edit" data-id="${escapeHtml(project.id)}">EDIT</button>
        <button class="delete-button" type="button" data-action="delete" data-id="${escapeHtml(project.id)}">REMOVE</button>
      </div>
    </article>`).join("");
}

function openEditor(project = null) {
  form.reset();
  editingId = project?.id || null;
  document.querySelector("#editor-title").textContent = project ? "Edit project" : "Add a project";
  if (project) {
    for (const field of ["title", "category", "event", "status", "summary", "githubUrl", "liveUrl"]) {
      form.elements[field].value = project[field] || "";
    }
    form.elements.highlights.value = (project.highlights || []).join("\n");
    form.elements.techStack.value = (project.techStack || []).join(", ");
    form.elements.featured.checked = Boolean(project.featured);
  } else {
    form.elements.category.value = "AI Web App";
    form.elements.event.value = "Personal project";
    form.elements.status.value = "In development";
  }
  editorPanel.hidden = false;
  editorPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  form.elements.title.focus({ preventScroll: true });
}

function closeEditor() {
  editorPanel.hidden = true;
  editingId = null;
  form.reset();
}

function makeProjectId(title) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
  let id = base;
  let suffix = 2;
  while (portfolio.projects.some((project) => project.id === id && project.id !== editingId)) {
    id = `${base}-${suffix++}`;
  }
  return id;
}

function optionalUrl(value, label) {
  if (!value.trim()) return null;
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error(`${label} must start with http:// or https://`);
  return url.href;
}

function submitProject(event) {
  event.preventDefault();
  const values = new FormData(form);
  const title = String(values.get("title")).trim();
  const isEditing = Boolean(editingId);
  try {
    const project = {
      id: editingId || makeProjectId(title),
      title,
      featured: form.elements.featured.checked,
      category: String(values.get("category")).trim(),
      event: String(values.get("event")).trim() || "Personal project",
      summary: String(values.get("summary")).trim(),
      highlights: String(values.get("highlights")).split("\n").map((value) => value.trim()).filter(Boolean),
      techStack: String(values.get("techStack")).split(",").map((value) => value.trim()).filter(Boolean),
      githubUrl: optionalUrl(String(values.get("githubUrl")), "Source URL"),
      liveUrl: optionalUrl(String(values.get("liveUrl")), "Live demo URL"),
      status: String(values.get("status")).trim() || "In development",
    };
    if (editingId) {
      portfolio.projects = portfolio.projects.map((item) => item.id === editingId ? project : item);
    } else {
      portfolio.projects.unshift(project);
    }
    closeEditor();
    saveDraft(isEditing ? "Project updated and saved as a local draft." : "Project added and saved as a local draft.");
  } catch (error) {
    announce(error.message || "Could not save this project.");
  }
}

function downloadPortfolio() {
  const exported = { ...portfolio, projects: portfolio.projects };
  const file = new Blob([`${JSON.stringify(exported, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "portfolio.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce("Portfolio JSON downloaded. Upload it to data/portfolio.json on GitHub to publish.");
}

async function importPortfolio(file) {
  try {
    const imported = JSON.parse(await file.text());
    const required = ["meta", "profile", "hero", "about", "skills", "projects", "education", "experience", "certifications", "hackathonsAndAchievements", "competitiveProgramming"];
    if (!imported || required.some((key) => imported[key] == null) || !validProjects(imported.projects)) {
      throw new Error("Choose a complete portfolio JSON file with valid project details.");
    }
    portfolio = imported;
    saveDraft("Portfolio JSON imported and saved as a local draft.");
  } catch (error) {
    announce(`Import failed: ${error.message}`);
  }
}

async function resetDraft() {
  if (!window.confirm("Discard your local project edits and reload the published portfolio data?")) return;
  try {
    localStorage.removeItem(storageKey);
    const response = await fetch(dataPath, { cache: "no-store" });
    if (!response.ok) throw new Error(`Could not reload portfolio data (${response.status}).`);
    portfolio = await response.json();
    closeEditor();
    render();
    announce("Local draft discarded. Showing the published portfolio data.");
  } catch (error) {
    announce(error.message);
  }
}

async function init() {
  try {
    const response = await fetch(dataPath);
    if (!response.ok) throw new Error(`Portfolio data request failed: ${response.status}`);
    portfolio = await response.json();
    const draft = localStorage.getItem(storageKey);
    if (draft) {
      const saved = JSON.parse(draft);
      if (validProjects(saved.projects)) portfolio.projects = saved.projects;
    }
    render();
  } catch (error) {
    console.error(error);
    document.querySelector("#site-error").hidden = false;
    return;
  }

  document.querySelector("#add-project").addEventListener("click", () => openEditor());
  document.querySelector("#close-editor").addEventListener("click", closeEditor);
  document.querySelector("#cancel-editor").addEventListener("click", closeEditor);
  document.querySelector("#export-button").addEventListener("click", downloadPortfolio);
  document.querySelector("#import-button").addEventListener("click", () => document.querySelector("#import-file").click());
  document.querySelector("#import-file").addEventListener("change", (event) => {
    const [file] = event.target.files;
    if (file) importPortfolio(file);
    event.target.value = "";
  });
  document.querySelector("#reset-button").addEventListener("click", resetDraft);
  form.addEventListener("submit", submitProject);
  projectList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const project = portfolio.projects.find((item) => item.id === button.dataset.id);
    if (!project) return;
    if (button.dataset.action === "edit") openEditor(project);
    if (button.dataset.action === "delete" && window.confirm(`Remove "${project.title}" from this local draft?`)) {
      portfolio.projects = portfolio.projects.filter((item) => item.id !== project.id);
      saveDraft(`Removed ${project.title} from the local draft.`);
    }
  });
}

init();
