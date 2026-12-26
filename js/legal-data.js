export const LEGAL_CATEGORIES = [
  'All',
  'Consumer Rights',
  'Cyber & Digital',
  'Identity & Security',
  'Workplace',
  'Housing & Tenant',
  'Financial Recovery',
];

export const LEGAL_GUIDES = [
  {
    id: 'consumer-refund-dispute',
    category: 'Consumer Rights',
    title: 'Defective Goods & Unfair Refund Refusals',
    summary:
      'Know your statutory right to repair, replacement, or full refund when a product is faulty, unsafe, or materially different from its description.',
    rights: [
      'Right to receive goods that are of satisfactory quality and fit for purpose.',
      'No-refund store signs cannot override mandatory consumer protection laws.',
      'Right to escalate unresolved disputes to consumer protection forums or payment chargebacks.',
    ],
    steps: [
      'Preserve receipts, order confirmations, and photos or videos of the defect.',
      'Send a written refund or replacement request to the seller with a clear 7-day deadline.',
      'If unpaid or refused, initiate a card/bank chargeback and file a consumer helpline complaint.',
    ],
  },
  {
    id: 'cyber-fraud-recovery',
    category: 'Cyber & Digital',
    title: 'Online Payment Fraud & Phishing Response',
    summary:
      'Immediate containment and legal reporting steps if you experience unauthorized digital transactions, phishing, or identity compromise.',
    rights: [
      'Zero or limited liability protection when unauthorized transactions are reported promptly.',
      'Right to request an immediate bank freeze and transaction trace.',
      'Right to file an official cybercrime report for investigation and recovery.',
    ],
    steps: [
      'Freeze affected bank accounts/cards immediately via your bank’s emergency helpline.',
      'Capture screenshots of fraudulent messages, URLs, and transaction IDs.',
      'Report the incident to your national cybercrime portal and obtain a reference number for your bank.',
    ],
  },
  {
    id: 'workplace-unpaid-wages',
    category: 'Workplace',
    title: 'Unpaid Wages & Wrongful Withholding',
    summary:
      'Understand your entitlement to timely wages, written pay statements, and lawful notice or severance terms.',
    rights: [
      'Right to receive agreed compensation on scheduled pay dates.',
      'Employers cannot make unlawful deductions without written consent or statutory authority.',
      'Protection against retaliation for raising legitimate wage claims.',
    ],
    steps: [
      'Compile employment contracts, timesheets, payslips, and written communications.',
      'Submit a polite, dated written demand to HR or payroll requesting payment.',
      'Escalate to the local labor commissioner or employment tribunal if unpaid after the notice period.',
    ],
  },
  {
    id: 'tenant-security-deposit',
    category: 'Housing & Tenant',
    title: 'Security Deposit Return & Fair Deductions',
    summary:
      'Clarify what landlords can and cannot deduct from your rental security deposit and how to recover wrongfully withheld funds.',
    rights: [
      'Normal wear and tear cannot be charged against your security deposit.',
      'Right to an itemized written statement for any legitimate repair deductions.',
      'Right to timely return of the deposit balance after vacating the property.',
    ],
    steps: [
      'Take timestamped move-in and move-out photos of every room and utility meter.',
      'Request an itemized deduction breakdown in writing if any amount is withheld.',
      'Send a formal demand letter and file in small claims or housing authority if unresolved.',
    ],
  },
  {
    id: 'digital-privacy-data',
    category: 'Cyber & Digital',
    title: 'Personal Data Misuse & Consent Rights',
    summary:
      'Learn how data protection principles let you access, correct, or request deletion of personal information held by organizations.',
    rights: [
      'Right to know what personal data is collected and why it is processed.',
      'Right to withdraw consent for marketing or non-essential data sharing.',
      'Right to request correction or erasure of inaccurate or unlawfully held data.',
    ],
    steps: [
      'Locate the organization’s Privacy Officer or Data Protection contact email.',
      'Submit a written Data Access or Deletion Request specifying your account details.',
      'Escalate to the relevant data protection regulator if ignored beyond the statutory window.',
    ],
  },
  {
    id: 'debt-collection-harassment',
    category: 'Financial Recovery',
    title: 'Fair Debt Collection & Anti-Harassment',
    summary:
      'Know the legal boundaries collectors must respect — including prohibitions on threats, late-night calls, and third-party shaming.',
    rights: [
      'Right to written validation of any alleged debt before making payment.',
      'Protection from abusive language, threats of arrest, or contacting your employer/family.',
      'Right to request communication in writing only.',
    ],
    steps: [
      'Keep a call log with dates, times, caller names, and recordings where lawful.',
      'Send a written Debt Validation Request asking for the original creditor and balance breakdown.',
      'Report abusive collectors to financial ombudsmen and consumer protection regulators.',
    ],
  },
  {
    id: 'identity-theft-protection',
    category: 'Identity & Security',
    title: 'Identity Theft & Account Impersonation',
    summary:
      'Recognize when someone misuses your name, phone number, or government ID to open accounts or impersonate you, and learn how to contain the damage.',
    rights: [
      'Right to request immediate closure of fraudulent accounts opened in your name.',
      'Right to place fraud alerts on credit and financial profiles.',
      'Right to obtain an official cybercrime or police report to clear false liabilities.',
    ],
    steps: [
      'Check bank statements, credit reports, and mobile SIM activity for unrecognized accounts.',
      'Notify affected banks, telecom providers, and credit bureaus in writing with your ID.',
      'File an identity theft report with cybercrime authorities and keep the reference number.',
    ],
  },
  {
    id: 'digital-account-security',
    category: 'Identity & Security',
    title: 'Digital Account Security & Takeover Defense',
    summary:
      'Practical security habits and legal-readiness steps to harden email, banking, and social accounts against credential stuffing and phishing.',
    rights: [
      'Right to expect reasonable security safeguards and breach notifications from service providers.',
      'Right to revoke third-party app permissions and terminate unauthorized sessions.',
      'Right to recover verified ownership through official platform grievance channels.',
    ],
    steps: [
      'Replace reused passwords with unique passphrases and enable app-based 2FA.',
      'Audit connected devices, recovery emails, and phone numbers on all critical accounts.',
      'Store offline backup codes securely and review login alerts regularly.',
    ],
  },
];

export const CHECKLIST_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'email', label: 'Email' },
  { id: 'social', label: 'Social Media' },
  { id: 'banking', label: 'Banking' },
  { id: 'other', label: 'Other Digital Accounts' },
];

export const RECOVERY_CHECKLIST_ITEMS = [
  {
    id: 'rec-email-2fa',
    category: 'email',
    phase: 'Email',
    title: 'Enable app-based 2FA on primary recovery email',
    detail: 'Protect your main email with an authenticator app rather than SMS.',
    explanation: 'Your email resets passwords for almost all other accounts. App-based 2FA stops attackers even if they steal your password or hijack your phone number.',
  },
  {
    id: 'rec-backup-codes',
    category: 'email',
    phase: 'Email',
    title: 'Store offline backup recovery codes securely',
    detail: 'Keep single-use recovery codes in a safe offline location.',
    explanation: 'If you lose your phone or authenticator app, backup codes let you unlock your account quickly without waiting on lengthy support reviews.',
  },
  {
    id: 'rec-email-forwarding',
    category: 'email',
    phase: 'Email',
    title: 'Check email forwarding rules & recovery addresses',
    detail: 'Ensure attackers have not added hidden auto-forwarding filters.',
    explanation: 'Attackers sometimes hide forwarding rules so they keep receiving your password-reset emails and bank alerts even after you change your password.',
  },
  {
    id: 'rec-revoke-sessions',
    category: 'social',
    phase: 'Social Media',
    title: 'Sign out unknown active sessions & revoke third-party apps',
    detail: 'Remove unfamiliar devices and OAuth app permissions immediately.',
    explanation: 'Signed-in devices and connected apps can keep accessing your account in the background even after a password change.',
  },
  {
    id: 'rec-social-alerts',
    category: 'social',
    phase: 'Social Media',
    title: 'Enable login alerts & verify linked phone/email',
    detail: 'Get notified of unrecognized logins and lock down profile recovery.',
    explanation: 'Instant alerts warn you the moment someone tries to sign in, giving you time to lock them out before they impersonate you.',
  },
  {
    id: 'rec-password-audit',
    category: 'banking',
    phase: 'Banking',
    title: 'Use unique passwords for banking and payment accounts',
    detail: 'Never reuse passwords across financial, email, and social accounts.',
    explanation: 'If a shopping or social site has a data leak, hackers try that same password on banking apps. Unique passwords block that chain reaction.',
  },
  {
    id: 'rec-freeze-bank',
    category: 'banking',
    phase: 'Banking',
    title: 'Save bank fraud helpline for instant card/account freeze',
    detail: 'Prompt reporting limits unauthorized transaction liability.',
    explanation: 'Reporting fraud fast helps freeze stolen funds and protects you under limited-liability rules for unauthorized transactions.',
  },
  {
    id: 'rec-credit-alert',
    category: 'banking',
    phase: 'Banking',
    title: 'Enable transaction alerts & monitor account statements',
    detail: 'Watch for follow-up unauthorized debits over the next 90 days.',
    explanation: 'Fraudsters often test small charges before taking larger amounts. Real-time alerts help you spot and stop them immediately.',
  },
  {
    id: 'rec-evidence-log',
    category: 'other',
    phase: 'Other Digital Accounts',
    title: 'Log unauthorized transactions, URLs, and timestamps',
    detail: 'Capture screenshots and transaction IDs before messages disappear.',
    explanation: 'Banks, platforms, and cybercrime officers rely on dated screenshots and transaction IDs to investigate and process recovery claims.',
  },
  {
    id: 'rec-cyber-report',
    category: 'other',
    phase: 'Other Digital Accounts',
    title: 'File an official cybercrime report & save reference ID',
    detail: 'Provide the official reference number to your bank or platform.',
    explanation: 'An official report number creates a legal record and often speeds up account freezes, disputes, and refund reviews.',
  },
  {
    id: 'rec-sim-pin',
    category: 'other',
    phase: 'Other Digital Accounts',
    title: 'Set a carrier SIM-lock PIN to prevent SIM-swapping',
    detail: 'Protect phone-number-based logins across cloud and utility accounts.',
    explanation: 'A carrier PIN stops scammers from transferring your phone number to their own SIM card to intercept your OTP login codes.',
  },
];

export const DIGITAL_RECOVERY_LAWS = [
  {
    id: 'law-unauthorized-access',
    tag: 'Cybercrime & Account Takeover',
    title: 'Unauthorized Access Is Illegal',
    plainMeaning:
      'Logging into your email, social media, or banking account without permission — including via phishing, leaked passwords, or SIM-swapping — is a punishable cyber offense.',
    yourRight: 'You can file an official cybercrime complaint and request platforms to freeze the compromised account.',
    actionTip: 'Save suspicious login alerts, IP notices, and any messages from the attacker before changing settings.',
  },
  {
    id: 'law-payment-liability',
    tag: 'Banking & Payment Protection',
    title: 'Limited Liability for Prompt Fraud Reporting',
    plainMeaning:
      'Financial regulations protect customers from bearing full losses on unauthorized card, UPI, or bank transfers when the fraud is reported promptly.',
    yourRight: 'You have the right to an immediate card/account freeze and a formal dispute or chargeback investigation.',
    actionTip: 'Call your bank’s 24/7 fraud helpline immediately and note the complaint ticket number.',
  },
  {
    id: 'law-data-privacy',
    tag: 'Data Privacy & Identity Rights',
    title: 'Right to Recover & Protect Personal Data',
    plainMeaning:
      'Data protection laws require platforms to safeguard your personal information and provide clear ways to verify ownership and regain control of hijacked accounts.',
    yourRight: 'You can demand correction or removal of unauthorized content or misused personal details.',
    actionTip: 'Use official account-recovery portals and submit a written privacy/grievance notice if support stalls.',
  },
  {
    id: 'law-electronic-evidence',
    tag: 'Digital Evidence & Redress',
    title: 'Screenshots & Logs Count as Legal Evidence',
    plainMeaning:
      'Electronic records — such as transaction IDs, email headers, bank SMS alerts, and timestamped screenshots — are legally recognized proof in cyber and consumer disputes.',
    yourRight: 'You can use documented digital records to escalate unresolved cases to ombudsmen or consumer courts.',
    actionTip: 'Never delete fraudulent emails or texts; export or back them up with visible dates and URLs.',
  },
];

export const CYBER_EDUCATION_TOPICS = [
  {
    id: 'edu-cybercrime',
    topic: 'Cybercrime',
    title: 'Understanding Cybercrime & Unauthorized Access',
    summary:
      'Cybercrime includes any unlawful act targeting computers, networks, or digital accounts — such as hacking, ransomware, credential theft, and online extortion.',
    warningSigns: [
      'Unexpected password-reset emails or login alerts from unfamiliar locations.',
      'Unexplained slowdowns, unknown browser extensions, or locked files.',
    ],
    bestPractices: [
      'Never share one-time passcodes (OTPs) or remote-access links with callers.',
      'Keep operating systems and browsers updated and report incidents promptly.',
    ],
  },
  {
    id: 'edu-online-fraud',
    topic: 'Online Fraud',
    title: 'Spotting & Preventing Online Financial Fraud',
    summary:
      'Online fraudsters use urgency, fake invoices, phishing links, and spoofed customer-care numbers to trick victims into authorizing payments or revealing card details.',
    warningSigns: [
      'Messages demanding immediate payment to avoid account suspension or legal arrest.',
      'Look-alike domain names, shortened payment links, or requests to scan a QR code to "receive" money.',
    ],
    bestPractices: [
      'Verify official support numbers directly on the company’s verified website.',
      'Freeze cards immediately and dispute unauthorized transactions with your bank.',
    ],
  },
  {
    id: 'edu-identity-theft',
    topic: 'Identity Theft',
    title: 'Protecting Yourself Against Identity Theft',
    summary:
      'Identity theft occurs when someone steals personal identifiers — such as your ID number, date of birth, or SIM card — to open loans, commit fraud, or impersonate you.',
    warningSigns: [
      'Sudden loss of mobile network signal (possible SIM-swap attack).',
      'Bills, loan alerts, or tax notices for accounts you never opened.',
    ],
    bestPractices: [
      'Lock your SIM with a carrier PIN and limit sharing ID copies without a clear purpose.',
      'Monitor credit reports and bank statements regularly for unfamiliar entries.',
    ],
  },
  {
    id: 'edu-account-security',
    topic: 'Digital Account Security',
    title: 'Essential Digital Account Security Hygiene',
    summary:
      'Strong account security combines unique credentials, phishing-resistant multi-factor authentication, and regular audits of recovery settings.',
    warningSigns: [
      'Reusing the same password across email, banking, and shopping sites.',
      'Outdated recovery phone numbers or unknown third-party app permissions.',
    ],
    bestPractices: [
      'Use an authenticator app or hardware key instead of SMS 2FA wherever possible.',
      'Store backup recovery codes offline and review active sessions monthly.',
    ],
  },
];

export const RECOVERY_ASSESSMENT_QUESTIONS = [
  {
    id: 'q-access',
    prompt: '1. Can you still sign in to your primary recovery email account?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'unsure', label: 'Not Sure' },
    ],
    riskRecommendation: 'Verify access to your recovery email immediately; if locked out, use the provider’s official recovery form.',
    explanation: 'Without your main email, you may be unable to receive reset links or security alerts for your other accounts.',
  },
  {
    id: 'q-financial',
    prompt: '2. Are bank cards, UPI, or payment wallets linked to the affected account?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'unsure', label: 'Not Sure' },
    ],
    riskRecommendation: 'Check whether any payment methods are linked and call your bank’s 24/7 fraud helpline to freeze cards if needed.',
    explanation: 'Linked payment methods put your money at immediate risk if someone gains access to the account.',
  },
  {
    id: 'q-2fa',
    prompt: '3. Is app-based two-factor authentication (2FA) currently enabled?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'unsure', label: 'Not Sure' },
    ],
    riskRecommendation: 'Verify your security settings and switch to an authenticator app with offline backup codes.',
    explanation: 'App-based 2FA adds a second lock that is much harder for scammers to bypass than passwords or SMS texts.',
  },
  {
    id: 'q-sessions',
    prompt: '4. Have you signed out unknown devices and revoked unfamiliar third-party apps?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'unsure', label: 'Not Sure' },
    ],
    riskRecommendation: 'Open account security settings, terminate all active sessions, and remove unknown OAuth apps.',
    explanation: 'Leaving old devices or unfamiliar apps connected lets someone stay inside your account without knowing your new password.',
  },
  {
    id: 'q-evidence',
    prompt: '5. Have you saved screenshots, timestamps, or transaction IDs of suspicious activity?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'unsure', label: 'Not Sure' },
    ],
    riskRecommendation: 'Capture dated screenshots and transaction references before deleting any suspicious messages.',
    explanation: 'Saved proof makes it much easier for banks, platforms, and police to confirm what happened and help you recover.',
  },
];

export function evaluateRecoveryAssessment(answers = {}) {
  const answeredCount = RECOVERY_ASSESSMENT_QUESTIONS.filter((q) => Boolean(answers[q.id])).length;
  const recommendations = [];

  if (answers['q-access'] === 'no' || answers['q-access'] === 'unsure') {
    recommendations.push(RECOVERY_ASSESSMENT_QUESTIONS[0].riskRecommendation);
  }
  if (answers['q-financial'] === 'yes' || answers['q-financial'] === 'unsure') {
    recommendations.push(RECOVERY_ASSESSMENT_QUESTIONS[1].riskRecommendation);
  }
  if (answers['q-2fa'] === 'no' || answers['q-2fa'] === 'unsure') {
    recommendations.push(RECOVERY_ASSESSMENT_QUESTIONS[2].riskRecommendation);
  }
  if (answers['q-sessions'] === 'no' || answers['q-sessions'] === 'unsure') {
    recommendations.push(RECOVERY_ASSESSMENT_QUESTIONS[3].riskRecommendation);
  }
  if (answers['q-evidence'] === 'no' || answers['q-evidence'] === 'unsure') {
    recommendations.push(RECOVERY_ASSESSMENT_QUESTIONS[4].riskRecommendation);
  }

  let level = 'Incomplete';
  if (answeredCount === RECOVERY_ASSESSMENT_QUESTIONS.length) {
    if (recommendations.length === 0) level = 'Well Protected';
    else if (recommendations.length <= 2) level = 'Moderate Priority';
    else level = 'High Priority Action';
  }

  return {
    answeredCount,
    totalCount: RECOVERY_ASSESSMENT_QUESTIONS.length,
    level,
    recommendations,
  };
}

/**
 * Evaluates both structured assessment responses and checklist item responses
 * to identify missing recovery actions, unverified items, and overall readiness.
 */
export function analyzeMissingRecoveryActions({ assessment = {}, checklistAnswers = {} } = {}) {
  const missingActions = [];
  const needsVerification = [];

  // 1. Check structured assessment responses
  if (assessment['q-access'] === 'no') {
    missingActions.push({
      id: 'q-access',
      source: 'Assessment',
      category: 'Email',
      priority: 'Critical',
      action: RECOVERY_ASSESSMENT_QUESTIONS[0].riskRecommendation,
      explanation: RECOVERY_ASSESSMENT_QUESTIONS[0].explanation,
    });
  } else if (assessment['q-access'] === 'unsure') {
    needsVerification.push({
      id: 'q-access',
      source: 'Assessment',
      category: 'Email',
      priority: 'Verify',
      action: RECOVERY_ASSESSMENT_QUESTIONS[0].riskRecommendation,
      explanation: RECOVERY_ASSESSMENT_QUESTIONS[0].explanation,
    });
  }

  if (assessment['q-financial'] === 'yes') {
    missingActions.push({
      id: 'q-financial',
      source: 'Assessment',
      category: 'Banking',
      priority: 'High',
      action: RECOVERY_ASSESSMENT_QUESTIONS[1].riskRecommendation,
      explanation: RECOVERY_ASSESSMENT_QUESTIONS[1].explanation,
    });
  } else if (assessment['q-financial'] === 'unsure') {
    needsVerification.push({
      id: 'q-financial',
      source: 'Assessment',
      category: 'Banking',
      priority: 'Verify',
      action: RECOVERY_ASSESSMENT_QUESTIONS[1].riskRecommendation,
      explanation: RECOVERY_ASSESSMENT_QUESTIONS[1].explanation,
    });
  }

  ['q-2fa', 'q-sessions', 'q-evidence'].forEach((qId) => {
    const q = RECOVERY_ASSESSMENT_QUESTIONS.find((item) => item.id === qId);
    if (!q) return;
    if (assessment[qId] === 'no') {
      missingActions.push({
        id: q.id,
        source: 'Assessment',
        category: qId === 'q-sessions' ? 'Social Media' : qId === 'q-evidence' ? 'Other Digital Accounts' : 'Email',
        priority: 'High',
        action: q.riskRecommendation,
        explanation: q.explanation,
      });
    } else if (assessment[qId] === 'unsure') {
      needsVerification.push({
        id: q.id,
        source: 'Assessment',
        category: qId === 'q-sessions' ? 'Social Media' : qId === 'q-evidence' ? 'Other Digital Accounts' : 'Email',
        priority: 'Verify',
        action: q.riskRecommendation,
        explanation: q.explanation,
      });
    }
  });

  // 2. Check per-account checklist responses ('no' = missing action, 'unsure' = needs verification)
  RECOVERY_CHECKLIST_ITEMS.forEach((item) => {
    const ans = checklistAnswers[item.id];
    if (ans === 'no') {
      missingActions.push({
        id: item.id,
        source: 'Checklist',
        category: item.phase,
        priority: 'Action Needed',
        action: `${item.title} — ${item.detail}`,
        explanation: item.explanation,
      });
    } else if (ans === 'unsure') {
      needsVerification.push({
        id: item.id,
        source: 'Checklist',
        category: item.phase,
        priority: 'Verify',
        action: `Verify: ${item.title} — ${item.detail}`,
        explanation: item.explanation,
      });
    }
  });

  const yesChecklistCount = RECOVERY_CHECKLIST_ITEMS.filter(
    (item) => checklistAnswers[item.id] === 'yes'
  ).length;
  const totalChecklist = RECOVERY_CHECKLIST_ITEMS.length;
  const readinessScore = totalChecklist > 0 ? Math.round((yesChecklistCount / totalChecklist) * 100) : 0;

  let scoreTier = 'Low Readiness';
  if (readinessScore >= 85) scoreTier = 'Strong Readiness';
  else if (readinessScore >= 60) scoreTier = 'Good Readiness';
  else if (readinessScore >= 30) scoreTier = 'Fair Readiness';

  let status = 'Needs Review';
  if (missingActions.length > 0) {
    status = 'Action Required';
  } else if (needsVerification.length > 0) {
    status = 'Verification Needed';
  } else if (readinessScore === 100) {
    status = 'Strong Readiness';
  }

  return {
    status,
    readinessScore,
    scoreTier,
    completedChecklistCount: yesChecklistCount,
    totalChecklistCount: totalChecklist,
    missingCount: missingActions.length,
    verifyCount: needsVerification.length,
    missingActions,
    needsVerification,
  };
}

const PRIORITY_META = {
  Critical: { rank: 1, key: 'immediate', timeframe: 'Do Immediately' },
  High: { rank: 2, key: 'today', timeframe: 'Within 24 Hours' },
  'Action Needed': { rank: 3, key: 'week', timeframe: 'This Week' },
  Verify: { rank: 4, key: 'verify', timeframe: 'Verify Soon' },
};

/**
 * Generates a sorted, prioritized follow-up checklist from the user's
 * assessment and checklist responses so urgent actions come first.
 */
export function generateFollowUpChecklist({ assessment = {}, checklistAnswers = {} } = {}) {
  const report = analyzeMissingRecoveryActions({ assessment, checklistAnswers });
  const combined = [...report.missingActions, ...report.needsVerification];

  const items = combined
    .map((entry) => {
      const meta = PRIORITY_META[entry.priority] || {
        rank: 4,
        key: 'verify',
        timeframe: 'Verify Soon',
      };
      return {
        ...entry,
        rank: meta.rank,
        tierKey: meta.key,
        timeframe: meta.timeframe,
        canMarkDone: entry.source === 'Checklist',
      };
    })
    .sort((a, b) => a.rank - b.rank || a.category.localeCompare(b.category));

  const counts = {
    immediate: items.filter((i) => i.tierKey === 'immediate').length,
    today: items.filter((i) => i.tierKey === 'today').length,
    week: items.filter((i) => i.tierKey === 'week').length,
    verify: items.filter((i) => i.tierKey === 'verify').length,
  };

  return {
    totalTasks: items.length,
    readinessScore: report.readinessScore,
    counts,
    items,
  };
}

export const DIGITAL_SAFETY_TIPS = [
  {
    id: 'tip-passphrases',
    category: 'Passwords',
    title: 'Use Long, Unique Passphrases & a Password Manager',
    tip: 'Avoid reusing passwords across accounts. A 14+ character passphrase unique to each site stops credential-stuffing attacks after data breaches.',
    quickAction: 'Change any password you use on more than one website, starting with email and banking.',
  },
  {
    id: 'tip-app-2fa',
    category: 'Authentication',
    title: 'Prefer Authenticator Apps Over SMS Codes',
    tip: 'App-based 2FA or security keys stay safe even if someone hijacks your mobile number through a SIM-swap attack.',
    quickAction: 'Turn on authenticator-app 2FA for your primary email, social media, and banking apps.',
  },
  {
    id: 'tip-phishing',
    category: 'Fraud Defense',
    title: 'Pause Before Clicking Urgent Links or QR Codes',
    tip: 'Scammers create fake urgency about blocked accounts, unpaid bills, or prize refunds. Legitimate banks never ask for OTPs or PINs over phone or chat.',
    quickAction: 'Always open your bank or service directly via its official app or typed website address.',
  },
  {
    id: 'tip-recovery-audit',
    category: 'Account Recovery',
    title: 'Audit Recovery Emails, Phone Numbers & Forwarding',
    tip: 'Attackers often leave a backdoor recovery address or hidden email filter so they can regain access even after you reset your password.',
    quickAction: 'Check Settings → Security & Forwarding on your main email account every few months.',
  },
  {
    id: 'tip-device-sessions',
    category: 'Device Hygiene',
    title: 'Sign Out Old Devices & Revoke Unused App Permissions',
    tip: 'Every forgotten laptop, browser session, or third-party app connection expands the ways someone can access your account.',
    quickAction: 'Remove unfamiliar logged-in devices and keep phone/browser security updates enabled.',
  },
  {
    id: 'tip-backups-alerts',
    category: 'Monitoring',
    title: 'Keep Offline Backup Codes & Enable Real-Time Alerts',
    tip: 'Real-time login and transaction alerts help you freeze compromised accounts in minutes, while offline backup codes prevent permanent lockouts.',
    quickAction: 'Store printed recovery codes in a safe place and enable instant SMS/push bank alerts.',
  },
];

export const CYBERCRIME_REPORTING_CHANNELS = [
  {
    id: 'rep-india-portal',
    region: 'India',
    title: 'National Cyber Crime Reporting Portal',
    contact: 'Helpline: 1930 (24/7)',
    url: 'https://cybercrime.gov.in',
    urlLabel: 'cybercrime.gov.in',
    description:
      'Official Government of India portal to report online financial fraud, account takeovers, identity theft, and cybercrime. Call 1930 immediately for rapid freezing of fraudulent bank/UPI transactions.',
  },
  {
    id: 'rep-india-cert',
    region: 'India',
    title: 'CERT-In (Computer Emergency Response Team)',
    contact: 'Official Advisory Portal',
    url: 'https://www.cert-in.org.in',
    urlLabel: 'cert-in.org.in',
    description:
      'India’s national nodal agency for cybersecurity incidents, phishing alerts, vulnerability advisories, and technical incident reporting.',
  },
  {
    id: 'rep-india-rbi',
    region: 'India',
    title: 'RBI Sachet & Banking Ombudsman',
    contact: 'Financial Fraud & Disputes',
    url: 'https://cms.rbi.org.in',
    urlLabel: 'cms.rbi.org.in',
    description:
      'Escalate unresolved bank or payment-provider disputes over unauthorized electronic transactions if your bank does not resolve your complaint.',
  },
  {
    id: 'rep-global-ic3',
    region: 'United States',
    title: 'FBI Internet Crime Complaint Center (IC3)',
    contact: 'Federal Cybercrime Portal',
    url: 'https://www.ic3.gov',
    urlLabel: 'ic3.gov',
    description:
      'Official U.S. portal for reporting internet-facilitated fraud, phishing, ransomware, and identity theft, paired with FTC IdentityTheft.gov for recovery plans.',
  },
  {
    id: 'rep-global-uk',
    region: 'United Kingdom',
    title: 'Action Fraud (National Fraud & Cyber Crime)',
    contact: 'UK Official Reporting Centre',
    url: 'https://www.actionfraud.police.uk',
    urlLabel: 'actionfraud.police.uk',
    description:
      'The UK’s national reporting centre for fraud and cybercrime, providing crime reference numbers for banks and insurers.',
  },
  {
    id: 'rep-global-au',
    region: 'Australia',
    title: 'ReportCyber (ACSC)',
    contact: 'Australian Cyber Security Centre',
    url: 'https://www.cyber.gov.au/report-and-recover/report',
    urlLabel: 'cyber.gov.au',
    description:
      'Official Australian government portal for reporting cybercrime, scams, and compromised online accounts with guided recovery resources.',
  },
];

export const RECOVERY_FAQS = [
  {
    id: 'faq-first-step',
    question: 'What is the very first thing I should do if my digital account is hacked?',
    answer:
      'Change your password immediately from a clean, trusted device, enable app-based two-factor authentication (2FA), and sign out all active sessions and unknown third-party apps. If you are locked out, use the platform’s official account recovery form right away.',
  },
  {
    id: 'faq-bank-fraud',
    question: 'How quickly should I report an unauthorized bank or card transaction?',
    answer:
      'Report it immediately — ideally within minutes. Prompt reporting lets your bank freeze the card or account, improves the chance of stopping or reversing the transfer, and protects you under limited-liability banking rules.',
  },
  {
    id: 'faq-evidence',
    question: 'What proof should I save before deleting suspicious messages or emails?',
    answer:
      'Save dated screenshots of suspicious emails, texts, phishing links, login-location alerts, chat messages, and transaction reference IDs. Do not delete the original messages until your bank or cybercrime complaint is resolved.',
  },
  {
    id: 'faq-sms-vs-app',
    question: 'Why is an authenticator app safer than SMS-based OTP codes?',
    answer:
      'Scammers can sometimes intercept SMS codes through SIM-swapping or call-forwarding tricks. An authenticator app generates one-time codes directly on your device without relying on the mobile network.',
  },
  {
    id: 'faq-sim-swap',
    question: 'What if I suddenly lose mobile network signal during a suspected takeover?',
    answer:
      'A sudden loss of signal can indicate a SIM-swap attack. Contact your telecom provider immediately from another phone to lock your number, and alert your bank and email provider right away.',
  },
  {
    id: 'faq-backup-codes',
    question: 'Where should I store my account backup recovery codes?',
    answer:
      'Store single-use backup codes offline — such as printed in a locked folder at home or inside an encrypted password manager. Never save them in plain screenshots synced to the same email account they protect.',
  },
];

/**
 * Searches across all legal guides, recovery laws, cyber education topics,
 * digital safety tips, official reporting channels, and FAQs.
 */
export function searchAllGuidance(query = '', sources = {}) {
  const q = String(query || '').trim().toLowerCase();
  const match = (...fields) =>
    !q ||
    fields.some((f) => {
      if (Array.isArray(f)) return f.some((v) => String(v || '').toLowerCase().includes(q));
      return String(f || '').toLowerCase().includes(q);
    });

  const guideSource = Array.isArray(sources.guides) ? sources.guides : LEGAL_GUIDES;
  const educationSource = Array.isArray(sources.education) ? sources.education : CYBER_EDUCATION_TOPICS;
  const faqSource = Array.isArray(sources.faqs) ? sources.faqs : RECOVERY_FAQS;

  const guides = guideSource.filter((g) =>
    match(g.category, g.title, g.summary, g.rights, g.steps)
  );
  const laws = DIGITAL_RECOVERY_LAWS.filter((l) =>
    match(l.tag, l.title, l.plainMeaning, l.yourRight, l.actionTip)
  );
  const education = educationSource.filter((e) =>
    match(e.topic, e.title, e.summary, e.warningSigns, e.bestPractices)
  );
  const safetyTips = DIGITAL_SAFETY_TIPS.filter((t) =>
    match(t.category, t.title, t.tip, t.quickAction)
  );
  const reporting = CYBERCRIME_REPORTING_CHANNELS.filter((r) =>
    match(r.region, r.title, r.contact, r.urlLabel, r.description)
  );
  const faqs = faqSource.filter((f) => match(f.question, f.answer));

  const totalMatches =
    guides.length +
    laws.length +
    education.length +
    safetyTips.length +
    reporting.length +
    faqs.length;

  return {
    query: q,
    totalMatches,
    guides,
    laws,
    education,
    safetyTips,
    reporting,
    faqs,
  };
}

/**
 * Computes completed vs remaining recovery actions overall, by account category,
 * and across the prioritized follow-up plan.
 */
export function computeProgressSummary({
  checklistAnswers = {},
  assessment = {},
  completedFollowUps = [],
} = {}) {
  const totalChecklist = RECOVERY_CHECKLIST_ITEMS.length;
  const completedChecklist = RECOVERY_CHECKLIST_ITEMS.filter(
    (item) => checklistAnswers[item.id] === 'yes'
  ).length;
  const remainingChecklist = totalChecklist - completedChecklist;
  const needsActionChecklist = RECOVERY_CHECKLIST_ITEMS.filter(
    (item) => checklistAnswers[item.id] === 'no'
  ).length;
  const verifyChecklist = RECOVERY_CHECKLIST_ITEMS.filter(
    (item) => checklistAnswers[item.id] === 'unsure'
  ).length;
  const unansweredChecklist = totalChecklist - completedChecklist - needsActionChecklist - verifyChecklist;
  const checklistPercent = totalChecklist > 0 ? Math.round((completedChecklist / totalChecklist) * 100) : 0;

  const categories = CHECKLIST_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
    const items = RECOVERY_CHECKLIST_ITEMS.filter((i) => i.category === cat.id);
    const completed = items.filter((i) => checklistAnswers[i.id] === 'yes').length;
    const total = items.length;
    return {
      id: cat.id,
      label: cat.label,
      completed,
      remaining: total - completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  const plan = generateFollowUpChecklist({ assessment, checklistAnswers });
  const doneSet = new Set(completedFollowUps);
  const completedFollowUpCount = plan.items.filter((i) => doneSet.has(i.id)).length;
  const pendingFollowUpCount = plan.items.length - completedFollowUpCount;

  return {
    totalChecklist,
    completedChecklist,
    remainingChecklist,
    needsActionChecklist,
    verifyChecklist,
    unansweredChecklist,
    checklistPercent,
    categories,
    totalFollowUps: plan.items.length,
    completedFollowUpCount,
    pendingFollowUpCount,
  };
}


