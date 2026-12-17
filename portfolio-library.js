(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORAGE_KEY = 'oga-portfolio-image-library-v1';
  const MAX_FILE_SIZE = 2 * 1024 * 1024;
  const TYPES = ['image/jpeg','image/png','image/webp','image/gif'];
  let images = [];

  const setStatus = (message, error = false) => {
    const el = $('libraryStatus');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-error', error);
  };
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function readLibrary() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      images = Array.isArray(saved) ? saved.filter(item => item && item.data && item.name) : [];
    } catch {
      images = [];
      setStatus('The saved library could not be read. Your browser storage may be full or damaged.', true);
    }
    render();
  }
  function saveLibrary() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(images));
      return true;
    } catch {
      setStatus('Browser storage is full. Try smaller images or delete some old ones.', true);
      return false;
    }
  }
  function render() {
    $('libraryCount').textContent = images.length + (images.length === 1 ? ' IMAGE' : ' IMAGES');
    $('libraryGrid').innerHTML = images.map(item => '<article class="library-card"><a class="library-image" href="' + escapeHtml(item.data) + '" target="_blank" rel="noreferrer"><img loading="lazy" src="' + escapeHtml(item.data) + '" alt="' + escapeHtml(item.name) + '"></a><div class="library-card-footer"><span title="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + '</span><div><button type="button" data-download="' + escapeHtml(item.id) + '">Download</button><button type="button" data-delete="' + escapeHtml(item.id) + '" class="library-delete">Delete</button></div></div></article>').join('');
    if (!images.length) $('libraryGrid').innerHTML = '<div class="library-empty"><strong>Your library is ready.</strong><span>Upload your first project image to get started.</span></div>';
  }
  function upload(list) {
    const selected = Array.from(list || []);
    if (!selected.length) return;
    let completed = 0;
    let failed = 0;
    const valid = selected.filter(file => {
      if (!TYPES.includes(file.type)) { setStatus(file.name + ': use JPG, PNG, WEBP or GIF.', true); failed++; return false; }
      if (file.size > MAX_FILE_SIZE) { setStatus(file.name + ': larger than 2 MB. Please resize it first.', true); failed++; return false; }
      return true;
    });
    let index = 0;
    const next = () => {
      if (index >= valid.length) {
        $('libraryFiles').value = '';
        if (completed) setStatus(completed + (completed === 1 ? ' image saved in this browser.' : ' images saved in this browser.'));
        else if (failed) setStatus('No images were added. Check the file limits above.', true);
        render();
        return;
      }
      const file = valid[index++];
      const reader = new FileReader();
      reader.onload = () => {
        const previous = images;
        images = [{ id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), name: file.name, type: file.type, data: reader.result, addedAt: new Date().toISOString() }, ...images];
        if (saveLibrary()) completed++;
        else { images = previous; failed++; }
        next();
      };
      reader.onerror = () => { failed++; setStatus('Could not read ' + file.name + '.', true); next(); };
      reader.readAsDataURL(file);
    };
    next();
  }

  $('libraryUpload')?.addEventListener('click', () => $('libraryFiles').click());
  $('libraryFiles')?.addEventListener('change', event => upload(event.target.files));
  $('libraryGrid')?.addEventListener('click', event => {
    const remove = event.target.closest('[data-delete]');
    const download = event.target.closest('[data-download]');
    if (remove) {
      const item = images.find(image => image.id === remove.dataset.delete);
      if (item && confirm('Delete "' + item.name + '" from this browser?')) {
        images = images.filter(image => image.id !== item.id);
        if (saveLibrary()) { render(); setStatus('Image deleted from this browser.'); }
      }
    }
    if (download) {
      const item = images.find(image => image.id === download.dataset.download);
      if (!item) return;
      const link = document.createElement('a');
      link.href = item.data;
      link.download = item.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  });
  const drop = $('libraryDrop');
  if (drop) {
    ['dragenter','dragover'].forEach(type => drop.addEventListener(type, event => { event.preventDefault(); drop.classList.add('is-dragging'); }));
    ['dragleave','drop'].forEach(type => drop.addEventListener(type, event => { event.preventDefault(); drop.classList.remove('is-dragging'); }));
    drop.addEventListener('drop', event => upload(event.dataTransfer.files));
  }
  readLibrary();
  setStatus('Ready. Images are saved only in this browser on this device.');
})();