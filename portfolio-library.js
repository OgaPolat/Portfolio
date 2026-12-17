(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cfg = window.PORTFOLIO_CONFIG || {};
  const ready = Boolean(cfg.supabaseUrl && cfg.publishableKey);
  const bucket = 'portfolio-media';
  let session = null;
  let files = [];
  const setStatus = (message, error = false) => {
    const el = $('libraryStatus');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-error', error);
  };
  const api = async (path, options = {}, auth = true) => {
    if (!ready) throw new Error('Image library is not connected yet. Add the Supabase URL and publishable key in portfolio-config.js, then apply portfolio-library-setup.sql.');
    const headers = { apikey: cfg.publishableKey, ...(options.headers || {}) };
    if (auth) {
      if (!session?.access_token) throw new Error('Please sign in to your studio account.');
      headers.Authorization = 'Bearer ' + session.access_token;
    }
    const response = await fetch(cfg.supabaseUrl.replace(/\/$/, '') + path, { ...options, headers });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.msg || body?.message || body?.error_description || body?.error || 'The request could not be completed.');
    return body;
  };
  const publicUrl = name => cfg.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/public/' + bucket + '/' + name.split('/').map(encodeURIComponent).join('/');
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function showWorkspace() {
    $('libraryLogin').hidden = true;
    $('libraryWorkspace').hidden = false;
    $('libraryWelcome').textContent = 'Your image library';
    loadFiles();
  }
  async function loadFiles() {
    try {
      setStatus('Loading your images…');
      const result = await api('/storage/v1/object/list/' + bucket, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefix: '', limit: 200, offset: 0, sortBy: { column: 'created_at', order: 'desc' } })
      });
      files = (Array.isArray(result) ? result : []).filter(item => item.name && item.name !== '.emptyFolderPlaceholder');
      $('libraryCount').textContent = files.length + (files.length === 1 ? ' IMAGE' : ' IMAGES');
      $('libraryGrid').innerHTML = files.map(item => {
        const url = publicUrl(item.name);
        return '<article class="library-card"><a class="library-image" href="' + escapeHtml(url) + '" target="_blank" rel="noreferrer"><img loading="lazy" src="' + escapeHtml(url) + '" alt="' + escapeHtml(item.name) + '"></a><div class="library-card-footer"><span title="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + '</span><div><button type="button" data-copy="' + escapeHtml(item.name) + '">Copy URL</button><button type="button" data-delete="' + escapeHtml(item.name) + '" class="library-delete">Delete</button></div></div></article>';
      }).join('');
      if (!files.length) $('libraryGrid').innerHTML = '<div class="library-empty"><strong>Your library is ready.</strong><span>Upload your first project image to get started.</span></div>';
      setStatus(files.length ? 'All images are up to date.' : 'No images yet. Upload your first image.');
    } catch (error) { setStatus(error.message, true); }
  }
  async function upload(list) {
    const selected = Array.from(list || []);
    if (!selected.length) return;
    for (const file of selected) {
      if (!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)) { setStatus(file.name + ': unsupported image type.', true); continue; }
      if (file.size > 10 * 1024 * 1024) { setStatus(file.name + ': larger than 10 MB.', true); continue; }
      const extension = ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[file.type];
      const path = crypto.randomUUID() + '.' + extension;
      try {
        setStatus('Uploading ' + file.name + '…');
        await api('/storage/v1/object/' + bucket + '/' + path, {
          method: 'POST',
          headers: { 'Content-Type': file.type, 'x-upsert': 'false', 'cache-control': '3600' },
          body: file
        });
      } catch (error) { setStatus(file.name + ': ' + error.message, true); return; }
    }
    $('libraryFiles').value = '';
    await loadFiles();
    setStatus(selected.length + (selected.length === 1 ? ' image uploaded.' : ' images uploaded.'));
  }
  $('libraryLoginForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    try {
      const result = await api('/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: $('libraryEmail').value.trim(), password: $('libraryPassword').value })
      }, false);
      session = result;
      $('libraryPassword').value = '';
      showWorkspace();
    } catch (error) { setStatus(error.message, true); }
    finally { button.disabled = false; }
  });
  $('libraryUpload')?.addEventListener('click', () => $('libraryFiles').click());
  $('libraryFiles')?.addEventListener('change', event => upload(event.target.files));
  $('libraryLogout')?.addEventListener('click', () => {
    session = null; files = []; $('libraryWorkspace').hidden = true; $('libraryLogin').hidden = false;
    $('libraryGrid').replaceChildren(); $('libraryCount').textContent = '0 IMAGES'; setStatus('Signed out.');
  });
  $('libraryGrid')?.addEventListener('click', async event => {
    const copy = event.target.closest('[data-copy]');
    const remove = event.target.closest('[data-delete]');
    if (copy) {
      try { await navigator.clipboard.writeText(publicUrl(copy.dataset.copy)); setStatus('Image URL copied.'); }
      catch { setStatus('Clipboard access is unavailable in this browser.', true); }
    }
    if (remove && confirm('Delete this image permanently?')) {
      try {
        await api('/storage/v1/object/' + bucket, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [remove.dataset.delete] }) });
        await loadFiles(); setStatus('Image deleted.');
      } catch (error) { setStatus(error.message, true); }
    }
  });
  const drop = $('libraryDrop');
  if (drop) {
    ['dragenter','dragover'].forEach(type => drop.addEventListener(type, event => { event.preventDefault(); drop.classList.add('is-dragging'); }));
    ['dragleave','drop'].forEach(type => drop.addEventListener(type, event => { event.preventDefault(); drop.classList.remove('is-dragging'); }));
    drop.addEventListener('drop', event => upload(event.dataTransfer.files));
  }
  if (!ready) {
    $('libraryLoginForm')?.querySelector('button')?.setAttribute('disabled','disabled');
    setStatus('Setup required: connect this library to Supabase before signing in.', true);
  }
})();