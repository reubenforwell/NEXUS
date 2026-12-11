export const stages = [
  { name: 'Clinician in Development', gate: 'Complete the required learning, pass the knowledge check and record an observation.' },
  { name: 'Qualified', gate: 'Record supervised practice and submit it for senior review.' },
  { name: 'Ongoing Training', gate: 'Log refresher activity and submit evidence of peer supervision.' },
  { name: 'Approved Senior Provider', gate: 'Maintain refresher training and periodic supervision.' },
];

export const programmes = [
  { id: 'mdma', name: 'MDMA-assisted therapy', description: 'Foundations, clinician-led learning and reflective case discussion.' },
  { id: 'psilo', name: 'Psilocybin-assisted therapy', description: 'Specialist education, consent and reflective case discussion.' },
  { id: 'governance', name: 'Clinical safety & governance', description: 'Clinical accountability, document control and escalation.' },
];

export const resources = [
  { id: 'mdma-lecture', programme: 'mdma', type: 'Lectures', title: 'MDMA-assisted therapy foundations', description: 'Clinician lecture on evidence appraisal, care roles and multidisciplinary review.', required: true },
  { id: 'mdma-case', programme: 'mdma', type: 'Case studies & testimonials', title: 'MDMA case conference', description: 'Reflect on how a team records decisions, communicates uncertainty and organises follow-up.', required: true },
  { id: 'psilo-lecture', programme: 'psilo', type: 'Lectures', title: 'Psilocybin-assisted therapy foundations', description: 'Clinician lecture on evidence appraisal, informed consent and supported care.', required: true },
  { id: 'psilo-case', isNew: true, programme: 'psilo', type: 'Case studies & testimonials', title: 'Psilocybin case conference', description: 'Reflect on how a team documents consent, reviews concerns and plans continuity of care.', required: true },
  { id: 'testimonial', programme: 'governance', type: 'Case studies & testimonials', title: 'Patient perspectives on continuity of care', description: 'Testimonial collection reserved for consented and clinically approved recordings.' },
  { id: 'integration', isNew: true, programme: 'governance', type: 'Lectures', title: 'Principles of integration and follow-up', description: 'Clinician lecture on reflective practice, continuity of care and supervision.' },
  { id: 'escalation', programme: 'governance', type: 'SOPs & guidelines', title: 'Clinical risk & escalation', version: 'Demo 1.0', required: true, description: 'Document register entry for the escalation SOP. Confirm that staff can locate the current approved procedure and its accountable owner.' },
  { id: 'consent', isNew: true, programme: 'governance', type: 'SOPs & guidelines', title: 'Consent & educational use of patient material', version: 'Demo 1.0', description: 'Document register entry for de-identification, documented consent and governance review before sharing educational material.' },
];

export const seminars = [
  { id: 'journal', startsAt: '2027-01-21T12:30:00+08:00', isNew: true, title: 'Journal club: appraisal of emerging evidence', description: 'Review study design, limitations and applicability with a clinician facilitator.' },
  { id: 'rounds', startsAt: '2027-02-18T16:00:00+08:00', title: 'Clinical supervision rounds', description: 'Discuss de-identified learning scenarios and supervision objectives.' },
];

export const clinicians = [
  { id: 'alex', name: 'Dr Alex Morgan', region: 'Western Australia', programme: 'MDMA & Psilocybin' },
  { id: 'sam', name: 'Dr Sam Taylor', region: 'New South Wales', programme: 'MDMA' },
  { id: 'jordan', name: 'Dr Jordan Williams', region: 'Queensland', programme: 'Psilocybin' },
];
