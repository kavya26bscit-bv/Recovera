import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AuthService,
  createMemoryStorage,
  evaluatePasswordStrength,
  hashPassword,
  validateEmail,
  verifyPassword,
} from '../js/crypto-auth.js';
import {
  RECOVERY_CHECKLIST_ITEMS,
  analyzeMissingRecoveryActions,
  computeProgressSummary,
  evaluateRecoveryAssessment,
  generateFollowUpChecklist,
  searchAllGuidance,
} from '../js/legal-data.js';
import { ChecklistDatabase } from '../db/checklist-store.js';
import { ContentDatabase } from '../db/content-store.js';
import { isFirebaseConfigured } from '../js/firebase-config.js';

test('validateEmail normalizes and validates email formats', () => {
  const valid = validateEmail('  Alex.Morgan@Example.COM ');
  assert.equal(valid.valid, true);
  assert.equal(valid.email, 'alex.morgan@example.com');

  assert.equal(validateEmail('').valid, false);
  assert.equal(validateEmail('not-an-email').valid, false);
  assert.equal(validateEmail('user@domain').valid, false);
});

test('evaluatePasswordStrength enforces strong password policy', () => {
  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('abc').valid, false);
  assert.equal(evaluatePasswordStrength('Password1').valid, false); // missing special char

  const strong = evaluatePasswordStrength('Recovera#2026');
  assert.equal(strong.valid, true);
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Strong');
});

test('PBKDF2 hashPassword and verifyPassword use unique salts and verify accurately', async () => {
  const first = await hashPassword('Recovera#2026');
  const second = await hashPassword('Recovera#2026');

  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.hash, second.hash);
  assert.equal(await verifyPassword('Recovera#2026', first.salt, first.hash), true);
  assert.equal(await verifyPassword('WrongPass#2026', first.salt, first.hash), false);
});

test('AuthService registers user, prevents duplicates, and logs in with hashed password', async () => {
  const auth = new AuthService({
    persistentStorage: createMemoryStorage(),
    sessionStorage: createMemoryStorage(),
  });

  const reg = await auth.register({
    fullName: 'Alex Morgan',
    email: 'alex@recovera.org',
    password: 'Recovera#2026',
    confirmPassword: 'Recovera#2026',
  });

  assert.equal(reg.ok, true);
  assert.equal(reg.user.email, 'alex@recovera.org');
  assert.equal('passwordHash' in reg.user, false);

  const dup = await auth.register({
    fullName: 'Alex Morgan',
    email: 'ALEX@recovera.org',
    password: 'Recovera#2026',
    confirmPassword: 'Recovera#2026',
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.field, 'email');

  auth.logout();
  assert.equal(auth.getActiveSession(), null);

  const badLogin = await auth.login({
    email: 'alex@recovera.org',
    password: 'WrongPassword!1',
  });
  assert.equal(badLogin.ok, false);

  const goodLogin = await auth.login({
    email: 'alex@recovera.org',
    password: 'Recovera#2026',
    remember: false,
  });
  assert.equal(goodLogin.ok, true);
  assert.equal(auth.getActiveSession().user.email, 'alex@recovera.org');
});

test('AuthService locks out account after 5 consecutive failed attempts', async () => {
  const auth = new AuthService({
    persistentStorage: createMemoryStorage(),
    sessionStorage: createMemoryStorage(),
  });

  await auth.register({
    fullName: 'Samira Patel',
    email: 'samira@recovera.org',
    password: 'Recovera#2026',
    confirmPassword: 'Recovera#2026',
  });
  auth.logout();

  const baseTime = 1_000_000;
  for (let i = 0; i < 4; i++) {
    const res = await auth.login({
      email: 'samira@recovera.org',
      password: 'BadPassword!1',
      now: baseTime + i * 1000,
    });
    assert.equal(res.ok, false);
    assert.notEqual(res.locked, true);
  }

  const fifth = await auth.login({
    email: 'samira@recovera.org',
    password: 'BadPassword!1',
    now: baseTime + 4000,
  });
  assert.equal(fifth.ok, false);
  assert.equal(fifth.locked, true);

  // Even correct password is blocked during lockout window
  const duringLock = await auth.login({
    email: 'samira@recovera.org',
    password: 'Recovera#2026',
    now: baseTime + 10_000,
  });
  assert.equal(duringLock.ok, false);
  assert.equal(duringLock.locked, true);

  // Succeeds after 30s lockout expires
  const afterLock = await auth.login({
    email: 'samira@recovera.org',
    password: 'Recovera#2026',
    now: baseTime + 35_000,
  });
  assert.equal(afterLock.ok, true);
});

test('AuthService persists digital recovery checklist progress per user', async () => {
  const auth = new AuthService({
    persistentStorage: createMemoryStorage(),
    sessionStorage: createMemoryStorage(),
  });

  const reg = await auth.register({
    fullName: 'Jordan Lee',
    email: 'jordan@recovera.org',
    password: 'Recovera#2026',
    confirmPassword: 'Recovera#2026',
  });
  assert.deepEqual(reg.user.checklist, []);

  const afterAdd = auth.toggleChecklistItem('jordan@recovera.org', 'rec-email-2fa');
  assert.deepEqual(afterAdd, ['rec-email-2fa']);

  const afterSecond = auth.toggleChecklistItem('jordan@recovera.org', 'rec-backup-codes');
  assert.deepEqual(afterSecond, ['rec-email-2fa', 'rec-backup-codes']);

  // Verify persisted in active session user
  assert.deepEqual(auth.getActiveSession().user.checklist, ['rec-email-2fa', 'rec-backup-codes']);

  // Toggle off
  const afterRemove = auth.toggleChecklistItem('jordan@recovera.org', 'rec-email-2fa');
  assert.deepEqual(afterRemove, ['rec-backup-codes']);
});

test('AuthService and evaluateRecoveryAssessment persist and score structured assessment answers', async () => {
  const auth = new AuthService({
    persistentStorage: createMemoryStorage(),
    sessionStorage: createMemoryStorage(),
  });

  await auth.register({
    fullName: 'Taylor Kim',
    email: 'taylor@recovera.org',
    password: 'Recovera#2026',
    confirmPassword: 'Recovera#2026',
  });

  auth.saveAssessmentAnswer('taylor@recovera.org', 'q-access', 'no');
  auth.saveAssessmentAnswer('taylor@recovera.org', 'q-financial', 'yes');
  auth.saveAssessmentAnswer('taylor@recovera.org', 'q-2fa', 'no');
  auth.saveAssessmentAnswer('taylor@recovera.org', 'q-sessions', 'no');
  const saved = auth.saveAssessmentAnswer('taylor@recovera.org', 'q-evidence', 'no');

  assert.equal(auth.getActiveSession().user.assessment['q-access'], 'no');
  const highRisk = evaluateRecoveryAssessment(saved);
  assert.equal(highRisk.answeredCount, 5);
  assert.equal(highRisk.level, 'High Priority Action');
  assert.equal(highRisk.recommendations.length, 5);

  const safe = evaluateRecoveryAssessment({
    'q-access': 'yes',
    'q-financial': 'no',
    'q-2fa': 'yes',
    'q-sessions': 'yes',
    'q-evidence': 'yes',
  });
  assert.equal(safe.level, 'Well Protected');
  assert.equal(safe.recommendations.length, 0);

  const unsureRes = evaluateRecoveryAssessment({
    'q-access': 'unsure',
    'q-financial': 'unsure',
    'q-2fa': 'yes',
    'q-sessions': 'yes',
    'q-evidence': 'yes',
  });
  assert.equal(unsureRes.level, 'Moderate Priority');
  assert.equal(unsureRes.recommendations.length, 2);
});

test('AuthService setChecklistAnswer supports yes, no, and unsure options', async () => {
  const auth = new AuthService({
    persistentStorage: createMemoryStorage(),
    sessionStorage: createMemoryStorage(),
  });

  await auth.register({
    fullName: 'Casey Morgan',
    email: 'casey@recovera.org',
    password: 'Recovera#2026',
    confirmPassword: 'Recovera#2026',
  });

  const yesRes = auth.setChecklistAnswer('casey@recovera.org', 'rec-email-2fa', 'yes');
  assert.deepEqual(yesRes.checklist, ['rec-email-2fa']);
  assert.equal(yesRes.checklistAnswers['rec-email-2fa'], 'yes');

  const unsureRes = auth.setChecklistAnswer('casey@recovera.org', 'rec-backup-codes', 'unsure');
  assert.deepEqual(unsureRes.checklist, ['rec-email-2fa']);
  assert.equal(unsureRes.checklistAnswers['rec-backup-codes'], 'unsure');

  const noRes = auth.setChecklistAnswer('casey@recovera.org', 'rec-email-2fa', 'no');
  assert.deepEqual(noRes.checklist, []);
  assert.equal(noRes.checklistAnswers['rec-email-2fa'], 'no');
});

test('analyzeMissingRecoveryActions identifies missing and unverified actions across assessment and checklist', () => {
  const report = analyzeMissingRecoveryActions({
    assessment: {
      'q-access': 'no',
      'q-financial': 'yes',
      'q-2fa': 'unsure',
    },
    checklistAnswers: {
      'rec-email-2fa': 'yes',
      'rec-freeze-bank': 'no',
      'rec-revoke-sessions': 'unsure',
    },
  });

  assert.equal(report.status, 'Action Required');
  assert.equal(report.missingCount, 3); // q-access (no), q-financial (yes), rec-freeze-bank (no)
  assert.equal(report.verifyCount, 2); // q-2fa (unsure), rec-revoke-sessions (unsure)
  assert.ok(report.missingActions.some((a) => a.id === 'rec-freeze-bank' && a.category === 'Banking'));
  assert.ok(report.needsVerification.some((a) => a.id === 'rec-revoke-sessions' && a.category === 'Social Media'));
  assert.ok(report.missingActions.every((a) => typeof a.explanation === 'string' && a.explanation.length > 20));
  assert.ok(report.needsVerification.every((a) => typeof a.explanation === 'string' && a.explanation.length > 20));
  assert.ok(RECOVERY_CHECKLIST_ITEMS.every((item) => typeof item.explanation === 'string' && item.explanation.length > 20));

  const allYesChecklist = Object.fromEntries(
    RECOVERY_CHECKLIST_ITEMS.map((item) => [item.id, 'yes'])
  );
  const readyReport = analyzeMissingRecoveryActions({
    assessment: {
      'q-access': 'yes',
      'q-financial': 'no',
      'q-2fa': 'yes',
      'q-sessions': 'yes',
      'q-evidence': 'yes',
    },
    checklistAnswers: allYesChecklist,
  });

  assert.equal(readyReport.status, 'Strong Readiness');
  assert.equal(readyReport.readinessScore, 100);
  assert.equal(readyReport.scoreTier, 'Strong Readiness');
  assert.equal(readyReport.completedChecklistCount, RECOVERY_CHECKLIST_ITEMS.length);
  assert.equal(readyReport.missingCount, 0);
  assert.equal(readyReport.verifyCount, 0);
});

test('generateFollowUpChecklist sorts tasks by urgency and returns tier counts', () => {
  const plan = generateFollowUpChecklist({
    assessment: {
      'q-access': 'no',      // Critical (rank 1)
      'q-financial': 'yes',  // High (rank 2)
      'q-2fa': 'unsure',     // Verify (rank 4)
    },
    checklistAnswers: {
      'rec-freeze-bank': 'no',       // Action Needed (rank 3)
      'rec-revoke-sessions': 'unsure', // Verify (rank 4)
    },
  });

  assert.equal(plan.totalTasks, 5);
  assert.deepEqual(plan.counts, { immediate: 1, today: 1, week: 1, verify: 2 });
  assert.equal(plan.items[0].priority, 'Critical');
  assert.equal(plan.items[0].timeframe, 'Do Immediately');
  assert.equal(plan.items[1].priority, 'High');
  assert.equal(plan.items[1].timeframe, 'Within 24 Hours');
  assert.equal(plan.items[2].priority, 'Action Needed');
  assert.equal(plan.items[2].canMarkDone, true);
  assert.equal(plan.items[3].priority, 'Verify');
  assert.equal(plan.items[4].priority, 'Verify');
});

test('AuthService setFollowUpStatus persists completed and pending states per user', async () => {
  const auth = new AuthService({
    persistentStorage: createMemoryStorage(),
    sessionStorage: createMemoryStorage(),
  });

  await auth.register({
    fullName: 'Morgan Patel',
    email: 'morgan@recovera.org',
    password: 'Recovera#2026',
    confirmPassword: 'Recovera#2026',
  });

  const completed = auth.setFollowUpStatus('morgan@recovera.org', 'q-access', true);
  assert.deepEqual(completed, ['q-access']);

  const completedBoth = auth.setFollowUpStatus('morgan@recovera.org', 'rec-freeze-bank', true);
  assert.deepEqual(completedBoth, ['q-access', 'rec-freeze-bank']);
  assert.deepEqual(auth.getActiveSession().user.completedFollowUps, ['q-access', 'rec-freeze-bank']);

  // Mark one back as pending
  const afterPending = auth.setFollowUpStatus('morgan@recovera.org', 'q-access', false);
  assert.deepEqual(afterPending, ['rec-freeze-bank']);
  assert.deepEqual(auth.getActiveSession().user.completedFollowUps, ['rec-freeze-bank']);
});

test('ChecklistDatabase saves, isolates per user, lists, and deletes personal checklists', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'recovera-db-'));
  const dbPath = path.join(tmpDir, 'test-db.json');

  try {
    const db = new ChecklistDatabase(dbPath);
    const saved = db.save({
      email: 'Jordan@Recovera.org',
      title: 'Email & Banking Audit',
      notes: 'Enabled authenticator app',
      readinessScore: 73,
      scoreTier: 'Good Readiness',
      completedCount: 8,
      totalCount: 11,
      checklistAnswers: { 'rec-email-2fa': 'yes', 'rec-freeze-bank': 'no' },
      assessment: { 'q-access': 'yes' },
      completedFollowUps: ['rec-email-2fa'],
    });

    assert.ok(saved.id.startsWith('chk_'));
    assert.equal(saved.email, 'jordan@recovera.org');
    assert.equal(saved.readinessScore, 73);

    // Other user cannot see or delete Jordan's checklist
    assert.deepEqual(db.listByEmail('other@recovera.org'), []);
    assert.equal(db.remove(saved.id, 'other@recovera.org'), false);

    // Owner sees it persisted on disk
    const reloadedDb = new ChecklistDatabase(dbPath);
    const list = reloadedDb.listByEmail('jordan@recovera.org');
    assert.equal(list.length, 1);
    assert.equal(list[0].title, 'Email & Banking Audit');

    // Other user cannot update Jordan's checklist
    assert.equal(reloadedDb.update(saved.id, 'other@recovera.org', { title: 'Hacked' }), null);

    // Owner can edit and update title, notes, and score
    const updated = reloadedDb.update(saved.id, 'jordan@recovera.org', {
      title: 'Updated Email & Bank Audit',
      notes: 'Also enabled bank SMS alerts',
      readinessScore: 91,
      scoreTier: 'Strong Readiness',
    });
    assert.equal(updated.title, 'Updated Email & Bank Audit');
    assert.equal(updated.notes, 'Also enabled bank SMS alerts');
    assert.equal(updated.readinessScore, 91);
    assert.ok(updated.updatedAt);

    // Owner can delete it
    assert.equal(reloadedDb.remove(saved.id, 'jordan@recovera.org'), true);
    assert.deepEqual(reloadedDb.listByEmail('jordan@recovera.org'), []);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('searchAllGuidance finds matching entries across all legal and recovery sections', () => {
  const res = searchAllGuidance('SIM-swap');
  assert.ok(res.totalMatches >= 2);
  assert.ok(res.education.length >= 1);
  assert.ok(res.faqs.length >= 1);

  const empty = searchAllGuidance('zzzznonexistentterm123');
  assert.equal(empty.totalMatches, 0);
  assert.deepEqual(empty.guides, []);
  assert.deepEqual(empty.laws, []);

  const all = searchAllGuidance('');
  assert.ok(all.guides.length >= 6);
  assert.ok(all.laws.length >= 4);
  assert.ok(all.safetyTips.length >= 6);
  assert.ok(all.reporting.length >= 6);
  assert.ok(all.faqs.length >= 6);
});

test('computeProgressSummary calculates completed and remaining recovery actions per category', () => {
  const summary = computeProgressSummary({
    checklistAnswers: {
      'rec-email-2fa': 'yes',
      'rec-backup-codes': 'yes',
      'rec-freeze-bank': 'no',
      'rec-revoke-sessions': 'unsure',
    },
    assessment: {
      'q-access': 'no',
      'q-financial': 'yes',
    },
    completedFollowUps: ['q-access'],
  });

  assert.equal(summary.totalChecklist, 11);
  assert.equal(summary.completedChecklist, 2);
  assert.equal(summary.remainingChecklist, 9);
  assert.equal(summary.needsActionChecklist, 1);
  assert.equal(summary.verifyChecklist, 1);
  assert.equal(summary.checklistPercent, 18);

  const emailCat = summary.categories.find((c) => c.id === 'email');
  assert.equal(emailCat.completed, 2);
  assert.equal(emailCat.remaining, 1);
  assert.equal(emailCat.percent, 67);

  assert.equal(summary.completedFollowUpCount, 1);
  assert.equal(summary.pendingFollowUpCount, 3); // q-financial, rec-freeze-bank, rec-revoke-sessions
});

test('isFirebaseConfigured detects placeholder vs real Firebase configs', () => {
  assert.equal(isFirebaseConfigured(), false);
  assert.equal(
    isFirebaseConfigured({
      apiKey: 'AIzaSyTestKey123',
      authDomain: 'recovera-demo.firebaseapp.com',
      projectId: 'recovera-demo',
      appId: '1:123456:web:abcdef',
    }),
    true
  );
  assert.equal(
    isFirebaseConfigured({
      apiKey: 'YOUR_FIREBASE_API_KEY',
      authDomain: 'recovera-demo.firebaseapp.com',
      projectId: 'recovera-demo',
      appId: '1:123456:web:abcdef',
    }),
    false
  );
});

test('ContentDatabase manages guides, faqs, and educational resources with CRUD persistence', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'recovera-cms-'));
  const cmsPath = path.join(tmpDir, 'content.json');

  try {
    const cms = new ContentDatabase(cmsPath);
    const initial = cms.getAll();
    assert.ok(initial.guides.length >= 6);
    assert.ok(initial.faqs.length >= 6);
    assert.ok(initial.education.length >= 4);

    // Create FAQ
    const addedFaq = cms.add('faqs', {
      question: 'Can I recover a hacked email without a backup phone?',
      answer: 'Use your offline backup codes or the provider official identity recovery form.',
    });
    assert.ok(addedFaq.id.startsWith('faq_'));

    // Update FAQ
    const updatedFaq = cms.update('faqs', addedFaq.id, {
      answer: 'Use offline backup codes or complete the official account recovery flow.',
    });
    assert.equal(updatedFaq.answer.includes('official account recovery'), true);
    assert.ok(updatedFaq.updatedAt);

    // Persisted on reload
    const reloaded = new ContentDatabase(cmsPath);
    assert.ok(reloaded.getAll().faqs.some((f) => f.id === addedFaq.id));

    // Delete FAQ
    assert.equal(reloaded.remove('faqs', addedFaq.id), true);
    assert.equal(reloaded.getAll().faqs.some((f) => f.id === addedFaq.id), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
