import {
  GITHUB_USER,
  EXCLUDED_REPOS,
  FLAGSHIPS,
  STUDIO_DEMOS,
  buildInitialCatalog,
} from './data.js';

const SHORTLIST_KEY = 'madbooi_shortlist_v1';

const state = {
  leadRepo: FLAGSHIPS[0].repo,
  compareLeft: FLAGSHIPS[0].repo,
  compareRight: FLAGSHIPS[1].repo,
  studioSector: 'All',
  indexCategory: 'All',
  searchQuery: '',
  sortKey: 'updatedAt',
  sortDir: 'desc',
  catalog: buildInitialCatalog(),
  shortlist: loadShortlist(),
  activePreviewItem: null,
};

function loadShortlist() {
  try {
    const raw = localStorage.getItem(SHORTLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveShortlist() {
  try {
    localStorage.setItem(SHORTLIST_KEY, JSON.stringify(state.shortlist));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/* ==========================================================================
   1. Opening Lead Stage & Switcher
   ========================================================================== */

function renderLeadStage() {
  const item = FLAGSHIPS.find((f) => f.repo === state.leadRepo) || FLAGSHIPS[0];

  document.getElementById('lead-status').textContent = item.status;
  document.getElementById('lead-sublabel').textContent = item.sublabel;
  document.getElementById('lead-name').textContent = item.name;
  document.getElementById('lead-summary').textContent = item.summary;
  document.getElementById('lead-live-link').href = item.liveUrl;
  document.getElementById('lead-repo-link').href = item.repoUrl;

  const metricsEl = document.getElementById('lead-metrics');
  metricsEl.innerHTML = item.metrics.map((m) => `<span>${escapeHtml(m)}</span>`).join('');

  const previewBtn = document.getElementById('lead-preview-btn');
  previewBtn.onclick = () => openPreviewDialog(item);

  const switcher = document.getElementById('edition-switcher');
  switcher.innerHTML = FLAGSHIPS.map(
    (f) => `
      <button
        type="button"
        class="edition-switch-item"
        data-repo="${escapeHtml(f.repo)}"
        aria-pressed="${f.repo === item.repo ? 'true' : 'false'}"
      >
        <span class="switch-title">${escapeHtml(f.name)}</span>
        <span class="switch-slug">/${escapeHtml(f.repo)}</span>
        <span class="switch-sub">${escapeHtml(f.sublabel)} · ${escapeHtml(f.status)}</span>
      </button>
    `
  ).join('');

  switcher.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.leadRepo = btn.dataset.repo;
      renderLeadStage();
    });
  });
}

/* ==========================================================================
   2. Flagship Editorial Spreads
   ========================================================================== */

function renderFlagships() {
  const container = document.getElementById('flagship-list');
  container.innerHTML = FLAGSHIPS.map((f) => {
    const pinned = state.shortlist.includes(f.repo);
    return `
      <article class="flagship-row">
        <div class="flagship-id">
          <h3 class="flagship-name">${escapeHtml(f.name)}</h3>
          <span class="flagship-sub">${escapeHtml(f.sublabel)}</span>
          <span class="flagship-meta tabular">${escapeHtml(f.status)} · ${escapeHtml(f.location)}</span>
        </div>

        <div class="flagship-body">
          <p>${escapeHtml(f.summary)}</p>
          <ul class="flagship-points tabular">
            ${f.metrics.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
          </ul>
        </div>

        <div class="flagship-actions">
          <a class="btn btn-sm" href="${escapeHtml(f.liveUrl)}" target="_blank" rel="noopener noreferrer">
            Live Site
          </a>
          <a class="btn btn-ghost btn-sm" href="${escapeHtml(f.repoUrl)}" target="_blank" rel="noopener noreferrer">
            Repo
          </a>
          <button type="button" class="btn btn-ghost btn-sm" data-preview="${escapeHtml(f.repo)}">
            Preview
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm ${pinned ? 'is-pinned' : ''}"
            data-pin="${escapeHtml(f.repo)}"
            aria-pressed="${pinned}"
          >
            ${pinned ? 'Pinned' : 'Pin'}
          </button>
        </div>
      </article>
    `;
  }).join('');

  wireActionButtons(container);
}

/* ==========================================================================
   3. Side-by-Side Build Comparator
   ========================================================================== */

function initComparator() {
  const leftSel = document.getElementById('compare-left');
  const rightSel = document.getElementById('compare-right');

  const optionsHtml = FLAGSHIPS.map(
    (f) => `<option value="${escapeHtml(f.repo)}">${escapeHtml(f.name)} — ${escapeHtml(f.sublabel)}</option>`
  ).join('');

  leftSel.innerHTML = optionsHtml;
  rightSel.innerHTML = optionsHtml;
  leftSel.value = state.compareLeft;
  rightSel.value = state.compareRight;

  leftSel.addEventListener('change', () => {
    state.compareLeft = leftSel.value;
    renderComparator();
  });

  rightSel.addEventListener('change', () => {
    state.compareRight = rightSel.value;
    renderComparator();
  });

  renderComparator();
}

function renderComparator() {
  const left = FLAGSHIPS.find((f) => f.repo === state.compareLeft) || FLAGSHIPS[0];
  const right = FLAGSHIPS.find((f) => f.repo === state.compareRight) || FLAGSHIPS[1];
  const grid = document.getElementById('compare-grid');

  grid.innerHTML = [left, right]
    .map(
      (item) => `
      <article class="compare-col">
        <div class="compare-col-head">
          <h3>${escapeHtml(item.name)}</h3>
          <span class="cell-mono">${escapeHtml(item.status)}</span>
        </div>
        <dl class="compare-dl">
          <div>
            <dt>Problem addressed</dt>
            <dd>${escapeHtml(item.problem)}</dd>
          </div>
          <div>
            <dt>Primary user</dt>
            <dd>${escapeHtml(item.targetUser)}</dd>
          </div>
          <div>
            <dt>Architecture</dt>
            <dd>${escapeHtml(item.architecture)}</dd>
          </div>
          <div>
            <dt>Live deployment</dt>
            <dd>
              <a class="inline-link is-primary" style="padding-inline: 0;" href="${escapeHtml(item.liveUrl)}" target="_blank" rel="noopener noreferrer">
                ${escapeHtml(item.liveUrl.replace(/^https?:\/\//, ''))}
              </a>
            </dd>
          </div>
        </dl>
      </article>
    `
    )
    .join('');
}

/* ==========================================================================
   4. Bali Web Studio — 16 Client Demos
   ========================================================================== */

function renderStudio() {
  const sectors = ['All', 'Villas & Stays', 'Surf & Ocean', 'Coffee & Brunch', 'Fitness & Pilates'];
  const filterWrap = document.getElementById('studio-filters');

  filterWrap.innerHTML = sectors
    .map((sector) => {
      const count =
        sector === 'All'
          ? STUDIO_DEMOS.length
          : STUDIO_DEMOS.filter((d) => d.sector === sector).length;
      return `
        <button
          type="button"
          class="pill-btn tabular"
          data-sector="${escapeHtml(sector)}"
          aria-pressed="${state.studioSector === sector ? 'true' : 'false'}"
        >
          ${escapeHtml(sector)} (${count})
        </button>
      `;
    })
    .join('');

  filterWrap.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studioSector = btn.dataset.sector;
      renderStudio();
    });
  });

  const filtered =
    state.studioSector === 'All'
      ? STUDIO_DEMOS
      : STUDIO_DEMOS.filter((d) => d.sector === state.studioSector);

  document.getElementById('studio-count').textContent = `Showing ${filtered.length} of ${STUDIO_DEMOS.length} demos`;

  const grid = document.getElementById('studio-grid');
  grid.innerHTML = filtered
    .map((d) => {
      const pinned = state.shortlist.includes(d.repo);
      return `
        <article class="demo-card">
          <div>
            <div class="demo-top">
              <h3 class="demo-name">${escapeHtml(d.name)}</h3>
              <span class="demo-area">${escapeHtml(d.area)}</span>
            </div>
            <p class="demo-detail">${escapeHtml(d.sector)} · ${escapeHtml(d.detail)}</p>
          </div>

          <div class="demo-foot">
            <span class="demo-rating tabular">${escapeHtml(d.rating)}</span>
            <div class="demo-links">
              <a class="inline-link is-primary" href="${escapeHtml(d.liveUrl)}" target="_blank" rel="noopener noreferrer">
                Live
              </a>
              <a class="inline-link" href="${escapeHtml(d.repoUrl)}" target="_blank" rel="noopener noreferrer">
                Repo
              </a>
              <button type="button" class="inline-link" data-preview="${escapeHtml(d.repo)}">
                Preview
              </button>
              <button
                type="button"
                class="inline-link ${pinned ? 'is-pinned' : ''}"
                data-pin="${escapeHtml(d.repo)}"
                aria-pressed="${pinned}"
              >
                ${pinned ? 'Pinned' : 'Pin'}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  wireActionButtons(grid);
}

/* ==========================================================================
   5. Complete Live GitHub Index (Search + Filter + Sort + API Sync)
   ========================================================================== */

function getFilteredCatalog() {
  const q = state.searchQuery.trim().toLowerCase();

  const filtered = state.catalog.filter((item) => {
    const matchesCat =
      state.indexCategory === 'All' ||
      (state.indexCategory === 'Studio'
        ? item.category === 'Studio' || item.category === 'Studio Demo'
        : item.category === state.indexCategory);

    if (!matchesCat) return false;
    if (!q) return true;

    const hay = `${item.name} ${item.repo} ${item.category} ${item.sublabel} ${item.location} ${item.language} ${item.summary}`.toLowerCase();
    return hay.includes(q);
  });

  const dir = state.sortDir === 'asc' ? 1 : -1;
  return filtered.sort((a, b) => {
    if (state.sortKey === 'updatedAt') {
      const ta = new Date(a.updatedAt || 0).getTime();
      const tb = new Date(b.updatedAt || 0).getTime();
      return (ta - tb) * dir;
    }
    const va = String(a[state.sortKey] || '').toLowerCase();
    const vb = String(b[state.sortKey] || '').toLowerCase();
    return va.localeCompare(vb) * dir;
  });
}

function renderIndexFilters() {
  const cats = ['All', 'Flagship', 'Studio', 'Auto-Synced'];
  const wrap = document.getElementById('index-category-filters');

  wrap.innerHTML = cats
    .map((cat) => {
      const count =
        cat === 'All'
          ? state.catalog.length
          : cat === 'Studio'
            ? state.catalog.filter((i) => i.category === 'Studio' || i.category === 'Studio Demo').length
            : state.catalog.filter((i) => i.category === cat).length;

      if (cat === 'Auto-Synced' && count === 0) return '';

      return `
        <button
          type="button"
          class="pill-btn tabular"
          data-cat="${escapeHtml(cat)}"
          aria-pressed="${state.indexCategory === cat ? 'true' : 'false'}"
        >
          ${escapeHtml(cat)} (${count})
        </button>
      `;
    })
    .join('');

  wrap.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.indexCategory = btn.dataset.cat;
      renderIndex();
    });
  });
}

function renderIndex() {
  renderIndexFilters();

  const items = getFilteredCatalog();
  const tbody = document.getElementById('repo-table-body');
  const caption = document.getElementById('repo-table-caption');

  caption.textContent = `Showing ${items.length} of ${state.catalog.length} public projects · synced with github.com/${GITHUB_USER}`;
  document.getElementById('stat-total').textContent = String(state.catalog.length);

  if (items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="padding: 2rem 0.9rem; color: var(--ink-muted);">
          No repositories match "${escapeHtml(state.searchQuery)}". Try another keyword or reset filters.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = items
    .map((item) => {
      const pinned = state.shortlist.includes(item.repo);
      return `
        <tr>
          <th scope="row">
            <span>${escapeHtml(item.name)}</span>
            ${item.isLiveSynced ? '<span class="new-sync-dot">NEW</span>' : ''}
            <span class="repo-slug-sub">${escapeHtml(GITHUB_USER)}/${escapeHtml(item.repo)}</span>
          </th>
          <td class="cell-mono">${escapeHtml(item.category)}</td>
          <td>${escapeHtml(item.location || item.sublabel || '—')}</td>
          <td class="cell-mono">${escapeHtml(item.language || 'Web')}</td>
          <td class="cell-mono tabular">${escapeHtml(formatDate(item.updatedAt))}</td>
          <td>
            <div class="cell-links">
              ${
                item.liveUrl
                  ? `<a class="inline-link is-primary" href="${escapeHtml(item.liveUrl)}" target="_blank" rel="noopener noreferrer">Live</a>`
                  : ''
              }
              <a class="inline-link" href="${escapeHtml(item.repoUrl)}" target="_blank" rel="noopener noreferrer">Repo</a>
              ${
                item.liveUrl
                  ? `<button type="button" class="inline-link" data-preview="${escapeHtml(item.repo)}">Preview</button>`
                  : ''
              }
              <button
                type="button"
                class="inline-link ${pinned ? 'is-pinned' : ''}"
                data-pin="${escapeHtml(item.repo)}"
                aria-pressed="${pinned}"
              >
                ${pinned ? 'Pinned' : 'Pin'}
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  wireActionButtons(tbody);
}

async function syncGitHubRepos() {
  const statusEl = document.getElementById('sync-status');
  const statusText = document.getElementById('sync-text');
  statusEl.dataset.state = 'syncing';
  statusText.textContent = 'Syncing GitHub…';

  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`,
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const repos = await res.json();
    if (!Array.isArray(repos)) throw new Error('Unexpected API payload');

    const bySlug = new Map(state.catalog.map((item) => [item.repo.toLowerCase(), item]));

    for (const r of repos) {
      const slug = String(r.name || '').toLowerCase();
      if (!slug || r.private || r.fork || EXCLUDED_REPOS.has(slug)) continue;

      const existing = bySlug.get(slug);
      if (existing) {
        existing.updatedAt = r.pushed_at || existing.updatedAt;
        if (!existing.language && r.language) existing.language = r.language;
        if (r.homepage && !existing.liveUrl) existing.liveUrl = r.homepage;
      } else {
        const derivedLive = r.homepage
          ? r.homepage
          : r.has_pages
            ? `https://${GITHUB_USER}.github.io/${r.name}/`
            : '';

        const autoItem = {
          repo: r.name,
          name: r.name
            .split('-')
            .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
            .join(' '),
          category: 'Auto-Synced',
          sublabel: r.description || 'Public GitHub repository',
          location: 'GitHub Public',
          language: r.language || 'Code',
          summary: r.description || `Public repository ${GITHUB_USER}/${r.name} auto-synced from GitHub.`,
          liveUrl: derivedLive,
          repoUrl: r.html_url || `https://github.com/${GITHUB_USER}/${r.name}`,
          updatedAt: r.pushed_at || r.updated_at,
          isLiveSynced: true,
        };
        state.catalog.push(autoItem);
        bySlug.set(slug, autoItem);
      }
    }

    statusEl.dataset.state = 'live';
    statusText.textContent = `${state.catalog.length} public projects · live`;
    renderIndex();
  } catch {
    statusEl.dataset.state = 'curated';
    statusText.textContent = `${state.catalog.length} curated projects`;
  }
}

/* ==========================================================================
   6. Pinboard / Shortlist
   ========================================================================== */

function togglePin(repoSlug) {
  const idx = state.shortlist.indexOf(repoSlug);
  if (idx >= 0) {
    state.shortlist.splice(idx, 1);
  } else {
    state.shortlist.push(repoSlug);
  }
  saveShortlist();
  renderFlagships();
  renderStudio();
  renderIndex();
  renderShortlist();
}

function renderShortlist() {
  const emptyEl = document.getElementById('shortlist-empty');
  const listEl = document.getElementById('shortlist-items');
  const copyBtn = document.getElementById('copy-shortlist-btn');
  const clearBtn = document.getElementById('clear-shortlist-btn');

  const items = state.shortlist
    .map((slug) => state.catalog.find((c) => c.repo === slug))
    .filter(Boolean);

  if (items.length === 0) {
    emptyEl.hidden = false;
    listEl.hidden = true;
    copyBtn.disabled = true;
    clearBtn.disabled = true;
    return;
  }

  emptyEl.hidden = true;
  listEl.hidden = false;
  copyBtn.disabled = false;
  clearBtn.disabled = false;

  listEl.innerHTML = items
    .map(
      (item) => `
      <li class="shortlist-card">
        <div>
          <strong style="font-size: 1.05rem;">${escapeHtml(item.name)}</strong>
          <div class="cell-mono" style="margin-block-start: 0.2rem;">${escapeHtml(item.category)} · ${escapeHtml(item.location)}</div>
        </div>
        <div class="demo-links">
          ${
            item.liveUrl
              ? `<a class="inline-link is-primary" href="${escapeHtml(item.liveUrl)}" target="_blank" rel="noopener noreferrer">Live</a>`
              : ''
          }
          <a class="inline-link" href="${escapeHtml(item.repoUrl)}" target="_blank" rel="noopener noreferrer">Repo</a>
          <button type="button" class="inline-link" data-pin="${escapeHtml(item.repo)}">Remove</button>
        </div>
      </li>
    `
    )
    .join('');

  wireActionButtons(listEl);
}

/* ==========================================================================
   7. Native Light-Dismiss Preview Dialog (Modern Web Guidance + Safari Fallback)
   ========================================================================== */

const dialog = document.getElementById('preview-dialog');

function openPreviewDialog(itemOrSlug) {
  const item =
    typeof itemOrSlug === 'string'
      ? state.catalog.find((c) => c.repo === itemOrSlug)
      : itemOrSlug;

  if (!item) return;
  state.activePreviewItem = item;

  document.getElementById('dialog-title').textContent = item.name;
  document.getElementById('dialog-subtitle').textContent = `${item.category} · ${GITHUB_USER}/${item.repo}`;
  document.getElementById('dialog-summary').textContent = item.summary || item.sublabel || '';
  document.getElementById('dialog-url-text').textContent = item.liveUrl || item.repoUrl;

  const liveLink = document.getElementById('dialog-live-link');
  if (item.liveUrl) {
    liveLink.href = item.liveUrl;
    liveLink.hidden = false;
  } else {
    liveLink.hidden = true;
  }

  document.getElementById('dialog-repo-link').href = item.repoUrl;

  const wrap = document.getElementById('dialog-iframe-wrap');
  if (item.liveUrl) {
    wrap.innerHTML = `<button type="button" class="btn btn-ghost" id="load-iframe-btn">Load Live Site Preview</button>`;
    document.getElementById('load-iframe-btn').addEventListener('click', () => {
      wrap.innerHTML = `<iframe src="${escapeHtml(item.liveUrl)}" title="${escapeHtml(item.name)} live preview" loading="lazy"></iframe>`;
    });
  } else {
    wrap.innerHTML = `<p class="cell-mono" style="padding: 1.5rem;">No GitHub Pages live preview URL detected for this repository.</p>`;
  }

  dialog.showModal();
}

// Mandatory Safari fallback for <dialog closedby="any">
if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialog.close();
  });
}

dialog?.addEventListener('close', () => {
  const wrap = document.getElementById('dialog-iframe-wrap');
  if (wrap) wrap.innerHTML = '';
});

function wireActionButtons(root) {
  root.querySelectorAll('[data-pin]').forEach((btn) => {
    btn.addEventListener('click', () => togglePin(btn.dataset.pin));
  });
  root.querySelectorAll('[data-preview]').forEach((btn) => {
    btn.addEventListener('click', () => openPreviewDialog(btn.dataset.preview));
  });
}

/* ==========================================================================
   8. Scroll Progress Fallback + GSAP / Lenis Motion Choreography
   ========================================================================== */

function initScrollProgressFallback() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;
  if (!CSS.supports('animation-timeline', 'scroll()')) {
    const bar = document.getElementById('scroll-progress');
    window.addEventListener(
      'scroll',
      () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        bar.style.transform = `scaleX(${ratio})`;
      },
      { passive: true }
    );
  }
}

function initMotion() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  if (typeof window.Lenis === 'function') {
    const lenis = new window.Lenis({
      duration: 1.05,
      smoothWheel: true,
    });

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.from('.opening-title, .opening-context, .opening-work, .opening-other', {
      y: 16,
      duration: 0.65,
      stagger: 0.07,
      ease: 'power3.out',
      clearProps: 'transform',
    });

    window.gsap.utils.toArray('.section').forEach((sec) => {
      window.gsap.from(sec.querySelectorAll('.flagship-row, .principle-item'), {
        y: 14,
        duration: 0.52,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sec,
          start: 'top 88%',
          once: true,
        },
      });
    });
  }
}

/* ==========================================================================
   Boot
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  renderLeadStage();
  renderFlagships();
  initComparator();
  renderStudio();
  renderIndex();
  renderShortlist();

  // Search input
  const searchInput = document.getElementById('repo-search');
  searchInput.addEventListener('input', () => {
    state.searchQuery = searchInput.value;
    renderIndex();
  });

  // Sort headers
  document.querySelectorAll('.sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortKey = key;
        state.sortDir = key === 'updatedAt' ? 'desc' : 'asc';
      }
      renderIndex();
    });
  });

  // Refresh GitHub button
  document.getElementById('refresh-github-btn').addEventListener('click', syncGitHubRepos);

  // Jump to search (button + Ctrl/Cmd+K)
  const focusSearch = () => {
    document.getElementById('index').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => searchInput.focus(), 220);
  };
  document.getElementById('jump-search-btn').addEventListener('click', focusSearch);
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      focusSearch();
    }
  });

  // Shortlist controls
  document.getElementById('copy-shortlist-btn').addEventListener('click', async () => {
    const feedback = document.getElementById('shortlist-feedback');
    const lines = state.shortlist
      .map((slug) => state.catalog.find((c) => c.repo === slug))
      .filter(Boolean)
      .map((item) => `${item.name} — ${item.liveUrl || item.repoUrl}`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      feedback.textContent = `Copied ${lines.length} link${lines.length === 1 ? '' : 's'}.`;
    } catch {
      feedback.textContent = 'Copy blocked by browser permissions.';
    }
    setTimeout(() => {
      feedback.textContent = '';
    }, 2600);
  });

  document.getElementById('clear-shortlist-btn').addEventListener('click', () => {
    state.shortlist = [];
    saveShortlist();
    renderFlagships();
    renderStudio();
    renderIndex();
    renderShortlist();
  });

  initScrollProgressFallback();
  initMotion();
  syncGitHubRepos();
});
