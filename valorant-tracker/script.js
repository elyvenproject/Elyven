const API_BASE = "https://api.henrikdev.xyz/valorant";
const MATCH_SIZE = 15;

const DEFAULTS = { name: "Echidna", tag: "avar", region: "eu" };

const store = {
  get(key, fallback) {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  },
  set(key, value) { localStorage.setItem(key, value); },
};

function getConfig() {
  return {
    apiKey: store.get("vt_api_key", ""),
    name: store.get("vt_name", DEFAULTS.name),
    tag: store.get("vt_tag", DEFAULTS.tag),
    region: store.get("vt_region", DEFAULTS.region),
    debug: store.get("vt_debug", "0") === "1",
  };
}

const els = {
  statusBar: document.getElementById("statusBar"),
  playerCardImg: document.getElementById("playerCardImg"),
  playerName: document.getElementById("playerName"),
  playerTag: document.getElementById("playerTag"),
  playerLevel: document.getElementById("playerLevel"),
  playerRegion: document.getElementById("playerRegion"),
  rankIcon: document.getElementById("rankIcon"),
  rankName: document.getElementById("rankName"),
  rankRR: document.getElementById("rankRR"),
  peakRankIcon: document.getElementById("peakRankIcon"),
  peakRankName: document.getElementById("peakRankName"),
  statMatches: document.getElementById("statMatches"),
  statWinrate: document.getElementById("statWinrate"),
  statKD: document.getElementById("statKD"),
  statACS: document.getElementById("statACS"),
  statHS: document.getElementById("statHS"),
  matchList: document.getElementById("matchList"),
  modeFilter: document.getElementById("modeFilter"),
  refreshBtn: document.getElementById("refreshBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
  settingsModal: document.getElementById("settingsModal"),
  apiKeyInput: document.getElementById("apiKeyInput"),
  nameInput: document.getElementById("nameInput"),
  tagInput: document.getElementById("tagInput"),
  regionInput: document.getElementById("regionInput"),
  debugToggle: document.getElementById("debugToggle"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  debugPanel: document.getElementById("debugPanel"),
  debugContent: document.getElementById("debugContent"),
  closeDebugBtn: document.getElementById("closeDebugBtn"),
};

function setStatus(message, isError = false) {
  if (!message) {
    els.statusBar.classList.add("hidden");
    return;
  }
  els.statusBar.textContent = message;
  els.statusBar.classList.remove("hidden");
  els.statusBar.classList.toggle("error", isError);
}

function showDebug(label, payload) {
  const cfg = getConfig();
  if (!cfg.debug) return;
  els.debugPanel.classList.remove("hidden");
  const existing = els.debugContent.textContent;
  els.debugContent.textContent =
    `// ${label}\n${JSON.stringify(payload, null, 2)}\n\n` + existing;
}

async function apiFetch(url) {
  const cfg = getConfig();
  const headers = {};
  if (cfg.apiKey) headers["Authorization"] = cfg.apiKey;

  const res = await fetch(url, { headers });
  let body = null;
  try { body = await res.json(); } catch (_) { /* no body */ }

  if (!res.ok) {
    const apiMsg = body?.errors?.[0]?.message || body?.message || res.statusText;
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Clé API invalide ou manquante (${res.status}). Ouvre les paramètres et vérifie ta clé HenrikDev.`);
    }
    if (res.status === 404) {
      throw new Error(`Joueur introuvable (404). Vérifie le pseudo, le tag et la région dans les paramètres.`);
    }
    if (res.status === 429) {
      throw new Error(`Trop de requêtes envoyées à l'API (429). Attends un peu avant de rafraîchir.`);
    }
    throw new Error(`Erreur API (${res.status}): ${apiMsg}`);
  }
  return body;
}

async function fetchAccount(name, tag) {
  const url = `${API_BASE}/v1/account/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`;
  const body = await apiFetch(url);
  showDebug("account", body);
  return body?.data;
}

async function fetchMMR(region, name, tag) {
  const url = `${API_BASE}/v2/mmr/${region}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`;
  const body = await apiFetch(url);
  showDebug("mmr", body);
  return body?.data;
}

async function fetchMatches(region, name, tag, mode) {
  const params = new URLSearchParams({ size: String(MATCH_SIZE) });
  if (mode) params.set("filter", mode);
  const url = `${API_BASE}/v3/matches/${region}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}?${params}`;
  const body = await apiFetch(url);
  showDebug("matches", body);
  return body?.data || [];
}

function findMe(match, name, tag) {
  const all = match?.players?.all_players || [];
  return all.find(
    (p) => p.name?.toLowerCase() === name.toLowerCase() && p.tag?.toLowerCase() === tag.toLowerCase()
  );
}

function matchResult(match, me) {
  const mode = (match?.metadata?.mode || "").toLowerCase();
  const all = match?.players?.all_players || [];

  if (mode.includes("deathmatch")) {
    const sorted = [...all].sort((a, b) => (b.stats?.kills || 0) - (a.stats?.kills || 0));
    const isTop = sorted[0] === me || sorted[0]?.puuid === me?.puuid;
    return { result: isTop ? "win" : "loss", scoreLine: `#${sorted.findIndex(p => p.puuid === me?.puuid) + 1}` };
  }

  const teamKey = (me?.team || "").toLowerCase();
  const myTeam = match?.teams?.[teamKey];
  const otherKey = teamKey === "red" ? "blue" : "red";
  const otherTeam = match?.teams?.[otherKey];

  if (!myTeam) return { result: "draw", scoreLine: "—" };

  let result = "draw";
  if (typeof myTeam.has_won === "boolean") {
    result = myTeam.has_won ? "win" : "loss";
  } else if (typeof myTeam.rounds_won === "number" && typeof otherTeam?.rounds_won === "number") {
    result = myTeam.rounds_won > otherTeam.rounds_won ? "win" : myTeam.rounds_won < otherTeam.rounds_won ? "loss" : "draw";
  }

  const scoreLine = `${myTeam.rounds_won ?? "?"} - ${otherTeam?.rounds_won ?? "?"}`;
  return { result, scoreLine };
}

function computeStats(matches, name, tag) {
  let kills = 0, deaths = 0, assists = 0, score = 0, rounds = 0;
  let hs = 0, bs = 0, ls = 0;
  let wins = 0, counted = 0;

  for (const match of matches) {
    const me = findMe(match, name, tag);
    if (!me) continue;
    counted++;
    kills += me.stats?.kills || 0;
    deaths += me.stats?.deaths || 0;
    assists += me.stats?.assists || 0;
    score += me.stats?.score || 0;
    hs += me.stats?.headshots || 0;
    bs += me.stats?.bodyshots || 0;
    ls += me.stats?.legshots || 0;
    rounds += match?.metadata?.rounds_played || 0;

    const { result } = matchResult(match, me);
    if (result === "win") wins++;
  }

  const kd = deaths > 0 ? (kills / deaths).toFixed(2) : kills.toFixed(2);
  const winrate = counted > 0 ? Math.round((wins / counted) * 100) + "%" : "—";
  const acs = rounds > 0 ? Math.round(score / rounds) : "—";
  const totalShots = hs + bs + ls;
  const hsPct = totalShots > 0 ? Math.round((hs / totalShots) * 100) + "%" : "—";

  return { count: counted, winrate, kd, acs, hsPct };
}

function renderPlayer(account, mmr, cfg) {
  els.playerName.textContent = account?.name || cfg.name;
  els.playerTag.textContent = account?.tag || cfg.tag;
  els.playerLevel.textContent = account?.account_level ? `Niveau ${account.account_level}` : "Niveau —";
  els.playerRegion.textContent = (account?.region || cfg.region).toUpperCase();

  const cardUrl = account?.card?.wide || account?.card?.large || account?.card?.small;
  if (cardUrl) {
    els.playerCardImg.src = cardUrl;
    els.playerCardImg.classList.remove("hidden");
  }

  const current = mmr?.current_data || mmr;
  els.rankName.textContent = current?.currenttierpatched || "Non classé";
  const rr = current?.ranking_in_tier;
  els.rankRR.textContent = typeof rr === "number" ? `${rr} RR` : "— RR";
  const rankImg = current?.images?.small || current?.images?.large;
  if (rankImg) {
    els.rankIcon.src = rankImg;
    els.rankIcon.classList.remove("hidden");
  } else {
    els.rankIcon.classList.add("hidden");
  }

  const peak = mmr?.highest_rank;
  els.peakRankName.textContent = peak?.patched_tier || "—";
  els.peakRankIcon.classList.add("hidden");
}

function renderStats(stats) {
  els.statMatches.textContent = stats.count || 0;
  els.statWinrate.textContent = stats.winrate;
  els.statKD.textContent = stats.kd;
  els.statACS.textContent = stats.acs;
  els.statHS.textContent = stats.hsPct;
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" }) +
    " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function renderMatches(matches, name, tag) {
  els.matchList.innerHTML = "";

  if (!matches.length) {
    els.matchList.innerHTML = `<div class="empty-state">Aucune partie trouvée pour ce filtre.</div>`;
    return;
  }

  for (const match of matches) {
    const me = findMe(match, name, tag);
    if (!me) continue;

    const { result, scoreLine } = matchResult(match, me);
    const resultLabel = { win: "VICTOIRE", loss: "DÉFAITE", draw: "NUL" }[result];

    const row = document.createElement("div");
    row.className = "match-row";
    row.innerHTML = `
      <div class="match-result-bar ${result}"></div>
      <div class="match-score ${result}">${scoreLine}<br><small>${resultLabel}</small></div>
      <div class="match-main">
        <div class="match-map-mode">${escapeHtml(match.metadata?.map || "Carte inconnue")} — ${escapeHtml(match.metadata?.mode || "?")}</div>
        <div class="match-sub">${escapeHtml(me.character || "?")} · ${formatDate(match.metadata?.game_start_patched || match.metadata?.game_start)}</div>
      </div>
      <div class="match-stats">
        <div><span class="kda">${me.stats?.kills ?? 0}/${me.stats?.deaths ?? 0}/${me.stats?.assists ?? 0}</span><span class="label">KDA</span></div>
        <div><span class="kda">${match.metadata?.rounds_played ? Math.round((me.stats?.score || 0) / match.metadata.rounds_played) : "—"}</span><span class="label">ACS</span></div>
      </div>
    `;
    els.matchList.appendChild(row);
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

async function loadAll() {
  const cfg = getConfig();
  els.debugContent.textContent = "";

  els.nameInput.value = cfg.name;
  els.tagInput.value = cfg.tag;
  els.regionInput.value = cfg.region;
  els.apiKeyInput.value = cfg.apiKey;
  els.debugToggle.checked = cfg.debug;

  if (!cfg.apiKey) {
    setStatus("Aucune clé API configurée — les requêtes risquent d'être limitées ou refusées. Ouvre les paramètres (⚙) pour en ajouter une.", true);
  } else {
    setStatus("Chargement des données...");
  }

  els.matchList.innerHTML = `<div class="loading-state">Chargement des parties...</div>`;

  try {
    const [account, mmr] = await Promise.all([
      fetchAccount(cfg.name, cfg.tag),
      fetchMMR(cfg.region, cfg.name, cfg.tag),
    ]);
    renderPlayer(account, mmr, cfg);
    setStatus(cfg.apiKey ? "" : "Aucune clé API configurée — ouvre les paramètres (⚙) pour en ajouter une.", !cfg.apiKey);
  } catch (err) {
    setStatus(err.message, true);
  }

  await loadMatches();
}

async function loadMatches() {
  const cfg = getConfig();
  const mode = els.modeFilter.value;
  els.matchList.innerHTML = `<div class="loading-state">Chargement des parties...</div>`;
  try {
    const matches = await fetchMatches(cfg.region, cfg.name, cfg.tag, mode);
    const stats = computeStats(matches, cfg.name, cfg.tag);
    renderStats(stats);
    renderMatches(matches, cfg.name, cfg.tag);
  } catch (err) {
    els.matchList.innerHTML = "";
    setStatus(err.message, true);
  }
}

els.refreshBtn.addEventListener("click", loadAll);
els.modeFilter.addEventListener("change", loadMatches);

els.settingsBtn.addEventListener("click", () => els.settingsModal.classList.remove("hidden"));
els.closeSettingsBtn.addEventListener("click", () => els.settingsModal.classList.add("hidden"));

els.saveSettingsBtn.addEventListener("click", () => {
  store.set("vt_api_key", els.apiKeyInput.value.trim());
  store.set("vt_name", els.nameInput.value.trim() || DEFAULTS.name);
  store.set("vt_tag", els.tagInput.value.trim() || DEFAULTS.tag);
  store.set("vt_region", els.regionInput.value);
  store.set("vt_debug", els.debugToggle.checked ? "1" : "0");
  els.settingsModal.classList.add("hidden");
  loadAll();
});

els.closeDebugBtn.addEventListener("click", () => els.debugPanel.classList.add("hidden"));

loadAll();
