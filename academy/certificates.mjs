const storeName = 'certificates';
const competencyTitle = 'Competency in Psychedelic-Assisted Therapy';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nexus-academy-certificates', 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
      store.createIndex('clinician', 'clinicianId');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function useStore(mode, operation) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = operation(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

function listCertificates(clinicianId) {
  return useStore('readonly', store => store.index('clinician').getAll(clinicianId));
}

function downloadCertificate(certificate) {
  const address = URL.createObjectURL(certificate.file);
  const link = document.createElement('a');
  link.href = address;
  link.download = certificate.file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), 1000);
}

export function createCertificates(React) {
  const { createElement: h, useEffect, useState } = React;

  return function Certificates({ clinicianId, canAttach = false, signedOff }) {
    const [certificates, setCertificates] = useState(null);
    const [notice, setNotice] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
      let active = true;
      listCertificates(clinicianId).then(items => {
        if (active) setCertificates(items);
      }).catch(() => {
        if (active) setNotice('Certificates could not be loaded from browser storage.');
      });
      return () => { active = false; };
    }, [clinicianId]);

    async function attach(event) {
      event.preventDefault();
      if (!canAttach || !signedOff || saving) return;
      const form = event.currentTarget;
      const fields = new FormData(form);
      const title = fields.get('title').trim();
      const file = fields.get('certificate');
      if (!title || !file.size || file.size > 10 * 1024 * 1024) {
        setNotice('Enter a title and select a PDF up to 10 MB.');
        return;
      }
      setSaving(true);
      try {
        const signature = await file.slice(0, 5).text();
        if (!file.name.toLowerCase().endsWith('.pdf') || signature !== '%PDF-') {
          setNotice('Select a valid PDF certificate.');
          return;
        }
        const certificate = { clinicianId, title, file, attachedAt: new Date().toISOString() };
        const id = await useStore('readwrite', store => store.add(certificate));
        setCertificates(items => [...(items || []), { ...certificate, id }]);
        form.reset();
        setNotice('Certificate attached to the clinician’s record.');
      } catch {
        setNotice('Certificate could not be saved. Check that browser storage is available.');
      } finally {
        setSaving(false);
      }
    }

    return h('section', { className: 'academy-card academy-certificates' },
      h('h3', null, 'Certifications'),
      h('p', null, 'Certificates of competency and other qualifications issued by the senior team.'),
      certificates?.length > 0 && h('ul', { className: 'academy-certificate-list' },
        ...[...certificates].reverse().map(certificate => h('li', { key: certificate.id },
          h('div', null, h('strong', null, certificate.title),
            h('small', null, 'Attached ', new Intl.DateTimeFormat('en-AU', {
              dateStyle: 'medium', timeZone: 'Australia/Perth',
            }).format(new Date(certificate.attachedAt)))),
          h('button', { type: 'button', className: 'academy-button',
            onClick: () => downloadCertificate(certificate),
            'aria-label': 'Download PDF: ' + certificate.title }, 'Download PDF')))),
      certificates?.length === 0 && h('p', null, 'No certificates attached yet.'),
      canAttach && (signedOff
        ? h('form', { onSubmit: attach },
          h('label', null, 'Certificate title', h('input', {
            name: 'title', required: true, maxLength: 140, placeholder: competencyTitle, list: 'academy-certificate-titles',
          })),
          h('datalist', { id: 'academy-certificate-titles' }, h('option', { value: competencyTitle })),
          h('label', null, 'Certificate PDF (up to 10 MB)', h('input', {
            name: 'certificate', type: 'file', accept: '.pdf,application/pdf', required: true,
          })),
          h('button', { className: 'academy-button', disabled: saving || certificates === null },
            saving ? 'Attaching…' : 'Attach certificate'))
        : h('p', null, 'Certificates can be attached after a senior clinician signs off the training pathway.')),
      h('div', { className: 'academy-notice', role: 'status' }, notice));
  };
}
