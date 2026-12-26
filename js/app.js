import { AuthService, evaluatePasswordStrength } from './crypto-auth.js';
import {
  deleteSavedChecklist,
  listSavedChecklists,
  savePersonalChecklist,
  updateSavedChecklist,
} from './checklist-db.js';
import {
  createContentItem,
  deleteContentItem,
  loadManagedContent,
  updateContentItem,
} from './content-db.js';
import {
  apiGetMe,
  apiLogin,
  apiLogout,
  apiRegister,
  apiUpdateState,
} from './api-client.js';
import { isFirebaseConfigured } from './firebase-config.js';
import {
  firebaseGetCurrentUser,
  firebaseLogin,
  firebaseLogout,
  firebaseRegister,
  firebaseSyncUserState,
} from './firebase-service.js';

function syncUserStateToBackend() {
  if (!state.activeUser) return;
  const patch = {
    bookmarks: state.activeUser.bookmarks || [],
    checklistAnswers: state.activeUser.checklistAnswers || {},
    checklist: state.activeUser.checklist || [],
    assessment: state.activeUser.assessment || {},
    completedFollowUps: state.activeUser.completedFollowUps || [],
  };
  if (isFirebaseConfigured() && state.activeUser.uid) {
    firebaseSyncUserState(state.activeUser.uid, patch).catch(() => {});
    return;
  }
  apiUpdateState(patch).catch(() => {
    // Offline fallback stays safely in localStorage
  });
}
import {
  CHECKLIST_CATEGORIES,
  CYBERCRIME_REPORTING_CHANNELS,
  CYBER_EDUCATION_TOPICS,
  DIGITAL_RECOVERY_LAWS,
  DIGITAL_SAFETY_TIPS,
  LEGAL_CATEGORIES,
  LEGAL_GUIDES,
  RECOVERY_ASSESSMENT_QUESTIONS,
  RECOVERY_CHECKLIST_ITEMS,
  RECOVERY_FAQS,
  analyzeMissingRecoveryActions,
  computeProgressSummary,
  evaluateRecoveryAssessment,
  generateFollowUpChecklist,
  searchAllGuidance,
} from './legal-data.js';

const auth = new AuthService({
  persistentStorage: window.localStorage,
  sessionStorage: window.sessionStorage,
});

const state = {
  currentView: 'welcome',
  authMode: 'login',
  selectedCategory: 'All',
  selectedChecklistCategory: 'all',
  searchQuery: '',
  activeUser: null,
  activeGuideId: null,
  editingChecklistId: null,
  adminTab: 'guides',
  adminEditId: null,
  contentSource: 'local',
  managedContent: {
    guides: [...LEGAL_GUIDES],
    faqs: [...RECOVERY_FAQS],
    education: [...CYBER_EDUCATION_TOPICS],
  },
};

// ---------- DOM Helpers ----------
const $ = (id) => document.getElementById(id);

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// ---------- Theme Management ----------
function initTheme() {
  const saved = window.localStorage.getItem('recovera_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);

  $('theme-toggle').addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    window.localStorage.setItem('recovera_theme', next);
  });
}

// ---------- Navigation & Views ----------
function navigateTo(viewName, options = {}) {
  // Redirect 'auth' to 'dashboard' if already signed in
  if (viewName === 'auth' && state.activeUser) {
    viewName = 'dashboard';
  }
  if (viewName === 'dashboard' && !state.activeUser) {
    viewName = 'auth';
  }

  state.currentView = viewName;

  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('active', v.id === `view-${viewName}`);
  });

  // Update desktop and mobile nav active states
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    const target = btn.getAttribute('data-nav');
    const isAuthOrDashboard =
      (target === 'auth' || target === 'dashboard') &&
      (viewName === 'auth' || viewName === 'dashboard');
    btn.classList.toggle('active', target === viewName || isAuthOrDashboard);
  });

  if (options.authTab) {
    setAuthMode(options.authTab);
  }

  if (viewName === 'hub') {
    renderGuides(state.managedContent.guides);
  } else if (viewName === 'dashboard') {
    renderDashboard();
  } else if (viewName === 'admin') {
    renderAdminDashboard();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateAuthUI() {
  const user = state.activeUser;
  const userPill = $('user-pill');
  const desktopAuthNav = $('desktop-auth-nav');
  const mobileAuthNav = $('mobile-auth-nav');
  const mobileAuthLabel = $('mobile-auth-label');

  if (user) {
    const initial = user.fullName.trim().charAt(0).toUpperCase() || 'U';
    $('user-avatar').textContent = initial;
    $('user-name-label').textContent = user.fullName.split(' ')[0];
    userPill.classList.remove('hidden');

    desktopAuthNav.textContent = 'Dashboard';
    desktopAuthNav.setAttribute('data-nav', 'dashboard');
    mobileAuthNav.setAttribute('data-nav', 'dashboard');
    mobileAuthLabel.textContent = 'Dashboard';
  } else {
    userPill.classList.add('hidden');
    desktopAuthNav.textContent = 'Sign In';
    desktopAuthNav.setAttribute('data-nav', 'auth');
    mobileAuthNav.setAttribute('data-nav', 'auth');
    mobileAuthLabel.textContent = 'Sign In';
  }
}

// ---------- Auth View Logic ----------
function setAuthMode(mode) {
  state.authMode = mode;
  const isLogin = mode === 'login';

  $('tab-login').classList.toggle('active', isLogin);
  $('tab-login').setAttribute('aria-selected', String(isLogin));
  $('tab-register').classList.toggle('active', !isLogin);
  $('tab-register').setAttribute('aria-selected', String(!isLogin));

  $('login-form').classList.toggle('hidden', !isLogin);
  $('register-form').classList.toggle('hidden', isLogin);

  clearAuthAlert();
  clearFieldErrors();
}

function showAuthAlert(type, message) {
  const alertEl = $('auth-alert');
  alertEl.className = `alert ${type}`;
  alertEl.textContent = message;
  alertEl.classList.remove('hidden');
}

function clearAuthAlert() {
  const alertEl = $('auth-alert');
  alertEl.classList.add('hidden');
  alertEl.textContent = '';
}

function clearFieldErrors() {
  document.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
}

function updatePasswordStrengthUI(password) {
  const { score, label, rules } = evaluatePasswordStrength(password);
  const classes = ['', 'weak', 'fair', 'good', 'strong'];
  const activeClass = classes[score] || '';

  for (let i = 1; i <= 4; i++) {
    const bar = $(`str-bar-${i}`);
    bar.className = 'strength-bar';
    if (i <= score && activeClass) {
      bar.classList.add(activeClass);
    }
  }

  $('strength-label').textContent = label;

  document.querySelectorAll('#password-rules li').forEach((li) => {
    const ruleName = li.getAttribute('data-rule');
    li.classList.toggle('met', Boolean(rules[ruleName]));
  });
}

function initAuthHandlers() {
  document.querySelectorAll('[data-auth-mode]').forEach((tab) => {
    tab.addEventListener('click', () => {
      setAuthMode(tab.getAttribute('data-auth-mode'));
    });
  });

  // Show/hide password toggles
  document.querySelectorAll('.toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = $(targetId);
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    });
  });

  // Live password strength meter
  $('register-password').addEventListener('input', (e) => {
    updatePasswordStrengthUI(e.target.value);
  });

  // Forgot password guidance
  $('forgot-password-btn').addEventListener('click', () => {
    showAuthAlert(
      'info',
      'For offline/local security, password recovery requires re-registering or verifying your recovery key with your administrator.'
    );
  });

  // Login submit
  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAuthAlert();
    clearFieldErrors();

    const submitBtn = $('login-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying...';

    try {
      const creds = {
        email: $('login-email').value,
        password: $('login-password').value,
        remember: $('login-remember').checked,
      };
      let result;
      if (isFirebaseConfigured()) {
        result = await firebaseLogin(creds);
      } else {
        try {
          result = await apiLogin(creds);
        } catch {
          result = await auth.login(creds);
        }
      }

      if (!result.ok) {
        if (result.field === 'email') $('login-email-error').textContent = result.error;
        else if (result.field === 'password') $('login-password-error').textContent = result.error;
        else showAuthAlert('error', result.error);
        return;
      }

      state.activeUser = result.user;
      updateAuthUI();
      $('login-form').reset();
      navigateTo('dashboard');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In Securely';
    }
  });

  // Register submit
  $('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAuthAlert();
    clearFieldErrors();

    const submitBtn = $('register-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating Account...';

    try {
      const payload = {
        fullName: $('register-name').value,
        email: $('register-email').value,
        password: $('register-password').value,
        confirmPassword: $('register-confirm').value,
      };
      let result;
      if (isFirebaseConfigured()) {
        result = await firebaseRegister(payload);
      } else {
        try {
          result = await apiRegister(payload);
        } catch {
          result = await auth.register(payload);
        }
      }

      if (!result.ok) {
        if (result.field === 'name') $('register-name-error').textContent = result.error;
        else if (result.field === 'email') $('register-email-error').textContent = result.error;
        else if (result.field === 'password') $('register-password-error').textContent = result.error;
        else if (result.field === 'confirm') $('register-confirm-error').textContent = result.error;
        else showAuthAlert('error', result.error);
        return;
      }

      state.activeUser = result.user;
      updateAuthUI();
      $('register-form').reset();
      updatePasswordStrengthUI('');
      navigateTo('dashboard');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Secure Account';
    }
  });
}

// ---------- Legal Awareness Hub ----------
function renderCategoryChips() {
  const container = $('category-chips');
  container.textContent = '';

  LEGAL_CATEGORIES.forEach((cat) => {
    const btn = createEl('button', 'chip-btn', cat);
    btn.type = 'button';
    if (cat === state.selectedCategory) btn.classList.add('active');
    btn.addEventListener('click', () => {
      state.selectedCategory = cat;
      renderCategoryChips();
      renderGuides();
    });
    container.appendChild(btn);
  });
}

function renderRecoveryLaws(items = DIGITAL_RECOVERY_LAWS) {
  const grid = $('laws-grid');
  if (!grid) return;
  grid.textContent = '';

  if (items.length === 0) {
    grid.appendChild(createEl('p', 'stat-sub', 'No matching recovery laws found.'));
    return;
  }

  items.forEach((law) => {
    const card = createEl('article', 'law-card');
    card.appendChild(createEl('span', 'guide-category-tag', law.tag));
    card.appendChild(createEl('h3', '', law.title));
    card.appendChild(createEl('p', 'law-meaning', law.plainMeaning));

    const rightBox = createEl('div', 'law-callout right');
    rightBox.appendChild(createEl('span', 'law-callout-label', 'Your Legal Right'));
    rightBox.appendChild(createEl('span', '', law.yourRight));

    const tipBox = createEl('div', 'law-callout tip');
    tipBox.appendChild(createEl('span', 'law-callout-label', 'What To Do'));
    tipBox.appendChild(createEl('span', '', law.actionTip));

    card.append(rightBox, tipBox);
    grid.appendChild(card);
  });
}

function renderCyberEducation(items = CYBER_EDUCATION_TOPICS) {
  const grid = $('education-grid');
  if (!grid) return;
  grid.textContent = '';

  if (items.length === 0) {
    grid.appendChild(createEl('p', 'stat-sub', 'No matching educational topics found.'));
    return;
  }

  items.forEach((item) => {
    const card = createEl('article', 'education-card');
    card.appendChild(createEl('span', 'guide-category-tag', item.topic));
    card.appendChild(createEl('h3', '', item.title));
    card.appendChild(createEl('p', 'law-meaning', item.summary));

    const warnWrap = createEl('div');
    warnWrap.appendChild(createEl('span', 'education-block-label', 'Warning Signs'));
    const warnList = createEl('ul', 'education-list');
    item.warningSigns.forEach((w) => warnList.appendChild(createEl('li', '', w)));
    warnWrap.appendChild(warnList);

    const safeWrap = createEl('div');
    safeWrap.appendChild(createEl('span', 'education-block-label', 'Protective Practices'));
    const safeList = createEl('ul', 'education-list');
    item.bestPractices.forEach((p) => safeList.appendChild(createEl('li', '', p)));
    safeWrap.appendChild(safeList);

    card.append(warnWrap, safeWrap);
    grid.appendChild(card);
  });
}

function renderSafetyTips(items = DIGITAL_SAFETY_TIPS) {
  const grid = $('safety-tips-grid');
  if (!grid) return;
  grid.textContent = '';

  if (items.length === 0) {
    grid.appendChild(createEl('p', 'stat-sub', 'No matching safety tips found.'));
    return;
  }

  items.forEach((item) => {
    const card = createEl('article', 'safety-tip-card');
    card.appendChild(createEl('span', 'guide-category-tag', item.category));
    card.appendChild(createEl('h3', '', item.title));
    card.appendChild(createEl('p', 'law-meaning', item.tip));

    const actionBox = createEl('div', 'safety-tip-action');
    actionBox.append(
      createEl('strong', '', 'Quick Action: '),
      document.createTextNode(item.quickAction)
    );
    card.appendChild(actionBox);
    grid.appendChild(card);
  });
}

function renderReportingChannels(items = CYBERCRIME_REPORTING_CHANNELS) {
  const grid = $('reporting-grid');
  if (!grid) return;
  grid.textContent = '';

  if (items.length === 0) {
    grid.appendChild(createEl('p', 'stat-sub', 'No matching reporting channels found.'));
    return;
  }

  items.forEach((channel) => {
    const card = createEl('article', 'reporting-card');

    const top = createEl('div', 'reporting-card-top');
    top.appendChild(createEl('span', 'guide-category-tag', channel.region));
    top.appendChild(createEl('span', 'reporting-contact', channel.contact));

    card.append(
      top,
      createEl('h3', '', channel.title),
      createEl('p', 'law-meaning', channel.description)
    );

    const link = createEl('a', 'reporting-link', `Visit ${channel.urlLabel} →`);
    link.href = channel.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    card.appendChild(link);

    grid.appendChild(card);
  });
}

function renderFaqs(items = RECOVERY_FAQS) {
  const list = $('faq-list');
  if (!list) return;
  list.textContent = '';

  if (items.length === 0) {
    list.appendChild(createEl('p', 'stat-sub', 'No matching FAQs found.'));
    return;
  }

  items.forEach((faq, index) => {
    const details = createEl('details', 'faq-item');
    if (index === 0) details.open = true;
    const summary = createEl('summary', 'faq-question', faq.question);
    const answer = createEl('p', 'faq-answer', faq.answer);
    details.append(summary, answer);
    list.appendChild(details);
  });
}

function renderGuides(items = null) {
  const grid = $('guides-grid');
  grid.textContent = '';

  const q = state.searchQuery.trim().toLowerCase();
  const baseList = items || LEGAL_GUIDES.filter((g) =>
    !q ||
    g.title.toLowerCase().includes(q) ||
    g.summary.toLowerCase().includes(q) ||
    g.category.toLowerCase().includes(q)
  );
  const filtered = baseList.filter(
    (g) => state.selectedCategory === 'All' || g.category === state.selectedCategory
  );

  if (filtered.length === 0) {
    const empty = createEl('p', 'section-subtitle', 'No legal guides match your search. Try another keyword.');
    grid.appendChild(empty);
    return;
  }

  const bookmarks = new Set(state.activeUser?.bookmarks || []);

  filtered.forEach((guide) => {
    const card = createEl('article', 'guide-card');

    const top = createEl('div', 'guide-card-top');
    top.appendChild(createEl('span', 'guide-category-tag', guide.category));
    if (bookmarks.has(guide.id)) {
      top.appendChild(createEl('span', 'verified-pill', 'Saved'));
    }

    const title = createEl('h3', '', guide.title);
    const summary = createEl('p', '', guide.summary);

    const actions = createEl('div', 'guide-card-actions');
    const readBtn = createEl('button', 'btn btn-outline', 'Read Guide');
    readBtn.type = 'button';
    readBtn.addEventListener('click', () => openGuideModal(guide.id));
    actions.appendChild(readBtn);

    card.append(top, title, summary, actions);
    grid.appendChild(card);
  });
}

function openGuideModal(guideId) {
  const guide = state.managedContent.guides.find((g) => g.id === guideId);
  if (!guide) return;

  state.activeGuideId = guideId;
  $('modal-category').textContent = guide.category;
  $('modal-title').textContent = guide.title;
  $('modal-summary').textContent = guide.summary;

  const rightsList = $('modal-rights');
  rightsList.textContent = '';
  guide.rights.forEach((r) => rightsList.appendChild(createEl('li', '', r)));

  const stepsList = $('modal-steps');
  stepsList.textContent = '';
  guide.steps.forEach((s) => stepsList.appendChild(createEl('li', '', s)));

  updateModalBookmarkButton();
  $('guide-modal').classList.remove('hidden');
}

function updateModalBookmarkButton() {
  const btn = $('modal-bookmark-btn');
  if (!state.activeUser) {
    btn.textContent = 'Sign in to Save';
    return;
  }
  const isSaved = state.activeUser.bookmarks.includes(state.activeGuideId);
  btn.textContent = isSaved ? 'Remove Bookmark' : 'Save Guide';
}

function closeGuideModal() {
  $('guide-modal').classList.add('hidden');
  state.activeGuideId = null;
}

// ---------- Dashboard View ----------
function renderDashboard() {
  const user = state.activeUser;
  if (!user) return;

  $('account-avatar-lg').textContent = user.fullName.trim().charAt(0).toUpperCase() || 'U';
  $('account-heading').textContent = user.fullName;
  $('account-email').textContent = user.email;
  $('recovery-email-display').textContent = user.email;
  $('saved-count').textContent = String(user.bookmarks.length);

  if (user.createdAt) {
    const dateLabel = new Date(user.createdAt).toLocaleDateString();
    $('account-created-pill').textContent = `Joined ${dateLabel}`;
  }

  renderChecklist(user);
  renderAssessment(user);
  renderMissingActionsReport(user);
  renderProgressDashboard(user);
  renderSavedChecklists(user);

  const list = $('saved-guides-list');
  list.textContent = '';

  if (user.bookmarks.length === 0) {
    list.appendChild(createEl('p', 'section-subtitle', 'You have not bookmarked any legal guides yet.'));
    return;
  }

  user.bookmarks.forEach((id) => {
    const guide = LEGAL_GUIDES.find((g) => g.id === id);
    if (!guide) return;
    const item = createEl('div', 'saved-guide-item');
    item.appendChild(createEl('span', '', guide.title));
    const openBtn = createEl('button', 'btn btn-outline', 'Open');
    openBtn.type = 'button';
    openBtn.addEventListener('click', () => openGuideModal(guide.id));
    item.appendChild(openBtn);
    list.appendChild(item);
  });
}

function renderChecklist(user) {
  const completedSet = new Set(user.checklist || []);
  const total = RECOVERY_CHECKLIST_ITEMS.length;
  const completedCount = RECOVERY_CHECKLIST_ITEMS.filter((item) => completedSet.has(item.id)).length;
  const percent = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  $('checklist-percent').textContent = `${percent}%`;
  $('checklist-fraction').textContent = `${completedCount} of ${total} completed`;
  $('checklist-progress-bar').style.width = `${percent}%`;
  $('checklist-status-pill').textContent = percent === 100 ? 'Ready' : 'In Progress';

  const chipsContainer = $('checklist-category-chips');
  if (chipsContainer) {
    chipsContainer.textContent = '';
    CHECKLIST_CATEGORIES.forEach((cat) => {
      const catItems =
        cat.id === 'all'
          ? RECOVERY_CHECKLIST_ITEMS
          : RECOVERY_CHECKLIST_ITEMS.filter((i) => i.category === cat.id);
      const catDone = catItems.filter((i) => completedSet.has(i.id)).length;
      const btn = createEl('button', 'chip-btn', `${cat.label} (${catDone}/${catItems.length})`);
      btn.type = 'button';
      if (state.selectedChecklistCategory === cat.id) btn.classList.add('active');
      btn.addEventListener('click', () => {
        state.selectedChecklistCategory = cat.id;
        renderChecklist(state.activeUser);
      });
      chipsContainer.appendChild(btn);
    });
  }

  const container = $('recovery-checklist');
  container.textContent = '';

  const visibleItems =
    state.selectedChecklistCategory === 'all'
      ? RECOVERY_CHECKLIST_ITEMS
      : RECOVERY_CHECKLIST_ITEMS.filter((item) => item.category === state.selectedChecklistCategory);

  visibleItems.forEach((item) => {
    const currentAnswer =
      (user.checklistAnswers && user.checklistAnswers[item.id]) ||
      (completedSet.has(item.id) ? 'yes' : '');

    const card = createEl(
      'div',
      `checklist-item-stack${currentAnswer ? ` status-${currentAnswer}` : ''}`
    );

    const content = createEl('div', 'checklist-content');
    const headRow = createEl('div', 'checklist-head-row');
    headRow.appendChild(createEl('span', 'checklist-phase', item.phase));
    if (currentAnswer === 'no') {
      headRow.appendChild(createEl('span', 'missing-flag flag-missing', 'Missing Action'));
    } else if (currentAnswer === 'unsure') {
      headRow.appendChild(createEl('span', 'missing-flag flag-verify', 'Needs Verification'));
    } else if (!currentAnswer) {
      headRow.appendChild(createEl('span', 'missing-flag flag-pending', 'Incomplete'));
    }
    content.appendChild(headRow);
    content.appendChild(createEl('span', 'checklist-title', item.title));
    content.appendChild(createEl('span', 'checklist-detail', item.detail));

    if (currentAnswer !== 'yes' && item.explanation) {
      const explainBox = createEl('div', 'checklist-explanation');
      const strong = createEl('strong', '', 'Why this matters: ');
      explainBox.append(strong, document.createTextNode(item.explanation));
      content.appendChild(explainBox);
    }

    const optionsGroup = createEl('div', 'answer-pill-group');
    [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'unsure', label: 'Not Sure' },
    ].forEach((opt) => {
      const btn = createEl('button', 'answer-pill-btn', opt.label);
      btn.type = 'button';
      if (currentAnswer === opt.value) {
        btn.classList.add(`selected-${opt.value}`);
      }
      btn.addEventListener('click', () => {
        const updated = auth.setChecklistAnswer(state.activeUser.email, item.id, opt.value);
        state.activeUser.checklist = updated.checklist;
        state.activeUser.checklistAnswers = updated.checklistAnswers;
        state.activeUser.completedFollowUps = auth.setFollowUpStatus(
          state.activeUser.email,
          item.id,
          opt.value === 'yes'
        );
        syncUserStateToBackend();
        renderChecklist(state.activeUser);
        renderMissingActionsReport(state.activeUser);
      });
      optionsGroup.appendChild(btn);
    });

    card.append(content, optionsGroup);
    container.appendChild(card);
  });
}

function renderAssessment(user) {
  const answers = user.assessment || {};
  const result = evaluateRecoveryAssessment(answers);

  const pill = $('assessment-level-pill');
  pill.textContent =
    result.answeredCount < result.totalCount
      ? `${result.answeredCount} / ${result.totalCount} Answered`
      : result.level;

  const list = $('assessment-questions');
  list.textContent = '';

  RECOVERY_ASSESSMENT_QUESTIONS.forEach((q) => {
    const card = createEl('div', 'assessment-card');
    card.appendChild(createEl('div', 'assessment-prompt', q.prompt));

    const optsWrap = createEl('div', 'assessment-options');
    q.options.forEach((opt) => {
      const btn = createEl('button', 'assessment-opt-btn', opt.label);
      btn.type = 'button';
      if (answers[q.id] === opt.value) {
        btn.classList.add('selected');
      }
      btn.addEventListener('click', () => {
        state.activeUser.assessment = auth.saveAssessmentAnswer(state.activeUser.email, q.id, opt.value);
        syncUserStateToBackend();
        renderAssessment(state.activeUser);
        renderMissingActionsReport(state.activeUser);
      });
      optsWrap.appendChild(btn);
    });

    card.appendChild(optsWrap);
    list.appendChild(card);
  });

  const recsBox = $('assessment-recommendations');
  recsBox.textContent = '';

  if (result.answeredCount === 0) {
    recsBox.classList.add('hidden');
    return;
  }

  recsBox.classList.remove('hidden');
  if (result.recommendations.length === 0 && result.answeredCount === result.totalCount) {
    recsBox.classList.add('safe');
    recsBox.appendChild(createEl('h3', '', 'Assessment Result: Well Protected'));
    recsBox.appendChild(
      createEl('p', '', 'Your recovery email, 2FA, session hygiene, and evidence readiness look solid.')
    );
    return;
  }

  recsBox.classList.remove('safe');
  recsBox.appendChild(createEl('h3', '', 'Recommended Priority Actions'));
  if (result.recommendations.length === 0) {
    recsBox.appendChild(createEl('p', '', 'Answer the remaining questions to complete your assessment.'));
    return;
  }

  const ul = createEl('ul');
  result.recommendations.forEach((rec) => ul.appendChild(createEl('li', '', rec)));
  recsBox.appendChild(ul);
}

function renderMissingActionsReport(user) {
  const report = analyzeMissingRecoveryActions({
    assessment: user.assessment || {},
    checklistAnswers: user.checklistAnswers || {},
  });

  $('recovery-score-value').textContent = `${report.readinessScore} / 100`;
  $('recovery-score-tier').textContent = report.scoreTier;
  $('missing-report-score').textContent = `${report.readinessScore} / 100`;
  $('missing-report-score-bar').style.width = `${report.readinessScore}%`;

  $('missing-report-status').textContent = report.status;
  $('missing-actions-summary').textContent =
    `${report.completedChecklistCount} of ${report.totalChecklistCount} checklist items completed · ${report.missingCount} missing action(s), ${report.verifyCount} item(s) needing verification.`;

  const list = $('missing-actions-list');
  list.textContent = '';

  const combined = [...report.missingActions, ...report.needsVerification];
  if (combined.length === 0) {
    list.appendChild(
      createEl(
        'p',
        'stat-sub',
        'No missing or unverified recovery actions detected from your current responses.'
      )
    );
    renderFollowUpChecklist(user);
    return;
  }

  combined.forEach((entry) => {
    const pKey = entry.priority.toLowerCase().split(' ')[0];
    const row = createEl('div', `missing-action-row priority-${pKey}`);
    const meta = createEl('div', 'missing-action-meta');
    meta.appendChild(createEl('span', 'missing-action-badge', entry.priority));
    meta.appendChild(createEl('span', '', `${entry.category} (${entry.source})`));
    row.appendChild(meta);
    row.appendChild(createEl('div', 'missing-action-text', entry.action));
    if (entry.explanation) {
      const explain = createEl('p', 'missing-action-explanation');
      const label = createEl('strong', '', 'Why this matters: ');
      explain.append(label, document.createTextNode(entry.explanation));
      row.appendChild(explain);
    }
    list.appendChild(row);
  });

  renderFollowUpChecklist(user);
  renderProgressDashboard(user);
}

function renderProgressDashboard(user) {
  const panel = $('progress-tracking-panel');
  if (!panel || !user) return;

  const summary = computeProgressSummary({
    checklistAnswers: user.checklistAnswers || {},
    assessment: user.assessment || {},
    completedFollowUps: user.completedFollowUps || [],
  });

  $('progress-overview-pill').textContent = `${summary.checklistPercent}% Complete`;
  $('tracker-completed-num').textContent = String(summary.completedChecklist);
  $('tracker-remaining-num').textContent = String(summary.remainingChecklist);
  $('tracker-missing-num').textContent = String(summary.needsActionChecklist);
  $('tracker-pending-followup-num').textContent = String(summary.pendingFollowUpCount);
  $('tracker-overall-ratio').textContent =
    `${summary.completedChecklist} completed · ${summary.remainingChecklist} remaining (of ${summary.totalChecklist})`;
  $('tracker-overall-bar').style.width = `${summary.checklistPercent}%`;

  const grid = $('category-progress-grid');
  grid.textContent = '';

  summary.categories.forEach((cat) => {
    const card = createEl('div', 'category-progress-card');
    const head = createEl('div', 'category-progress-head');
    head.appendChild(createEl('span', '', cat.label));
    head.appendChild(createEl('span', '', `${cat.percent}%`));

    const track = createEl('div', 'progress-track');
    const fill = createEl('div', 'progress-fill');
    fill.style.width = `${cat.percent}%`;
    track.appendChild(fill);

    const sub = createEl(
      'div',
      'category-progress-sub',
      `${cat.completed} completed · ${cat.remaining} remaining`
    );
    card.append(head, track, sub);
    grid.appendChild(card);
  });
}

function renderFollowUpChecklist(user) {
  const plan = generateFollowUpChecklist({
    assessment: user.assessment || {},
    checklistAnswers: user.checklistAnswers || {},
  });

  const completedFollowUps = new Set(user.completedFollowUps || []);
  const pendingItems = [];
  const completedItems = [];

  plan.items.forEach((item) => {
    if (completedFollowUps.has(item.id)) {
      completedItems.push(item);
    } else {
      pendingItems.push(item);
    }
  });

  // Also include checklist items explicitly marked 'yes' that were resolved
  const resolvedChecklistIds = new Set(
    Object.entries(user.checklistAnswers || {})
      .filter(([, ans]) => ans === 'yes')
      .map(([id]) => id)
  );
  RECOVERY_CHECKLIST_ITEMS.forEach((item) => {
    if (resolvedChecklistIds.has(item.id) && !completedItems.some((c) => c.id === item.id)) {
      completedItems.push({
        id: item.id,
        source: 'Checklist',
        category: item.phase,
        priority: 'Completed',
        tierKey: 'completed',
        timeframe: 'Done',
        action: `${item.title} — ${item.detail}`,
        explanation: item.explanation,
        canMarkDone: true,
      });
    }
  });

  $('followup-count-pill').textContent = `${pendingItems.length} Pending · ${completedItems.length} Completed`;

  const pillsWrap = $('followup-summary-pills');
  pillsWrap.textContent = '';
  [
    { key: 'immediate', label: `Immediate: ${pendingItems.filter((i) => i.tierKey === 'immediate').length}` },
    { key: 'today', label: `24 Hours: ${pendingItems.filter((i) => i.tierKey === 'today').length}` },
    { key: 'week', label: `This Week: ${pendingItems.filter((i) => i.tierKey === 'week').length}` },
    { key: 'verify', label: `Verify: ${pendingItems.filter((i) => i.tierKey === 'verify').length}` },
    { key: 'completed', label: `Completed: ${completedItems.length}` },
  ].forEach((p) => {
    pillsWrap.appendChild(createEl('span', `followup-pill tier-${p.key}`, p.label));
  });

  const list = $('followup-checklist-list');
  list.textContent = '';

  const renderItem = (item, isCompleted, stepLabel) => {
    const li = createEl(
      'li',
      `followup-item tier-${isCompleted ? 'completed' : item.tierKey}${isCompleted ? ' status-completed' : ''}`
    );

    const top = createEl('div', 'followup-item-top');
    const leftMeta = createEl('div', 'missing-action-meta');
    if (stepLabel) {
      leftMeta.appendChild(createEl('span', 'followup-step-num', stepLabel));
    }
    leftMeta.appendChild(
      createEl(
        'span',
        `followup-status-badge ${isCompleted ? 'is-completed' : 'is-pending'}`,
        isCompleted ? 'Completed' : 'Pending'
      )
    );
    if (!isCompleted) {
      leftMeta.appendChild(createEl('span', 'followup-timeframe', item.timeframe));
    }
    leftMeta.appendChild(createEl('span', '', `${item.category} (${item.source})`));
    top.appendChild(leftMeta);

    li.appendChild(top);
    li.appendChild(createEl('div', 'missing-action-text', item.action));

    if (!isCompleted && item.explanation) {
      const explain = createEl('p', 'missing-action-explanation');
      const strong = createEl('strong', '', 'Why this matters: ');
      explain.append(strong, document.createTextNode(item.explanation));
      li.appendChild(explain);
    }

    const actionsWrap = createEl('div', 'followup-btn-row');
    const toggleBtn = createEl(
      'button',
      isCompleted ? 'btn btn-outline followup-action-btn' : 'btn btn-primary followup-action-btn',
      isCompleted ? 'Mark Pending' : 'Mark Completed'
    );
    toggleBtn.type = 'button';
    toggleBtn.addEventListener('click', () => {
      if (item.source === 'Checklist') {
        const nextAns = isCompleted ? 'no' : 'yes';
        const updated = auth.setChecklistAnswer(state.activeUser.email, item.id, nextAns);
        state.activeUser.checklist = updated.checklist;
        state.activeUser.checklistAnswers = updated.checklistAnswers;
        state.activeUser.completedFollowUps = auth.setFollowUpStatus(
          state.activeUser.email,
          item.id,
          !isCompleted
        );
        renderChecklist(state.activeUser);
      } else {
        state.activeUser.completedFollowUps = auth.setFollowUpStatus(
          state.activeUser.email,
          item.id,
          !isCompleted
        );
      }
      syncUserStateToBackend();
      renderMissingActionsReport(state.activeUser);
    });
    actionsWrap.appendChild(toggleBtn);
    li.appendChild(actionsWrap);

    list.appendChild(li);
  };

  if (pendingItems.length === 0 && completedItems.length === 0) {
    const empty = createEl(
      'li',
      'stat-sub',
      'No follow-up tasks right now. Answer assessment or checklist items above to generate your prioritized plan.'
    );
    list.appendChild(empty);
    return;
  }

  pendingItems.forEach((item, index) => renderItem(item, false, `Step ${index + 1}`));

  if (completedItems.length > 0) {
    const divider = createEl('li', 'followup-section-divider', `Completed Actions (${completedItems.length})`);
    list.appendChild(divider);
    completedItems.forEach((item) => renderItem(item, true, ''));
  }
}

function showSaveChecklistAlert(type, message) {
  const el = $('save-checklist-alert');
  if (!el) return;
  el.className = `alert ${type}`;
  el.textContent = message;
  el.classList.remove('hidden');
}

async function renderSavedChecklists(user) {
  const list = $('saved-checklists-list');
  const sourcePill = $('db-source-pill');
  if (!list || !user) return;

  const { source, checklists } = await listSavedChecklists(user.email, user.uid || '');
  if (sourcePill) {
    sourcePill.textContent =
      source === 'firebase'
        ? 'Firebase Firestore'
        : source === 'database'
          ? 'Server Database'
          : 'Local Backup';
  }

  list.textContent = '';
  if (checklists.length === 0) {
    list.appendChild(
      createEl('p', 'stat-sub', 'No saved personal recovery checklists yet. Use the form above to save a snapshot.')
    );
    return;
  }

  checklists.forEach((entry) => {
    const card = createEl('div', 'saved-snapshot-card');

    if (state.editingChecklistId === entry.id) {
      const form = createEl('form', 'saved-edit-form');

      const titleInput = createEl('input', 'form-input');
      titleInput.type = 'text';
      titleInput.value = entry.title;
      titleInput.maxLength = 120;
      titleInput.required = true;
      titleInput.setAttribute('aria-label', 'Edit checklist title');

      const notesInput = createEl('input', 'form-input');
      notesInput.type = 'text';
      notesInput.value = entry.notes || '';
      notesInput.maxLength = 500;
      notesInput.placeholder = 'Optional notes';
      notesInput.setAttribute('aria-label', 'Edit checklist notes');

      const syncLabel = createEl('label', 'checkbox-label');
      const syncCheckbox = document.createElement('input');
      syncCheckbox.type = 'checkbox';
      syncCheckbox.checked = false;
      syncLabel.append(
        syncCheckbox,
        createEl('span', '', 'Also update with my current dashboard answers & score')
      );

      const editActions = createEl('div', 'saved-snapshot-actions');
      const saveBtn = createEl('button', 'btn btn-primary followup-action-btn', 'Save Changes');
      saveBtn.type = 'submit';
      const cancelBtn = createEl('button', 'btn btn-outline followup-action-btn', 'Cancel');
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', () => {
        state.editingChecklistId = null;
        renderSavedChecklists(state.activeUser);
      });
      editActions.append(saveBtn, cancelBtn);

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const payload = {
            uid: state.activeUser.uid || '',
            email: state.activeUser.email,
            title: titleInput.value,
            notes: notesInput.value,
          };
          if (syncCheckbox.checked) {
            const report = analyzeMissingRecoveryActions({
              assessment: state.activeUser.assessment || {},
              checklistAnswers: state.activeUser.checklistAnswers || {},
            });
            payload.readinessScore = report.readinessScore;
            payload.scoreTier = report.scoreTier;
            payload.completedCount = report.completedChecklistCount;
            payload.totalCount = report.totalChecklistCount;
            payload.checklistAnswers = state.activeUser.checklistAnswers || {};
            payload.assessment = state.activeUser.assessment || {};
            payload.completedFollowUps = state.activeUser.completedFollowUps || [];
          }

          const res = await updateSavedChecklist(entry.id, payload);
          state.editingChecklistId = null;
          showSaveChecklistAlert(
            'success',
            res.source === 'firebase'
              ? `Updated "${res.checklist.title}" in Firebase Firestore.`
              : res.source === 'database'
                ? `Updated "${res.checklist.title}" in the database.`
                : `Updated "${res.checklist.title}" in local backup.`
          );
          await renderSavedChecklists(state.activeUser);
        } catch (err) {
          showSaveChecklistAlert('error', err.message || 'Could not update checklist.');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Changes';
        }
      });

      form.append(titleInput, notesInput, syncLabel, editActions);
      card.appendChild(form);
      list.appendChild(card);
      return;
    }

    const top = createEl('div', 'saved-snapshot-top');
    top.appendChild(createEl('span', 'saved-snapshot-title', entry.title));
    top.appendChild(createEl('span', 'info-pill', `${entry.readinessScore} / 100 · ${entry.scoreTier}`));

    const dateText = entry.savedAt ? new Date(entry.savedAt).toLocaleString() : 'Saved';
    const updatedSuffix = entry.updatedAt
      ? ` · Updated ${new Date(entry.updatedAt).toLocaleString()}`
      : '';
    const meta = createEl(
      'div',
      'saved-snapshot-meta',
      `${entry.completedCount} of ${entry.totalCount} checklist items completed · Saved ${dateText}${updatedSuffix}`
    );

    card.append(top, meta);
    if (entry.notes) {
      card.appendChild(createEl('p', 'saved-snapshot-notes', entry.notes));
    }

    const actions = createEl('div', 'saved-snapshot-actions');
    const loadBtn = createEl('button', 'btn btn-outline followup-action-btn', 'Load Snapshot');
    loadBtn.type = 'button';
    loadBtn.addEventListener('click', () => {
      // Restore checklist answers, assessment answers, and follow-up statuses
      RECOVERY_CHECKLIST_ITEMS.forEach((item) => {
        const savedAns = entry.checklistAnswers?.[item.id];
        if (savedAns) {
          auth.setChecklistAnswer(state.activeUser.email, item.id, savedAns);
        }
      });
      RECOVERY_ASSESSMENT_QUESTIONS.forEach((q) => {
        const savedQ = entry.assessment?.[q.id];
        if (savedQ) {
          auth.saveAssessmentAnswer(state.activeUser.email, q.id, savedQ);
        }
      });
      const completedSet = new Set(entry.completedFollowUps || []);
      const allIds = [
        ...RECOVERY_CHECKLIST_ITEMS.map((i) => i.id),
        ...RECOVERY_ASSESSMENT_QUESTIONS.map((q) => q.id),
      ];
      allIds.forEach((id) => {
        auth.setFollowUpStatus(state.activeUser.email, id, completedSet.has(id));
      });

      const refreshed = auth.getActiveSession();
      if (refreshed) state.activeUser = refreshed.user;
      renderChecklist(state.activeUser);
      renderAssessment(state.activeUser);
      renderMissingActionsReport(state.activeUser);
      showSaveChecklistAlert('info', `Loaded "${entry.title}" into your dashboard.`);
    });

    const editBtn = createEl('button', 'btn btn-outline followup-action-btn', 'Edit');
    editBtn.type = 'button';
    editBtn.addEventListener('click', () => {
      state.editingChecklistId = entry.id;
      renderSavedChecklists(state.activeUser);
    });

    const delBtn = createEl('button', 'btn btn-ghost followup-action-btn', 'Delete');
    delBtn.type = 'button';
    delBtn.addEventListener('click', async () => {
      await deleteSavedChecklist(entry.id, state.activeUser.email, state.activeUser.uid || '');
      renderSavedChecklists(state.activeUser);
      showSaveChecklistAlert('info', `Deleted "${entry.title}".`);
    });

    actions.append(loadBtn, editBtn, delBtn);
    card.appendChild(actions);
    list.appendChild(card);
  });
}

function initSaveChecklistForm() {
  const form = $('save-checklist-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeUser) return;

    const btn = $('save-checklist-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      const report = analyzeMissingRecoveryActions({
        assessment: state.activeUser.assessment || {},
        checklistAnswers: state.activeUser.checklistAnswers || {},
      });

      const res = await savePersonalChecklist({
        uid: state.activeUser.uid || '',
        email: state.activeUser.email,
        title: $('checklist-save-title').value,
        notes: $('checklist-save-notes').value,
        readinessScore: report.readinessScore,
        scoreTier: report.scoreTier,
        completedCount: report.completedChecklistCount,
        totalCount: report.totalChecklistCount,
        checklistAnswers: state.activeUser.checklistAnswers || {},
        assessment: state.activeUser.assessment || {},
        completedFollowUps: state.activeUser.completedFollowUps || [],
      });

      form.reset();
      showSaveChecklistAlert(
        'success',
        res.source === 'firebase'
          ? `Saved "${res.checklist.title}" to Firebase Firestore.`
          : res.source === 'database'
            ? `Saved "${res.checklist.title}" to the database.`
            : `Server offline — saved "${res.checklist.title}" to local backup.`
      );
      await renderSavedChecklists(state.activeUser);
    } catch (err) {
      showSaveChecklistAlert('error', err.message || 'Could not save checklist.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save to Database';
    }
  });
}

function showAdminAlert(type, message) {
  const el = $('admin-alert');
  if (!el) return;
  el.className = `alert ${type}`;
  el.textContent = message;
  el.classList.remove('hidden');
}

function syncHubAfterContentChange() {
  renderGuides(state.managedContent.guides);
  renderCyberEducation(state.managedContent.education);
  renderFaqs(state.managedContent.faqs);
  if (state.searchQuery.trim()) {
    const results = searchAllGuidance(state.searchQuery, state.managedContent);
    renderGuides(results.guides);
    renderCyberEducation(results.education);
    renderFaqs(results.faqs);
  }
}

function renderAdminForm() {
  const form = $('admin-content-form');
  if (!form) return;
  form.textContent = '';

  const type = state.adminTab;
  const list = state.managedContent[type] || [];
  const editing = state.adminEditId ? list.find((i) => i.id === state.adminEditId) : null;

  const heading = createEl(
    'h3',
    '',
    editing
      ? `Edit ${type === 'guides' ? 'Legal Guide' : type === 'faqs' ? 'FAQ' : 'Educational Resource'}`
      : `Add New ${type === 'guides' ? 'Legal Guide' : type === 'faqs' ? 'FAQ' : 'Educational Resource'}`
  );
  form.appendChild(heading);

  const makeInput = (id, placeholder, value = '') => {
    const inp = createEl('input', 'form-input');
    inp.type = 'text';
    inp.id = id;
    inp.placeholder = placeholder;
    inp.value = value;
    return inp;
  };
  const makeTextarea = (id, placeholder, value = '') => {
    const ta = createEl('textarea', 'admin-textarea');
    ta.id = id;
    ta.placeholder = placeholder;
    ta.value = value;
    return ta;
  };

  if (type === 'guides') {
    const cat = makeInput('adm-category', 'Category (e.g., Cyber & Digital)', editing?.category || '');
    const title = makeInput('adm-title', 'Guide title', editing?.title || '');
    title.required = true;
    const summary = makeTextarea('adm-summary', 'Plain-language summary', editing?.summary || '');
    summary.required = true;
    const rights = makeTextarea('adm-rights', 'Key rights (one per line)', (editing?.rights || []).join('\n'));
    const steps = makeTextarea('adm-steps', 'Recovery steps (one per line)', (editing?.steps || []).join('\n'));
    form.append(cat, title, summary, rights, steps);
  } else if (type === 'faqs') {
    const q = makeInput('adm-question', 'FAQ question', editing?.question || '');
    q.required = true;
    const a = makeTextarea('adm-answer', 'Clear, simple answer', editing?.answer || '');
    a.required = true;
    form.append(q, a);
  } else {
    const topic = makeInput('adm-topic', 'Topic tag (e.g., Online Fraud)', editing?.topic || '');
    const title = makeInput('adm-title', 'Resource title', editing?.title || '');
    title.required = true;
    const summary = makeTextarea('adm-summary', 'Educational summary', editing?.summary || '');
    summary.required = true;
    const warn = makeTextarea('adm-warn', 'Warning signs (one per line)', (editing?.warningSigns || []).join('\n'));
    const best = makeTextarea('adm-best', 'Protective practices (one per line)', (editing?.bestPractices || []).join('\n'));
    form.append(topic, title, summary, warn, best);
  }

  const btnRow = createEl('div', 'saved-snapshot-actions');
  const submitBtn = createEl('button', 'btn btn-primary followup-action-btn', editing ? 'Save Changes' : 'Add Item');
  submitBtn.type = 'submit';
  btnRow.appendChild(submitBtn);

  if (editing) {
    const cancelBtn = createEl('button', 'btn btn-outline followup-action-btn', 'Cancel Edit');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', () => {
      state.adminEditId = null;
      renderAdminDashboard();
    });
    btnRow.appendChild(cancelBtn);
  }
  form.appendChild(btnRow);

  form.onsubmit = async (e) => {
    e.preventDefault();
    let payload;
    if (type === 'guides') {
      payload = {
        category: $('adm-category').value.trim() || 'Cyber & Digital',
        title: $('adm-title').value.trim(),
        summary: $('adm-summary').value.trim(),
        rights: $('adm-rights').value.split('\n').map((s) => s.trim()).filter(Boolean),
        steps: $('adm-steps').value.split('\n').map((s) => s.trim()).filter(Boolean),
      };
    } else if (type === 'faqs') {
      payload = {
        question: $('adm-question').value.trim(),
        answer: $('adm-answer').value.trim(),
      };
    } else {
      payload = {
        topic: $('adm-topic').value.trim() || 'Cyber Safety',
        title: $('adm-title').value.trim(),
        summary: $('adm-summary').value.trim(),
        warningSigns: $('adm-warn').value.split('\n').map((s) => s.trim()).filter(Boolean),
        bestPractices: $('adm-best').value.split('\n').map((s) => s.trim()).filter(Boolean),
      };
    }

    try {
      if (editing) {
        const res = await updateContentItem(type, editing.id, payload, state.managedContent);
        const idx = state.managedContent[type].findIndex((i) => i.id === editing.id);
        if (idx !== -1) state.managedContent[type][idx] = res.item;
        state.contentSource = res.source;
        state.adminEditId = null;
        showAdminAlert('success', 'Content item updated.');
      } else {
        const res = await createContentItem(type, payload, state.managedContent);
        state.managedContent[type].unshift(res.item);
        state.contentSource = res.source;
        showAdminAlert('success', 'New content item added.');
      }
      syncHubAfterContentChange();
      renderAdminDashboard();
    } catch (err) {
      showAdminAlert('error', err.message || 'Could not save content item.');
    }
  };
}

function renderAdminDashboard() {
  const counts = $('admin-count-guides');
  if (!counts) return;

  $('admin-source-pill').textContent = state.contentSource === 'server' ? 'Server Storage' : 'Local Storage';
  $('admin-count-guides').textContent = String(state.managedContent.guides.length);
  $('admin-count-faqs').textContent = String(state.managedContent.faqs.length);
  $('admin-count-education').textContent = String(state.managedContent.education.length);

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-admin-tab') === state.adminTab);
  });

  renderAdminForm();

  const list = $('admin-items-list');
  list.textContent = '';
  const type = state.adminTab;
  const items = state.managedContent[type] || [];

  if (items.length === 0) {
    list.appendChild(createEl('p', 'stat-sub', 'No items in this section yet.'));
    return;
  }

  items.forEach((item) => {
    const card = createEl('div', 'admin-item-card');
    const tagText = type === 'guides' ? item.category : type === 'faqs' ? 'FAQ' : item.topic;
    card.appendChild(createEl('span', 'guide-category-tag', tagText));
    card.appendChild(createEl('div', 'saved-snapshot-title', type === 'faqs' ? item.question : item.title));
    card.appendChild(createEl('p', 'saved-snapshot-notes', type === 'faqs' ? item.answer : item.summary));

    const actions = createEl('div', 'saved-snapshot-actions');
    const editBtn = createEl('button', 'btn btn-outline followup-action-btn', 'Edit');
    editBtn.type = 'button';
    editBtn.addEventListener('click', () => {
      state.adminEditId = item.id;
      renderAdminDashboard();
    });

    const delBtn = createEl('button', 'btn btn-ghost followup-action-btn', 'Delete');
    delBtn.type = 'button';
    delBtn.addEventListener('click', async () => {
      const res = await deleteContentItem(type, item.id, state.managedContent);
      state.managedContent[type] = state.managedContent[type].filter((x) => x.id !== item.id);
      state.contentSource = res.source;
      if (state.adminEditId === item.id) state.adminEditId = null;
      syncHubAfterContentChange();
      renderAdminDashboard();
      showAdminAlert('info', 'Item deleted.');
    });

    actions.append(editBtn, delBtn);
    card.appendChild(actions);
    list.appendChild(card);
  });
}

function initAdminHandlers() {
  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.adminTab = btn.getAttribute('data-admin-tab');
      state.adminEditId = null;
      renderAdminDashboard();
    });
  });
}

// ---------- Initialization ----------
async function init() {
  initTheme();

  try {
    if (isFirebaseConfigured()) {
      const fbUser = await firebaseGetCurrentUser();
      if (fbUser) state.activeUser = fbUser;
    } else {
      const me = await apiGetMe();
      if (me && me.ok && me.user) {
        state.activeUser = me.user;
      } else if (!me.unauthorized) {
        const active = auth.getActiveSession();
        if (active) state.activeUser = active.user;
      }
    }
  } catch {
    const active = auth.getActiveSession();
    if (active) state.activeUser = active.user;
  }
  updateAuthUI();

  // Global navigation delegation
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.getAttribute('data-nav');
      const authTab = el.getAttribute('data-auth-tab');
      navigateTo(target, { authTab });
    });
  });

  $('user-pill').addEventListener('click', () => navigateTo('dashboard'));

  initAuthHandlers();
  initSaveChecklistForm();
  initAdminHandlers();

  const cms = await loadManagedContent(state.managedContent);
  state.contentSource = cms.source;
  state.managedContent = cms.content;

  renderCategoryChips();
  renderGuides(state.managedContent.guides);
  renderRecoveryLaws();
  renderCyberEducation(state.managedContent.education);
  renderSafetyTips();
  renderReportingChannels();
  renderFaqs(state.managedContent.faqs);

function applyHubSearch() {
  const results = searchAllGuidance(state.searchQuery, state.managedContent);
  const bar = $('search-results-bar');
  const summary = $('search-results-summary');

  if (results.query) {
    bar.classList.remove('hidden');
    summary.textContent =
      results.totalMatches === 0
        ? `No results found for "${state.searchQuery.trim()}".`
        : `Found ${results.totalMatches} result(s) for "${state.searchQuery.trim()}" across guides (${results.guides.length}), laws (${results.laws.length}), education (${results.education.length}), safety tips (${results.safetyTips.length}), reporting (${results.reporting.length}), and FAQs (${results.faqs.length}).`;
  } else {
    bar.classList.add('hidden');
    summary.textContent = '';
  }

  renderGuides(results.guides);
  renderRecoveryLaws(results.laws);
  renderCyberEducation(results.education);
  renderSafetyTips(results.safetyTips);
  renderReportingChannels(results.reporting);
  renderFaqs(results.faqs);
}

  $('hub-search').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    applyHubSearch();
  });

  $('clear-search-btn').addEventListener('click', () => {
    state.searchQuery = '';
    $('hub-search').value = '';
    applyHubSearch();
  });

  $('modal-close').addEventListener('click', closeGuideModal);
  $('modal-done-btn').addEventListener('click', closeGuideModal);
  $('modal-backdrop').addEventListener('click', closeGuideModal);

  $('modal-bookmark-btn').addEventListener('click', () => {
    if (!state.activeUser) {
      closeGuideModal();
      navigateTo('auth', { authTab: 'login' });
      return;
    }
    state.activeUser.bookmarks = auth.toggleBookmark(state.activeUser.email, state.activeGuideId);
    syncUserStateToBackend();
    updateModalBookmarkButton();
    renderGuides();
    if (state.currentView === 'dashboard') renderDashboard();
  });

  $('logout-btn').addEventListener('click', async () => {
    await firebaseLogout().catch(() => {});
    await apiLogout();
    auth.logout();
    state.activeUser = null;
    updateAuthUI();
    navigateTo('welcome');
  });
}

init();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-fatal if service workers are unavailable
    });
  });
}
