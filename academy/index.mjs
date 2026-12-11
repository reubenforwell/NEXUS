import { clinicians, programmes, resources, seminars, stages } from './catalog.mjs';
import { createCertificates } from './certificates.mjs';

const key = 'nexus-academy-v1';
const sections = ['My Learning', 'Resource Library', 'Case Studies', 'Upcoming Seminars', 'My Supervision', 'Competencies'];
const required = resources.filter(resource => resource.required);
const resourceArtwork = {
  'Lectures': { image: 'lecture', label: 'Clinician lecture' },
  'Case studies & testimonials': { image: 'case-study', label: 'Case study' },
  'SOPs & guidelines': { image: 'guideline', label: 'SOP & guideline' },
};
const date = value => new Intl.DateTimeFormat('en-AU', { dateStyle: 'medium', timeZone: 'Australia/Perth' }).format(new Date(value));
const seminarDate = new Intl.DateTimeFormat('en-AU', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Australia/Perth',
});
const empty = () => ({
  stage: 0, completed: {}, interests: [], hours: 0, evidence: '', assessment: '',
  history: [], assigned: [], supervision: [], request: null, acknowledgements: [],
});
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
};
function record(records, id) {
  if (records[id]) return records[id];
  const learner = empty();
  if (id === 'alex') {
    const at = '2026-12-08T10:00:00+08:00';
    const sampleResources = resources.filter(resource => ['mdma-lecture', 'escalation'].includes(resource.id));
    learner.completed = Object.fromEntries(sampleResources.map(resource =>
      [resource.id, { version: resource.version || 'demo', at }]));
    learner.acknowledgements = sampleResources.filter(resource => resource.version).map(resource =>
      ({ id: resource.id, version: resource.version, at }));
  }
  return learner;
}
const completed = (learner, resource) =>
  learner.completed[resource.id]?.version === (resource.version || 'demo');
const progress = learner => required.filter(resource => completed(learner, resource)).length;
const percentage = (done, total) => total ? Math.round(100 * done / total) : 0;
const learnerStatus = learner => {
  if (learner.request) return 'Awaiting sign-off';
  if (progress(learner) === required.length) return 'Learning complete';
  return progress(learner) ? 'In progress' : 'Not started';
};
const eligible = learner => {
  if (!learner.evidence.trim() || learner.stage >= stages.length - 1) return false;
  if (learner.stage === 0) {
    return progress(learner) === required.length && learner.assessment === 'Passed';
  }
  const lastAdvancement = learner.history.findLast(entry => entry.advanced);
  return learner.stage === 1 || learner.hours > (lastAdvancement?.hours ?? 0);
};

export function createAcademy(React) {
  const { createElement: h, useState } = React;
  const Certificates = createCertificates(React);
  const node = (tag, props, ...children) => h(tag, props, ...children);
  const button = (label, action, props = {}) =>
    node('button', { type: 'button', className: 'academy-button', onClick: action, ...props }, label);
  const card = (title, ...children) =>
    node('article', { className: 'academy-card' }, node('h3', null, title), ...children);

  return function Academy() {
    const [records, setRecords] = useState(read);
    const [section, setSection] = useState(sections[0]);
    const [supervisorMode, setSupervisorMode] = useState(false);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('All resources');
    const [openResource, setOpenResource] = useState(null);
    const [selected, setSelected] = useState('alex');
    const [feedback, setFeedback] = useState('');
    const [assignment, setAssignment] = useState('');
    const [objective, setObjective] = useState('');
    const [answer, setAnswer] = useState('');
    const [notice, setNotice] = useState('');
    const learner = record(records, 'alex');
    const review = record(records, selected);
    const count = progress(learner);

    function save(id, change, message) {
      const next = { ...records, [id]: change(record(records, id)) };
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        setNotice('Browser storage is unavailable. Changes will last until this page reloads.');
        setRecords(next);
        return;
      }
      setRecords(next);
      if (message) setNotice(message);
    }

    function navigate(next, filter = 'All resources') {
      setSection(next);
      setCategory(filter);
      setQuery('');
      setOpenResource(null);
      setNotice('');
    }

    function logCompletion(resource) {
      const at = new Date().toISOString();
      save('alex', current => ({
        ...current,
        completed: {
          ...current.completed,
          [resource.id]: { version: resource.version || 'demo', at },
        },
        acknowledgements: resource.version
          ? [...(current.acknowledgements || []), { id: resource.id, version: resource.version, at }]
          : current.acknowledgements,
      }), resource.version ? 'Demo acknowledgement recorded.' : 'Learning activity recorded.');
    }

    function resourceView(resource) {
      const isComplete = completed(learner, resource);
      const artwork = resourceArtwork[resource.type];
      const label = resource.id === 'testimonial' ? 'Testimonial' : artwork.label;
      return node('article', { className: 'academy-card academy-resource-card', key: resource.id },
        node('img', { className: 'academy-resource-image', alt: '', loading: 'lazy', width: 480, height: 270,
          src: new URL('./images/' + artwork.image + '.webp', import.meta.url).href }),
        node('div', { className: 'academy-resource-body' },
          node('div', { className: 'academy-item-meta' },
            node('small', { className: 'academy-meta' }, label, resource.version && ' · ' + resource.version),
            resource.isNew && node('span', { className: 'academy-badge academy-badge-new' }, 'New')),
          node('h3', null, resource.title),
          node('div', { className: 'academy-actions' },
            button(openResource === resource.id ? 'Close details' : 'View resource',
              () => setOpenResource(openResource === resource.id ? null : resource.id),
              { 'aria-expanded': openResource === resource.id }),
            isComplete && node('span', { className: 'academy-badge' }, resource.version ? 'Acknowledged' : 'Completed'),
            resource.required && node('span', { className: 'academy-muted' }, 'Required')),
          openResource === resource.id && node('div', { className: 'academy-resource-detail' },
            node('p', null, resource.description),
            resource.videoUrl && node('video', { controls: true, preload: 'metadata', src: resource.videoUrl },
              resource.captionsUrl && node('track', { kind: 'captions', src: resource.captionsUrl, srcLang: 'en', label: 'English' })),
            resource.transcriptUrl && node('a', { href: resource.transcriptUrl }, 'Read transcript'),
            resource.documentUrl && node('a', { href: resource.documentUrl }, 'Open document'),
            !resource.videoUrl && !resource.documentUrl && node('p', null,
              resource.version ? 'Approved document pending. Record a sample acknowledgement to test version tracking.'
                : 'Recording pending clinical approval. The description above is an educational preview.'),
            isComplete ? node('small', null, 'Recorded ', date(learner.completed[resource.id].at))
              : button(resource.version ? 'Acknowledge ' + resource.version : 'Record demo review', () => logCompletion(resource)),
            (learner.acknowledgements || []).some(entry => entry.id === resource.id && entry.version !== resource.version)
              && node('ul', { 'aria-label': 'Previous acknowledgements' },
                ...learner.acknowledgements.filter(entry => entry.id === resource.id && entry.version !== resource.version).map(entry =>
                  node('li', { key: entry.at }, entry.version, ' · ', date(entry.at)))))));
    }

    function stats() {
      return node('div', { className: 'academy-stats' },
          ...[[percentage(count, required.length) + '%', 'Pathway progress'],
            [Object.keys(learner.completed).length, 'Resources completed'],
            [required.length - count, 'Outstanding required resources'],
            [learner.hours + ' hrs', 'Learning logged']].map(([value, label]) =>
            node('div', { className: 'academy-card', key: label }, node('strong', null, value), node('span', null, label))));
    }

    function overview() {
      const recentSupervision = learner.supervision.at(-1);
      return [
        node('section', { key: 'pathways' }, node('h2', null, 'My learning pathways'),
          node('div', { className: 'academy-pathways' }, ...programmes.map(programme => {
            const items = required.filter(resource => resource.programme === programme.id);
            const done = items.filter(resource => completed(learner, resource)).length;
            return node('article', { className: 'academy-card academy-pathway', key: programme.id },
              node('div', { className: 'academy-pathway-row' },
                node('div', null, node('h3', null, programme.name),
                  node('p', null, done + ' of ' + items.length + ' required resources')),
                node('strong', { className: 'academy-pathway-percent' }, percentage(done, items.length) + '%'),
                button('Open pathway', () => navigate('Resource Library', programme.name),
                  { 'aria-label': 'Open pathway: ' + programme.name })),
              node('progress', { value: done, max: items.length, 'aria-label': programme.name + ' progress' }));
          }))),
        node('section', { key: 'featured' }, node('h2', null, 'Featured learning resources'),
          node('div', { className: 'academy-grid academy-resource-grid' }, ...[resources[5], resources[3], resources[6]].map(resourceView))),
        node('section', { key: 'supervision', className: 'academy-card academy-supervision-summary' },
          node('h2', null, 'My supervision'),
          node('p', null, learner.request ? 'Your stage review is awaiting senior sign-off.' : 'No stage review awaiting sign-off.'),
          recentSupervision && node('p', null, 'Latest supervision · ', date(recentSupervision.at)),
          button('View my supervision', () => navigate('My Supervision'))),
        node('section', { key: 'assigned' }, node('h2', null, 'Assigned learning'),
          learner.assigned.length
            ? node('ul', null, ...learner.assigned.map(title => node('li', { key: title }, title)))
            : node('p', null, 'Your supervisor has assigned no additional learning.')),
      ];
    }

    function library() {
      const cases = section === 'Case Studies';
      const options = ['All resources', 'Lectures', 'SOPs & guidelines', 'Case studies & testimonials', ...programmes.map(item => item.name)];
      const visible = resources.filter(resource => {
        const programme = programmes.find(item => item.id === resource.programme).name;
        return (!cases || resource.type === 'Case studies & testimonials')
          && (category === options[0] || category === resource.type || category === programme)
          && [resource.title, resource.description, programme].join(' ').toLowerCase().includes(query.trim().toLowerCase());
      });
      return node('section', null, node('h2', null, cases ? 'Case studies & testimonials' : 'Resource library'),
        node('div', { className: 'academy-controls' },
          node('label', null, 'Search resources', node('input', { type: 'search', value: query, onChange: event => setQuery(event.target.value) })),
          !cases && node('label', null, 'Filter resources', node('select', { value: category, onChange: event => setCategory(event.target.value) },
            ...options.map(option => node('option', { key: option }, option))))),
        visible.length ? node('div', { className: 'academy-grid academy-resource-grid' }, ...visible.map(resourceView)) : node('p', null, 'No resources match your search.'));
    }

    function seminarView() {
      return node('section', null, node('h2', null, 'Upcoming seminars'),
        node('p', { className: 'academy-seminar-note' }, 'Illustrative schedule · Perth time (AWST)'),
        node('div', { className: 'academy-grid' }, ...seminars.map(seminar => {
          const interested = learner.interests.includes(seminar.id);
          const upcoming = Date.parse(seminar.startsAt) > Date.now();
          return node('article', { className: 'academy-card', key: seminar.id },
            node('div', { className: 'academy-item-meta' },
              node('time', { className: 'academy-meta', dateTime: seminar.startsAt },
                seminarDate.format(new Date(seminar.startsAt))),
              seminar.isNew && upcoming && node('span', { className: 'academy-badge academy-badge-new' }, 'New · Upcoming')),
            node('h3', null, seminar.title),
            node('p', null, seminar.description),
            button(interested ? 'Withdraw interest' : 'Register interest', () => save('alex', current => ({
              ...current,
              interests: interested ? current.interests.filter(id => id !== seminar.id) : [...current.interests, seminar.id],
            }), interested ? 'Interest withdrawn.' : 'Interest recorded in this browser.')));
        })));
    }

    function competencies() {
      return node('section', null, node('h2', null, 'Competencies & progression'),
        node('ol', { className: 'academy-stages' }, ...stages.map((stage, index) =>
          node('li', { key: stage.name, 'aria-current': index === learner.stage ? 'step' : undefined },
            node('strong', null, stage.name), node('small', null,
              index === learner.stage ? 'Current stage' : index < learner.stage ? 'Signed off' : 'Awaiting prerequisites')))),
        node('div', { className: 'academy-grid academy-grid-two' },
          card('Knowledge check',
            node('label', null, 'What grants internal authorisation to practise?',
              node('select', { value: answer, onChange: event => setAnswer(event.target.value) },
                node('option', { value: '' }, 'Choose an answer'),
                node('option', { value: 'completion' }, 'Completing the course'),
                node('option', { value: 'committee' }, 'Formal governance approval within a verified scope'))),
            button('Submit answer', () => save('alex', current => ({
              ...current,
              assessment: answer === 'committee' || current.assessment === 'Passed' ? 'Passed' : 'Retry required',
            }), answer === 'committee' ? 'Knowledge check passed.' : 'Review the role of governance approval and try again.'),
            { disabled: !answer }),
            learner.assessment && node('p', null, 'Status: ', learner.assessment)),
          card('Learning and CPD log',
            node('p', null, learner.hours, ' learning hours recorded.'),
            button('Log 1 demo learning hour', () => save('alex', current => ({ ...current, hours: current.hours + 1 }), 'Learning hour recorded.'))),
          card('Request stage review',
            node('p', null, stages[learner.stage].gate),
            learner.request ? node('p', null, 'Awaiting senior review since ', date(learner.request.at), '.')
              : learner.stage < stages.length - 1 && node('form', { onSubmit: event => {
                event.preventDefault();
                if (!eligible(learner)) return;
                save('alex', current => ({
                  ...current, request: { at: new Date().toISOString(), stage: current.stage, evidence: current.evidence.trim() },
                }), 'Evidence submitted for review.');
              } },
              node('label', null, 'Evidence summary', node('textarea', {
                value: learner.evidence, placeholder: 'Add a brief de-identified summary.',
                onChange: event => save('alex', current => ({ ...current, evidence: event.target.value })),
              })),
              node('button', { className: 'academy-button', disabled: !eligible(learner) }, 'Submit for senior review'))),
          card('Review history',
            learner.history.length ? node('ul', null, ...learner.history.map(entry =>
              node('li', { key: entry.at }, date(entry.at), ' · ', entry.outcome, ' · ', entry.feedback)))
              : node('p', null, 'Senior review decisions will appear here.'),
            node('p', null, 'Clinical authorisation and scheduling eligibility require separate governance approval.'))),
        node(Certificates, { clinicianId: 'alex' }));
    }

    function decide(approve) {
      if (!review.request || review.request.stage !== review.stage || !feedback.trim()) return;
      save(selected, current => ({
        ...current,
        stage: approve ? current.stage + 1 : current.stage,
        evidence: approve ? '' : current.evidence,
        request: null,
        history: [...current.history, {
          at: new Date().toISOString(), evidence: current.request.evidence, advanced: approve, hours: current.hours,
          stage: stages[current.stage].name,
          outcome: approve ? 'Advanced to ' + stages[current.stage + 1].name : 'Changes requested',
          feedback: feedback.trim(),
        }],
      }), approve ? 'Stage advancement recorded.' : 'Feedback returned to the clinician.');
      setFeedback('');
    }

    function mySupervision() {
      const recentSupervision = learner.supervision.at(-1);
      return node('section', null, node('h2', null, 'My supervision'),
        node('div', { className: 'academy-grid academy-grid-two' },
          card('My stage review',
            node('p', null, learner.request
              ? 'Awaiting senior sign-off since ' + date(learner.request.at) + '.'
              : 'No stage review awaiting sign-off.'),
            button('View my competencies', () => navigate('Competencies'))),
          card('My supervision record',
            node('p', null, recentSupervision
              ? 'Latest logged session: ' + date(recentSupervision.at) + '.'
              : 'No supervision sessions have been logged for you.')),
          card('Feedback from my supervisor',
            learner.history.length ? node('ul', null, ...learner.history.map(entry =>
              node('li', { key: entry.at }, date(entry.at), ' · ', entry.outcome, ' · ', entry.feedback)))
              : node('p', null, 'Feedback from stage reviews will appear here.'))));
    }

    function supervisingClinicianDashboard() {
      const learners = clinicians.map(clinician => ({
        ...clinician, record: record(records, clinician.id),
      }));
      const regions = [...new Set(learners.map(clinician => clinician.region))];
      const totals = [
        [learners.length, 'Active learners'],
        [learners.filter(clinician => progress(clinician.record) === required.length).length, 'Required learning complete'],
        [learners.filter(clinician => clinician.record.request).length, 'Awaiting sign-off'],
        [learners.reduce((sum, clinician) => sum + clinician.record.supervision.length, 0), 'Supervision sessions logged'],
      ];
      return node('section', null, node('h2', null, 'Supervising clinician dashboard'),
        node('p', null, 'Senior clinical development team · cohort oversight, assessments and sign-off'),
        node('div', { className: 'academy-stats academy-supervision-stats' },
          ...totals.map(([value, label]) =>
            node('div', { className: 'academy-card', key: label }, node('strong', null, value), node('span', null, label)))),
        node('section', { className: 'academy-card academy-regional-chart' },
          node('h3', null, 'Required learning completion by region'),
          ...regions.map(region => {
            const regionalLearners = learners.filter(clinician => clinician.region === region);
            const total = regionalLearners.length * required.length;
            const done = regionalLearners.reduce((sum, clinician) => sum + progress(clinician.record), 0);
            return node('div', { className: 'academy-chart-row', key: region },
              node('span', null, region),
              node('progress', { value: done, max: total, 'aria-label': region + ' required learning completion' }),
              node('span', { className: 'academy-chart-value' }, percentage(done, total) + '%'));
          })),
        node('h3', { className: 'academy-oversight-heading' }, 'Clinician oversight'),
        node('div', { className: 'academy-table' }, node('table', null,
          node('thead', null, node('tr', null, ...['Clinician', 'Region', 'Programme', 'Progress', 'Learning status'].map(label =>
            node('th', { key: label, scope: 'col' }, label)))),
          node('tbody', null, ...learners.map(clinician => node('tr', { key: clinician.id },
            node('th', { scope: 'row' }, button(clinician.name, () => {
              setSelected(clinician.id);
              setFeedback('');
              setObjective('');
              setAssignment('');
            }, { 'aria-pressed': selected === clinician.id })),
            node('td', null, clinician.region), node('td', null, clinician.programme),
            node('td', null, percentage(progress(clinician.record), required.length) + '%'),
            node('td', null, node('span', {
              className: 'academy-badge', 'data-status': learnerStatus(clinician.record),
            }, learnerStatus(clinician.record)))))))),
        node('div', { className: 'academy-grid academy-grid-two' },
          card(clinicians.find(clinician => clinician.id === selected).name,
            node('p', null, progress(review), ' of ', required.length, ' required resources recorded.'),
            node('p', null, 'Knowledge check: ', review.assessment || 'Pending', ' · Learning hours: ', review.hours),
            review.request && node('blockquote', null, review.request.evidence),
            review.request ? node('div', null,
              node('label', null, 'Senior review feedback', node('textarea', { value: feedback, onChange: event => setFeedback(event.target.value) })),
              node('div', { className: 'academy-actions' },
                button('Approve advancement', () => decide(true), { disabled: !feedback.trim() }),
                button('Request changes', () => decide(false), { disabled: !feedback.trim() })))
              : node('p', null, 'No pending review.')),
          card('Learning assignments',
            node('label', null, 'Assign a resource', node('select', { value: assignment, onChange: event => setAssignment(event.target.value) },
              node('option', { value: '' }, 'Select a resource'),
              ...resources.filter(resource => !review.assigned.includes(resource.title)).map(resource =>
                node('option', { key: resource.id, value: resource.title }, resource.title)))),
            button('Assign learning', () => {
              save(selected, current => ({ ...current, assigned: [...current.assigned, assignment] }), 'Learning assigned.');
              setAssignment('');
            }, { disabled: !assignment }),
            review.assigned.length > 0 && node('ul', null, ...review.assigned.map(title => node('li', { key: title }, title)))),
          card('Supervision notes',
            node('label', null, 'Learning objective or feedback', node('textarea', { value: objective, onChange: event => setObjective(event.target.value) })),
            button('Log supervision', () => {
              save(selected, current => ({
                ...current, supervision: [...current.supervision, { at: new Date().toISOString(), note: objective.trim() }],
              }), 'Supervision recorded.');
              setObjective('');
            }, { disabled: !objective.trim() }),
            node('ul', null, ...review.supervision.map(item => node('li', { key: item.at }, date(item.at), ' · ', item.note))))),
        node(Certificates, { key: selected, clinicianId: selected, canAttach: true, signedOff: review.stage > 0 }));
    }

    function switchDemoRole() {
      setSupervisorMode(!supervisorMode);
      setSelected('alex');
      setFeedback('');
      setObjective('');
      setAssignment('');
      navigate('My Learning');
    }

    const views = { 'My Learning': overview, 'Resource Library': library, 'Case Studies': library,
      'Upcoming Seminars': seminarView, 'My Supervision': mySupervision, Competencies: competencies };

    return node('div', { className: 'academy' },
      node('header', { className: 'academy-header' },
        node('div', null, node('h1', null, 'NEXUS Academy'),
          node('p', null, 'Clinician education, supervised practice and competency development.')),
        node('div', { className: 'academy-grade' },
          node('small', null, supervisorMode ? 'Senior clinical development' : 'Current stage'),
          node('strong', null, supervisorMode ? 'Supervising clinician' : stages[learner.stage].name))),
      node('aside', { className: 'academy-role-bar' },
        node('div', null,
          node('strong', null, supervisorMode ? 'Supervising clinician view' : 'Developing clinician view'),
          node('p', null, 'Demo roles. Live supervision requires senior-team permissions.')),
        button(supervisorMode ? 'Return to developing clinician view' : 'Preview supervising clinician view', switchDemoRole)),
      !supervisorMode && section === 'My Learning' && stats(),
      !supervisorMode && node('nav', { className: 'academy-tabs', 'aria-label': 'Academy sections' },
        ...sections.map(label => button(label, () => navigate(label), { key: label, 'aria-current': section === label ? 'page' : undefined }))),
      node('div', { role: 'status', className: 'academy-notice' }, notice),
      ...[supervisorMode ? supervisingClinicianDashboard() : views[section]()].flat());
  };
}
