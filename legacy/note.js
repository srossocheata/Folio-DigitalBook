(() => {
  const STORAGE_KEY = 'spiral_notebook_workspace_v1';
  const THEME_KEY = 'spiral_notebook_theme_v1';

  const SECTIONS = [
    { id: 'classes',  label: 'Classes',  color: '#0284c7', bgClass: 'bg-sky-600',     short: 'Classes' },
    { id: 'work',     label: 'Work',     color: '#d97706', bgClass: 'bg-amber-600',   short: 'Work' },
    { id: 'research', label: 'Research', color: '#7c3aed', bgClass: 'bg-violet-600',  short: 'Research' },
    { id: 'journal',  label: 'Journal',  color: '#059669', bgClass: 'bg-emerald-600', short: 'Journal' }
  ];

  function todayISO() {
    return new Date().toISOString().split('T')[0];
  }

  function createId() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  // Starter realistic sample data
  function getInitialState() {
    const d = todayISO();
    return {
      activeSection: 'classes',
      activePageIndex: { classes: 0, work: 0, research: 0, journal: 0 },
      pages: {
        classes: [
          {
            id: createId(),
            title: 'OSPF Single-Area Configuration & Labs',
            date: d,
            tags: '#CCNA #Networking #Lab04',
            template: 'lined',
            content: `<b>Lecture Objective:</b> Configure single-area OSPF (Area 0) on Cisco routers and verify neighbor adjacencies.<ul><li>Use wildcard masks (inverse of subnet mask) to advertise directly connected networks.</li><li>Always set a deterministic <code>router-id</code> using a Loopback interface or explicit command.</li><li>Remember: <code>passive-interface</code> stops Hello packets on LAN ports facing end hosts.</li></ul><pre><code>R1(config)# router ospf 1\nR1(config-router)# router-id 1.1.1.1\nR1(config-router)# network 192.168.10.0 0.0.0.255 area 0\nR1(config-router)# passive-interface g0/0</code></pre><b>Quick Check:</b> Verify neighbors reached <i>FULL</i> state with <code>show ip ospf neighbor</code>.`,
            cornell: { cue: '', notes: '', summary: '' }
          }
        ],
        work: [
          {
            id: createId(),
            title: 'Q1 Sprint Milestone & Deployment Checklist',
            date: d,
            tags: '#Projects #Sprint3',
            template: 'dot',
            content: `<b>Active Milestones:</b><ul><li>Finalize API authentication middleware and rate-limit rules.</li><li>Run responsive UI check across iPad portrait and desktop breakpoints.</li><li>Review database backup schedule and automated restore test.</li></ul><br><b>Action Items from Sync:</b><ul><li>Confirm staging environment environment variables before Friday release.</li><li>Update README documentation with local setup commands.</li><li>Share demo link with team for final QA feedback.</li></ul>`,
            cornell: { cue: '', notes: '', summary: '' }
          }
        ],
        research: [
          {
            id: createId(),
            title: 'Zero-Trust Architecture & Microsegmentation',
            date: d,
            tags: '#Security #Architecture',
            template: 'cornell',
            content: '',
            cornell: {
              cue: `What is the core principle?<br><br>Key pillars:<br>- Identity<br>- Device posture<br>- Least privilege<br><br>Exam / Paper ref:<br>NIST SP 800-207`,
              notes: `Zero-trust replaces implicit perimeter trust ("inside the LAN = safe") with continuous verification on every request.<ul><li><b>Policy Engine (PE):</b> Evaluates access requests using telemetry and rules.</li><li><b>Policy Enforcement Point (PEP):</b> Grants, monitors, or terminates sessions.</li><li>Lateral movement is heavily restricted via VLANs, ACLs, and host firewalls.</li></ul>`,
              summary: `Zero-trust shifts defense from network borders to identity-aware, continuously verified access controls around individual resources and services.`
            }
          }
        ],
        journal: [
          {
            id: createId(),
            title: 'Daily Reflection & Focus Plan',
            date: d,
            tags: '#Mindset #DailyLog',
            template: 'lined',
            content: `<b>Morning Focus (Top 3):</b><ul><li>Finish lab notes and review weak spots before afternoon.</li><li>Make steady progress on the main side project (at least 90 mins deep work).</li><li>Take a real screen-free break after dinner.</li></ul><br><b>Evening Check-In:</b><br><i>What went well today?</i> Kept momentum steady and stayed organized inside one workspace instead of scattering notes across apps.`,
            cornell: { cue: '', notes: '', summary: '' }
          }
        ]
      }
    };
  }

  // Load or initialize state
  let state = loadState();
  let saveTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.pages && parsed.activeSection) return parsed;
      }
    } catch (e) {
      console.warn('Could not load saved notebook state:', e);
    }
    return getInitialState();
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSaveStatus('Saved locally', true);
    } catch (e) {
      setSaveStatus('Storage full', false);
    }
  }

  function scheduleSave() {
    setSaveStatus('Saving...', false);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistState, 300);
  }

  function setSaveStatus(text, ok) {
    const label = document.getElementById('save-status');
    const dot = document.getElementById('save-dot');
    label.textContent = text;
    dot.className = ok
      ? 'w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-lime-400'
      : 'w-1.5 h-1.5 rounded-full bg-amber-500';
  }

  // DOM refs
  const desktopTabsEl = document.getElementById('desktop-tabs');
  const mobileTabsEl = document.getElementById('mobile-tabs');
  const sectionBadgeEl = document.getElementById('section-badge');
  const pageTitleEl = document.getElementById('page-title');
  const pageDateEl = document.getElementById('page-date');
  const pageTagsEl = document.getElementById('page-tags');
  const templateSelectEl = document.getElementById('template-select');
  const standardLayoutEl = document.getElementById('standard-layout');
  const cornellLayoutEl = document.getElementById('cornell-layout');
  const mainEditorEl = document.getElementById('main-editor');
  const cornellCueEl = document.getElementById('cornell-cue');
  const cornellNotesEl = document.getElementById('cornell-notes');
  const cornellSummaryEl = document.getElementById('cornell-summary');
  const redMarginLineEl = document.getElementById('red-margin-line');
  const pageCounterEl = document.getElementById('page-counter');
  const prevBtn = document.getElementById('prev-page-btn');
  const nextBtn = document.getElementById('next-page-btn');
  const footerSectionEl = document.getElementById('footer-section');
  const footerPageEl = document.getElementById('footer-page');
  const wordCountEl = document.getElementById('word-count');

  // Generate realistic Brass Twin-Loop Spiral Rings
  function renderSpiralRings() {
    const container = document.getElementById('spiral-rings');
    container.innerHTML = '';
    const count = 24;
    for (let i = 0; i < count; i++) {
      const pair = document.createElement('div');
      pair.className = 'spiral-ring-pair';
      pair.innerHTML = `
        <div class="punch-hole"></div>
        <div class="brass-wire">
          <div class="brass-loop"></div>
          <div class="brass-loop"></div>
        </div>
      `;
      container.appendChild(pair);
    }
  }

  // Helper to get active section & page
  function getCurrentPages() {
    return state.pages[state.activeSection];
  }
  function getCurrentPageIndex() {
    const pages = getCurrentPages();
    let idx = state.activePageIndex[state.activeSection] || 0;
    if (idx >= pages.length) idx = pages.length - 1;
    if (idx < 0) idx = 0;
    state.activePageIndex[state.activeSection] = idx;
    return idx;
  }
  function getCurrentPage() {
    return getCurrentPages()[getCurrentPageIndex()];
  }

  // Render Index Tabs (Desktop side + Mobile top)
  function renderTabs() {
    desktopTabsEl.innerHTML = '';
    mobileTabsEl.innerHTML = '';

    SECTIONS.forEach(sec => {
      const isActive = state.activeSection === sec.id;
      const count = state.pages[sec.id].length;

      // Desktop right-side protruding tab
      const dBtn = document.createElement('button');
      dBtn.className = `index-tab ${isActive ? 'active shadow-lg' : 'opacity-85 hover:opacity-100'} text-white text-xs font-bold py-2.5 pl-4 pr-3 rounded-r-xl text-left flex items-center justify-between shadow`;
      dBtn.style.backgroundColor = sec.color;
      dBtn.innerHTML = `<span>${sec.short}</span><span class="text-[10px] bg-black/20 px-1.5 py-0.5 rounded-full">${count}</span>`;
      dBtn.addEventListener('click', () => switchSection(sec.id));
      desktopTabsEl.appendChild(dBtn);

      // Mobile/Tablet top pill tab
      const mBtn = document.createElement('button');
      mBtn.className = `shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm ${isActive ? 'text-white ring-2 ring-offset-1 ring-zinc-900 dark:ring-lime-400' : 'bg-white/80 dark:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700'}`;
      if (isActive) mBtn.style.backgroundColor = sec.color;
      mBtn.innerHTML = `<span class="w-2 h-2 rounded-full" style="background:${isActive ? '#fff' : sec.color}"></span>${sec.label} <span class="opacity-70 text-[10px]">(${count})</span>`;
      mBtn.addEventListener('click', () => switchSection(sec.id));
      mobileTabsEl.appendChild(mBtn);
    });
  }

  // Render Active Page Content & UI
  function renderPage() {
    const secMeta = SECTIONS.find(s => s.id === state.activeSection);
    const pages = getCurrentPages();
    const idx = getCurrentPageIndex();
    const page = pages[idx];

    // Header badge & metadata
    sectionBadgeEl.textContent = secMeta.label;
    sectionBadgeEl.style.backgroundColor = secMeta.color;
    pageTitleEl.value = page.title || '';
    pageDateEl.value = page.date || todayISO();
    pageTagsEl.value = page.tags || '';
    templateSelectEl.value = page.template || 'lined';

    // Switch template view
    if (page.template === 'cornell') {
      standardLayoutEl.classList.add('hidden');
      cornellLayoutEl.classList.remove('hidden');
      redMarginLineEl.classList.add('hidden');
      cornellCueEl.innerHTML = (page.cornell && page.cornell.cue) || '';
      cornellNotesEl.innerHTML = (page.cornell && page.cornell.notes) || '';
      cornellSummaryEl.innerHTML = (page.cornell && page.cornell.summary) || '';
    } else {
      cornellLayoutEl.classList.add('hidden');
      standardLayoutEl.classList.remove('hidden');
      mainEditorEl.innerHTML = page.content || '';
      if (page.template === 'dot') {
        mainEditorEl.classList.remove('template-lined');
        mainEditorEl.classList.add('template-dot');
        redMarginLineEl.classList.add('hidden');
      } else {
        mainEditorEl.classList.remove('template-dot');
        mainEditorEl.classList.add('template-lined');
        redMarginLineEl.classList.remove('hidden');
      }
    }

    // Pagination & Footer
    pageCounterEl.textContent = `Page ${idx + 1} / ${pages.length}`;
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === pages.length - 1;
    footerSectionEl.textContent = secMeta.label.toUpperCase();
    footerPageEl.textContent = String(idx + 1).padStart(2, '0');

    updateWordCount();
    renderTabs();
  }

  function updateWordCount() {
    const page = getCurrentPage();
    let text = '';
    if (page.template === 'cornell') {
      text = [cornellCueEl.innerText, cornellNotesEl.innerText, cornellSummaryEl.innerText].join(' ');
    } else {
      text = mainEditorEl.innerText;
    }
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    wordCountEl.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
  }

  function switchSection(sectionId) {
    state.activeSection = sectionId;
    renderPage();
    persistState();
  }

  // Sync editors back into current page object
  function syncCurrentPageFromUI() {
    const page = getCurrentPage();
    page.title = pageTitleEl.value;
    page.date = pageDateEl.value;
    page.tags = pageTagsEl.value;
    page.template = templateSelectEl.value;

    if (page.template === 'cornell') {
      page.cornell = {
        cue: cornellCueEl.innerHTML,
        notes: cornellNotesEl.innerHTML,
        summary: cornellSummaryEl.innerHTML
      };
    } else {
      page.content = mainEditorEl.innerHTML;
    }
    updateWordCount();
    scheduleSave();
  }

  // Event Listeners for Editing
  [pageTitleEl, pageDateEl, pageTagsEl].forEach(el => {
    el.addEventListener('input', syncCurrentPageFromUI);
  });
  [mainEditorEl, cornellCueEl, cornellNotesEl, cornellSummaryEl].forEach(el => {
    el.addEventListener('input', syncCurrentPageFromUI);
  });

  templateSelectEl.addEventListener('change', () => {
    const page = getCurrentPage();
    const prevTemplate = page.template;
    const newTemplate = templateSelectEl.value;
    page.template = newTemplate;

    // If switching from standard to cornell and cornell notes empty, carry content over
    if (newTemplate === 'cornell' && prevTemplate !== 'cornell') {
      if (!page.cornell) page.cornell = { cue: '', notes: '', summary: '' };
      if (!page.cornell.notes && page.content) {
        page.cornell.notes = page.content;
      }
    } else if (newTemplate !== 'cornell' && prevTemplate === 'cornell') {
      if (!page.content && page.cornell && page.cornell.notes) {
        page.content = page.cornell.notes;
      }
    }

    renderPage();
    scheduleSave();
  });

  // Multi-page controls
  prevBtn.addEventListener('click', () => {
    const idx = getCurrentPageIndex();
    if (idx > 0) {
      state.activePageIndex[state.activeSection] = idx - 1;
      renderPage();
      persistState();
    }
  });

  nextBtn.addEventListener('click', () => {
    const pages = getCurrentPages();
    const idx = getCurrentPageIndex();
    if (idx < pages.length - 1) {
      state.activePageIndex[state.activeSection] = idx + 1;
      renderPage();
      persistState();
    }
  });

  document.getElementById('add-page-btn').addEventListener('click', () => {
    const pages = getCurrentPages();
    const newPage = {
      id: createId(),
      title: '',
      date: todayISO(),
      tags: '',
      template: templateSelectEl.value || 'lined',
      content: '',
      cornell: { cue: '', notes: '', summary: '' }
    };
    pages.push(newPage);
    state.activePageIndex[state.activeSection] = pages.length - 1;
    renderPage();
    persistState();
    pageTitleEl.focus();
    showToast('Added new page');
  });

  document.getElementById('dup-page-btn').addEventListener('click', () => {
    const pages = getCurrentPages();
    const idx = getCurrentPageIndex();
    const copy = JSON.parse(JSON.stringify(pages[idx]));
    copy.id = createId();
    copy.title = copy.title ? `${copy.title} (Copy)` : 'Untitled (Copy)';
    pages.splice(idx + 1, 0, copy);
    state.activePageIndex[state.activeSection] = idx + 1;
    renderPage();
    persistState();
    showToast('Duplicated page');
  });

  document.getElementById('del-page-btn').addEventListener('click', () => {
    const pages = getCurrentPages();
    if (pages.length <= 1) {
      showModal('Clear Only Page?', 'Each section needs at least one page. Would you like to clear this page instead?', () => {
        clearCurrentPageContent();
      });
      return;
    }
    showModal('Delete Page?', 'This page will be permanently removed from your notebook.', () => {
      const idx = getCurrentPageIndex();
      pages.splice(idx, 1);
      state.activePageIndex[state.activeSection] = Math.max(0, idx - 1);
      renderPage();
      persistState();
      showToast('Page deleted');
    });
  });

  function clearCurrentPageContent() {
    const page = getCurrentPage();
    page.content = '';
    page.cornell = { cue: '', notes: '', summary: '' };
    renderPage();
    persistState();
    showToast('Page cleared');
  }

  document.getElementById('clear-page-btn').addEventListener('click', () => {
    showModal('Clear Page Content?', 'This will erase all text inside the writing area of this page.', clearCurrentPageContent);
  });

  // Rich Text Formatting Toolbar
  document.querySelectorAll('.fmt-btn').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault()); // Keep focus in editor
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.cmd;
      document.execCommand(cmd, false, null);
      syncCurrentPageFromUI();
    });
  });

  document.getElementById('insert-code-btn').addEventListener('mousedown', e => e.preventDefault());
  document.getElementById('insert-code-btn').addEventListener('click', () => {
    const codeHTML = `<pre><code>// Enter code or command here</code></pre><br>`;
    document.execCommand('insertHTML', false, codeHTML);
    syncCurrentPageFromUI();
  });

  // Search across ALL sections and pages
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const clearSearchBtn = document.getElementById('clear-search-btn');

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    clearSearchBtn.classList.toggle('hidden', !q);
    if (!q) {
      searchResults.classList.add('hidden');
      return;
    }

    const hits = [];
    SECTIONS.forEach(sec => {
      state.pages[sec.id].forEach((pg, index) => {
        const bodyText = pg.template === 'cornell'
          ? `${pg.cornell?.cue || ''} ${pg.cornell?.notes || ''} ${pg.cornell?.summary || ''}`
          : (pg.content || '');
        const stripped = bodyText.replace(/<[^>]+>/g, ' ');
        const haystack = `${pg.title} ${pg.tags} ${pg.date} ${stripped}`.toLowerCase();
        if (haystack.includes(q)) {
          hits.push({ sec, pg, index, snippet: stripped.trim().slice(0, 80) });
        }
      });
    });

    searchResults.innerHTML = '';
    if (hits.length === 0) {
      searchResults.innerHTML = `<div class="p-3 text-xs text-zinc-500 text-center">No matching notes found</div>`;
    } else {
      hits.forEach(hit => {
        const item = document.createElement('button');
        item.className = 'w-full text-left p-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition block';
        item.innerHTML = `
          <div class="flex items-center justify-between gap-2 mb-0.5">
            <span class="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">${hit.pg.title || 'Untitled Page'}</span>
            <span class="text-[10px] font-bold text-white px-1.5 py-0.5 rounded" style="background:${hit.sec.color}">${hit.sec.short} #${hit.index + 1}</span>
          </div>
          <div class="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">${hit.snippet || hit.pg.tags || hit.pg.date}</div>
        `;
        item.addEventListener('click', () => {
          state.activeSection = hit.sec.id;
          state.activePageIndex[hit.sec.id] = hit.index;
          renderPage();
          persistState();
          searchResults.classList.add('hidden');
        });
        searchResults.appendChild(item);
      });
    }
    searchResults.classList.remove('hidden');
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    searchResults.classList.add('hidden');
  });

  document.addEventListener('click', e => {
    if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
      searchResults.classList.add('hidden');
    }
  });

  // Print / Export PDF
  document.getElementById('print-btn').addEventListener('click', () => {
    window.print();
  });

  // Export as Markdown (.md)
  document.getElementById('export-md-btn').addEventListener('click', () => {
    const page = getCurrentPage();
    const htmlToMd = html => {
      return (html || '')
        .replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/gi, '\n```\n$1\n```\n')
        .replace(/<code>(.*?)<\/code>/gi, '`$1`')
        .replace(/<b>(.*?)<\/b>|<strong>(.*?)<\/strong>/gi, '**$1$2**')
        .replace(/<i>(.*?)<\/i>|<em>(.*?)<\/em>/gi, '*$1$2*')
        .replace(/<li>(.*?)<\/li>/gi, '- $1\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .trim();
    };

    let md = `# ${page.title || 'Untitled Note'}\n\n`;
    md += `- **Section:** ${state.activeSection}\n`;
    md += `- **Date:** ${page.date || todayISO()}\n`;
    if (page.tags) md += `- **Tags:** ${page.tags}\n`;
    md += `\n---\n\n`;

    if (page.template === 'cornell') {
      md += `## Cues & Questions\n${htmlToMd(page.cornell?.cue)}\n\n`;
      md += `## Notes\n${htmlToMd(page.cornell?.notes)}\n\n`;
      md += `## Summary\n${htmlToMd(page.cornell?.summary)}\n`;
    } else {
      md += `${htmlToMd(page.content)}\n`;
    }

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (page.title || 'notebook-page').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${safeName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported Markdown (.md)');
  });

  // Light / Dark Desk Mode Toggle
  const themeToggleBtn = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const themeLabel = document.getElementById('theme-label');

  function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    themeIcon.textContent = dark ? '☀️' : '🌙';
    themeLabel.textContent = dark ? 'Light Desk' : 'Dark Desk';
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  }

  const savedTheme = localStorage.getItem(THEME_KEY);
  applyTheme(savedTheme === 'dark');

  themeToggleBtn.addEventListener('click', () => {
    const isDark = document.documentElement.classList.contains('dark');
    applyTheme(!isDark);
  });

  // Custom Modal Helpers
  const modalOverlay = document.getElementById('modal-overlay');
  const modalTitle = document.getElementById('modal-title');
  const modalMsg = document.getElementById('modal-message');
  const modalConfirm = document.getElementById('modal-confirm');
  const modalCancel = document.getElementById('modal-cancel');
  let modalCallback = null;

  function showModal(title, message, onConfirm) {
    modalTitle.textContent = title;
    modalMsg.textContent = message;
    modalCallback = onConfirm;
    modalOverlay.classList.remove('hidden');
  }

  modalCancel.addEventListener('click', () => {
    modalOverlay.classList.add('hidden');
    modalCallback = null;
  });
  modalConfirm.addEventListener('click', () => {
    modalOverlay.classList.add('hidden');
    if (modalCallback) modalCallback();
    modalCallback = null;
  });

  // Toast Notification
  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.remove('translate-y-16', 'opacity-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('translate-y-16', 'opacity-0');
    }, 2000);
  }

  // Initialize App
  renderSpiralRings();
  renderPage();
})();