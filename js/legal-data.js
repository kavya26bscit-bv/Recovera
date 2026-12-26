export const LEGAL_CATEGORIES = [
  'All',
  'Consumer Rights',
  'Cyber & Digital',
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
];

export const RECOVERY_CHECKLIST_ITEMS = [
  {
    id: 'rec-email-2fa',
    phase: 'Prevention',
    title: 'Enable app-based 2FA on primary recovery email',
    detail: 'Protect your main email with an authenticator app rather than SMS.',
  },
  {
    id: 'rec-backup-codes',
    phase: 'Prevention',
    title: 'Store offline backup recovery codes securely',
    detail: 'Keep single-use recovery codes in a safe offline location.',
  },
  {
    id: 'rec-password-audit',
    phase: 'Prevention',
    title: 'Use unique passwords for banking and identity accounts',
    detail: 'Never reuse passwords across financial, email, and social accounts.',
  },
  {
    id: 'rec-freeze-bank',
    phase: 'Immediate Response',
    title: 'Save bank fraud helpline for instant card/account freeze',
    detail: 'Prompt reporting limits unauthorized transaction liability.',
  },
  {
    id: 'rec-evidence-log',
    phase: 'Immediate Response',
    title: 'Log unauthorized transactions, URLs, and timestamps',
    detail: 'Capture screenshots and transaction IDs before messages disappear.',
  },
  {
    id: 'rec-revoke-sessions',
    phase: 'Containment',
    title: 'Sign out unknown active sessions & revoke third-party apps',
    detail: 'Remove unfamiliar devices and OAuth app permissions immediately.',
  },
  {
    id: 'rec-cyber-report',
    phase: 'Legal Escalation',
    title: 'File an official cybercrime report & save reference ID',
    detail: 'Provide the official reference number to your bank or platform.',
  },
  {
    id: 'rec-credit-alert',
    phase: 'Legal Escalation',
    title: 'Enable fraud alerts & monitor account statements',
    detail: 'Watch for follow-up identity misuse over the next 90 days.',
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


