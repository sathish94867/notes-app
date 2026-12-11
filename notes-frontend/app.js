const API = (typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "http://localhost:8080") + "/api/notes";
const STORAGE_KEY = "novanotes_local_cache_v1";
const META_KEY = "novanotes_ui_meta_v1";

// DOM References
const notesGrid = document.getElementById("notesGrid");
const emptyState = document.getElementById("emptyState");
const emptyTitle = document.getElementById("emptyTitle");
const emptyDesc = document.getElementById("emptyDesc");
const statusBanner = document.getElementById("statusBanner");
const connBadge = document.getElementById("connBadge");
const connText = document.getElementById("connText");

const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const filterPills = document.querySelectorAll(".pill");
const countAll = document.getElementById("countAll");
const countPinned = document.getElementById("countPinned");

const noteModal = document.getElementById("noteModal");
const modalTitle = document.getElementById("modalTitle");
const noteForm = document.getElementById("noteForm");
const noteTitleInput = document.getElementById("noteTitle");
const noteContentInput = document.getElementById("noteContent");
const charCount = document.getElementById("charCount");
const notePinnedInput = document.getElementById("notePinned");
const colorSwatches = document.querySelectorAll(".color-swatch");
const saveNoteBtn = document.getElementById("saveNoteBtn");

let notesList = [];
let editingId = null;
let selectedTag = "cyan";
let activeFilter = "all";
let isBackendOnline = false;
let searchTimer = null;

// UI Metadata (tag & pinned state mapped by note id so backend schema stays 100% compatible)
function getMetaMap() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveMetaForId(id, tag, pinned) {
  const map = getMetaMap();
  map[String(id)] = { tag: tag || "cyan", pinned: Boolean(pinned) };
  localStorage.setItem(META_KEY, JSON.stringify(map));
}

function enrichNotes(rawNotes) {
  const metaMap = getMetaMap();
  return rawNotes.map((n) => {
    const meta = metaMap[String(n.id)] || {};
    return {
      ...n,
      tag: n.tag || meta.tag || "cyan",
      pinned: typeof n.pinned === "boolean" ? n.pinned : Boolean(meta.pinned),
    };
  });
}

// Local Demo Storage Helpers
function getLocalNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved)) return saved;
  } catch {}
  const seed = [
    {
      id: 101,
      title: "Welcome to NovaNotes ✨",
      content: "Your Spring Boot REST API + Cosmic Glass UI is ready. Click any card to edit, pin important notes, or filter by color tags!",
      tag: "cyan",
      pinned: true,
    },
    {
      id: 102,
      title: "Backend Deployment Checklist",
      content: "1. Push notes-backend to GitHub\n2. Jenkins triggers Render Docker deploy\n3. Update API_BASE_URL in notes-frontend/config.js",
      tag: "violet",
      pinned: false,
    },
  ];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

function saveLocalNotes(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function setConnectionState(online) {
  isBackendOnline = online;
  connBadge.classList.remove("checking", "online", "offline");
  if (online) {
    connBadge.classList.add("online");
    connText.textContent = "Spring Boot Live";
  } else {
    connBadge.classList.add("offline");
    connText.textContent = "Demo Mode (Offline)";
  }
}

function showToast(msg) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = msg;
  document.getElementById("toastContainer").appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.25s ease";
    setTimeout(() => toast.remove(), 260);
  }, 2400);
}

// Load Notes from Spring Boot API (with automatic fallback)
async function loadNotes() {
  const q = searchInput.value.trim();
  const url = q ? `${API}?q=${encodeURIComponent(q)}` : API;

  statusBanner.textContent = "Syncing with backend... (Render free tier may take ~30s on first wake-up)";
  statusBanner.classList.remove("hidden");

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    notesList = enrichNotes(data);
    setConnectionState(true);
    statusBanner.classList.add("hidden");
  } catch (err) {
    setConnectionState(false);
    const allLocal = enrichNotes(getLocalNotes());
    notesList = q
      ? allLocal.filter(
          (n) =>
            n.title.toLowerCase().includes(q.toLowerCase()) ||
            (n.content || "").toLowerCase().includes(q.toLowerCase())
        )
      : allLocal;
    statusBanner.textContent = "Backend unreachable — running smoothly in local Demo Mode. Update config.js once Render is live.";
  }

  renderNotes();
}

function renderNotes() {
  countAll.textContent = notesList.length;
  countPinned.textContent = notesList.filter((n) => n.pinned).length;

  let filtered = [...notesList];
  if (activeFilter === "pinned") {
    filtered = filtered.filter((n) => n.pinned);
  } else if (activeFilter !== "all") {
    filtered = filtered.filter((n) => n.tag === activeFilter);
  }

  // Sort pinned notes first
  filtered.sort((a, b) => Number(b.pinned) - Number(a.pinned));

  notesGrid.innerHTML = "";

  if (!filtered.length) {
    emptyState.classList.remove("hidden");
    const hasSearch = searchInput.value.trim().length > 0 || activeFilter !== "all";
    emptyTitle.textContent = hasSearch ? "No matching notes found" : "Your cosmic canvas is empty";
    emptyDesc.textContent = hasSearch
      ? "Try clearing your search or switching filter tabs."
      : "Capture your thoughts, code snippets, or tasks in floating glass cards.";
    return;
  }

  emptyState.classList.add("hidden");

  const tagLabels = {
    cyan: "Idea",
    violet: "Work",
    emerald: "Personal",
    amber: "Urgent",
  };

  filtered.forEach((note, idx) => {
    const card = document.createElement("article");
    card.className = "note-card";
    card.dataset.tag = note.tag || "cyan";
    card.style.animationDelay = `${Math.min(idx * 0.05, 0.4)}s`;

    const glare = document.createElement("div");
    glare.className = "card-glare";

    // Card Top
    const top = document.createElement("div");
    top.className = "card-top";

    const titleEl = document.createElement("h3");
    titleEl.className = "card-title";
    titleEl.textContent = note.title;

    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = note.pinned ? "pin-badge" : "pin-btn-subtle";
    pinBtn.title = note.pinned ? "Unpin note" : "Pin note";
    pinBtn.innerHTML = note.pinned
      ? `<span>📌 Pinned</span>`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`;
    pinBtn.onclick = (e) => {
      e.stopPropagation();
      togglePin(note);
    };

    top.append(titleEl, pinBtn);

    // Card Body
    const bodyEl = document.createElement("p");
    bodyEl.className = "card-body";
    bodyEl.textContent = note.content || "";

    // Card Footer
    const footer = document.createElement("div");
    footer.className = "card-footer";

    const tagChip = document.createElement("span");
    tagChip.className = "tag-chip";
    tagChip.innerHTML = `<span class="dot ${note.tag || "cyan"}"></span>${tagLabels[note.tag] || "Idea"}`;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "action-icon";
    editBtn.title = "Edit note";
    editBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
    editBtn.onclick = () => openModal(note);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-icon delete";
    delBtn.title = "Delete note";
    delBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
    delBtn.onclick = () => deleteNote(note.id);

    actions.append(editBtn, delBtn);
    footer.append(tagChip, actions);

    const contentWrap = document.createElement("div");
    contentWrap.append(top, bodyEl);

    card.append(glare, contentWrap, footer);
    attachCardTilt(card);
    notesGrid.appendChild(card);
  });
}

// 3D Perspective Tilt & Specular Glare
function attachCardTilt(card) {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 8;
    const rotateX = ((y / rect.height) - 0.5) * -8;

    card.style.setProperty("--mx", `${(x / rect.width) * 100}%`);
    card.style.setProperty("--my", `${(y / rect.height) * 100}%`);
    card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
  });
}

// Modal Controls
function openModal(note = null) {
  editingId = note ? note.id : null;
  modalTitle.textContent = note ? "Edit Note" : "Create New Note";
  saveNoteBtn.textContent = note ? "Update Note" : "Save Note";
  noteTitleInput.value = note ? note.title : "";
  noteContentInput.value = note ? note.content || "" : "";
  charCount.textContent = noteContentInput.value.length;
  notePinnedInput.checked = note ? Boolean(note.pinned) : false;

  selectTag(note ? note.tag || "cyan" : "cyan");
  noteModal.classList.remove("hidden");
  setTimeout(() => noteTitleInput.focus(), 60);
}

function closeModal() {
  noteModal.classList.add("hidden");
  noteForm.reset();
  editingId = null;
}

function selectTag(tag) {
  selectedTag = tag;
  colorSwatches.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tag === tag);
  });
}

async function togglePin(note) {
  const nextPinned = !note.pinned;
  saveMetaForId(note.id, note.tag, nextPinned);
  note.pinned = nextPinned;
  if (!isBackendOnline) {
    const local = getLocalNotes().map((n) => (n.id === note.id ? { ...n, pinned: nextPinned } : n));
    saveLocalNotes(local);
  }
  showToast(nextPinned ? "Note pinned to top" : "Note unpinned");
  renderNotes();
}

async function deleteNote(id) {
  if (!confirm("Indha note ah delete pannalama?")) return;

  if (isBackendOnline) {
    try {
      const res = await fetch(`${API}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast("Note deleted");
      await loadNotes();
      return;
    } catch {
      showToast("Backend delete failed, updating locally");
    }
  }

  const updated = getLocalNotes().filter((n) => n.id !== id);
  saveLocalNotes(updated);
  notesList = notesList.filter((n) => n.id !== id);
  showToast("Note deleted");
  renderNotes();
}

// Form Submit (Create / Update)
noteForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = noteTitleInput.value.trim();
  const content = noteContentInput.value;
  const pinned = notePinnedInput.checked;
  if (!title) return;

  const payload = JSON.stringify({ title, content });
  const opts = { headers: { "Content-Type": "application/json" }, body: payload };

  if (isBackendOnline) {
    try {
      const res = editingId
        ? await fetch(`${API}/${editingId}`, { method: "PUT", ...opts })
        : await fetch(API, { method: "POST", ...opts });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const saved = await res.json();
      if (saved && saved.id != null) {
        saveMetaForId(saved.id, selectedTag, pinned);
      } else if (editingId != null) {
        saveMetaForId(editingId, selectedTag, pinned);
      }
      showToast(editingId ? "Note updated!" : "Note created!");
      closeModal();
      await loadNotes();
      return;
    } catch (err) {
      showToast("Backend error — saved locally");
    }
  }

  // Demo Mode / Offline persistence
  const local = getLocalNotes();
  if (editingId) {
    const idx = local.findIndex((n) => n.id === editingId);
    if (idx !== -1) {
      local[idx] = { ...local[idx], title, content, tag: selectedTag, pinned };
    }
    saveMetaForId(editingId, selectedTag, pinned);
    showToast("Note updated (Demo Mode)");
  } else {
    const newId = Date.now();
    local.unshift({ id: newId, title, content, tag: selectedTag, pinned });
    saveMetaForId(newId, selectedTag, pinned);
    showToast("Note added (Demo Mode)");
  }
  saveLocalNotes(local);
  notesList = enrichNotes(local);
  closeModal();
  renderNotes();
});

// Event Listeners
document.getElementById("openModalBtn").addEventListener("click", () => openModal());
document.getElementById("mobileFab").addEventListener("click", () => openModal());
document.getElementById("emptyAddBtn").addEventListener("click", () => openModal());
document.getElementById("closeModalBtn").addEventListener("click", closeModal);
document.getElementById("cancelModalBtn").addEventListener("click", closeModal);

noteModal.addEventListener("click", (e) => {
  if (e.target === noteModal) closeModal();
});

colorSwatches.forEach((btn) => {
  btn.addEventListener("click", () => selectTag(btn.dataset.tag));
});

noteContentInput.addEventListener("input", () => {
  charCount.textContent = noteContentInput.value.length;
});

searchInput.addEventListener("input", () => {
  clearSearchBtn.classList.toggle("hidden", !searchInput.value);
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadNotes, 280);
});

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  clearSearchBtn.classList.add("hidden");
  loadNotes();
});

filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    filterPills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeFilter = pill.dataset.filter;
    renderNotes();
  });
});

// Keyboard Shortcuts
document.addEventListener("keydown", (e) => {
  const isTyping = ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName);
  if (e.key === "Escape" && !noteModal.classList.contains("hidden")) {
    closeModal();
  } else if ((e.key === "n" || e.key === "N") && !isTyping && noteModal.classList.contains("hidden")) {
    e.preventDefault();
    openModal();
  }
});

// Ambient Cursor Spotlight
const spotlight = document.getElementById("cursorSpotlight");
window.addEventListener("mousemove", (e) => {
  spotlight.style.left = `${e.clientX}px`;
  spotlight.style.top = `${e.clientY}px`;
});

// Initialize
loadNotes();
