(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cfg = window.PORTFOLIO_CONFIG || {};
  const TYPES = ['image/jpeg','image/png','image/webp','image/gif'];
  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  const originals = [
    {name:'A moment in the mirror',src:'images/oga-portrait.webp'},
    {name:'Behind the lens',src:'images/oga-mirror.webp'}
  ];
  let supabase = null;
  let session = null;
  let images = [];

  const setStatus = (message,error=false) => {
    const el=$('libraryStatus'); if(!el)return;
    el.textContent=message; el.classList.toggle('is-error',error);
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render() {
    const total=originals.length+images.length;
    $('libraryCount').textContent=total+(total===1?' IMAGE':' IMAGES');
    const fixed=originals.map((item,i)=>'<article class="library-card"><a class="library-image" href="'+esc(item.src)+'" target="_blank" rel="noreferrer"><img loading="lazy" src="'+esc(item.src)+'" alt="'+esc(item.name)+'"></a><div class="library-card-footer"><span>'+esc(item.name)+'</span><div><span>ORIGINAL PHOTO</span></div></div></article>').join('');
    const uploaded=images.map(item=>'<article class="library-card"><a class="library-image" href="'+esc(item.public_url)+'" target="_blank" rel="noreferrer"><img loading="lazy" src="'+esc(item.public_url)+'" alt="'+esc(item.file_name)+'"></a><div class="library-card-footer"><span title="'+esc(item.file_name)+'">'+esc(item.file_name)+'</span><div><button type="button" data-download="'+esc(item.id)+'">Download</button>'+(session?'<button type="button" data-delete="'+esc(item.id)+'" class="library-delete">Delete</button>':'')+'</div></div></article>').join('');
    $('libraryGrid').innerHTML=fixed+uploaded;
    $('libraryWorkspace').hidden=false;
    $('libraryLogin').hidden=Boolean(session);
    $('libraryUpload').disabled=!session;
    $('libraryDrop').hidden=!session;
    $('libraryLogout').hidden=!session;
  }
  async function loadImages() {
    const {data,error}=await supabase.from('portfolio_images').select('id,file_name,storage_path,public_url,content_type,size_bytes,created_at').order('created_at',{ascending:false});
    if(error)throw error;
    images=data||[]; render();
  }
  async function upload(files) {
    const selected=Array.from(files||[]);
    if(!selected.length)return;
    let saved=0,failed=0;
    for(const file of selected) {
      try {
        if(!TYPES.includes(file.type))throw new Error('Use JPG, PNG, WEBP or GIF.');
        if(file.size>MAX_FILE_SIZE)throw new Error('Maximum image size is 10 MB.');
        if(!session)throw new Error('Sign in first.');
        const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
        const path=session.user.id+'/'+crypto.randomUUID()+'.'+ext;
        const {error:uploadError}=await supabase.storage.from('portfolio-images').upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type});
        if(uploadError)throw uploadError;
        const {data:publicData}=supabase.storage.from('portfolio-images').getPublicUrl(path);
        const {error:insertError}=await supabase.from('portfolio_images').insert({
          file_name:file.name,storage_path:path,public_url:publicData.publicUrl,content_type:file.type,size_bytes:file.size
        });
        if(insertError) {
          await supabase.storage.from('portfolio-images').remove([path]);
          throw insertError;
        }
        saved++;
        setStatus('Uploaded '+saved+' of '+selected.length+' image(s)…');
      } catch(error) { failed++; setStatus(file.name+': '+(error.message||'Upload failed'),true); }
    }
    $('libraryFiles').value='';
    await loadImages();
    if(saved) setStatus(saved+' image(s) uploaded. They are now visible on every device.'+(failed?' '+failed+' failed.':''));
    else if(failed)setStatus('Upload failed: '+selected.map(file=>file.name).join(', ')+'. '+(failed===selected.length?'Check your admin permission and the detailed error shown above.':'Some files could not be uploaded.'),true);
  }
  async function signIn(event) {
    event.preventDefault();
    const button=$('libraryLoginButton'); button.disabled=true;
    try {
      const {data,error}=await supabase.auth.signInWithPassword({email:$('libraryEmail').value.trim(),password:$('libraryPassword').value});
      if(error)throw error;
      session=data.session;
      $('libraryPassword').value='';
      render();
      setStatus('Signed in. You can now upload and manage images.');
    } catch(error) { setStatus(error.message||'Sign-in failed.',true); }
    finally {button.disabled=false;}
  }
  async function removeImage(id) {
    const item=images.find(row=>row.id===id); if(!item)return;
    if(!confirm('Delete "'+item.file_name+'" from the online library?'))return;
    const {error:storageError}=await supabase.storage.from('portfolio-images').remove([item.storage_path]);
    if(storageError)throw storageError;
    const {error}=await supabase.from('portfolio_images').delete().eq('id',id);
    if(error)throw error;
    images=images.filter(row=>row.id!==id); render(); setStatus('Image deleted from the online library.');
  }
  async function start() {
    if(!cfg.supabaseUrl||!cfg.publishableKey) {
      setStatus('Cloud storage configuration is missing. The original two photos remain visible.',true);
      $('libraryLogin').hidden=true; $('libraryWorkspace').hidden=true; renderOriginalsOnly(); return;
    }
    try {
      const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.57.0');
      supabase=createClient(cfg.supabaseUrl,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
      const {data}=await supabase.auth.getSession(); session=data.session;
      await loadImages();
      $('libraryLoginForm').addEventListener('submit',signIn);
      $('libraryLogout').addEventListener('click',async()=>{
        await supabase.auth.signOut(); session=null; render(); setStatus('Signed out. The public gallery remains visible.');
      });
      $('libraryUpload').addEventListener('click',()=>$('libraryFiles').click());
      $('libraryFiles').addEventListener('change',event=>upload(event.target.files));
      $('libraryGrid').addEventListener('click',async event=>{
        const del=event.target.closest('[data-delete]'),download=event.target.closest('[data-download]');
        if(del)try{await removeImage(del.dataset.delete)}catch(error){setStatus(error.message||'Could not delete image.',true)}
        if(download){const item=images.find(row=>row.id===download.dataset.download);if(!item)return;const a=document.createElement('a');a.href=item.public_url;a.download=item.file_name;a.click();}
      });
      const drop=$('libraryDrop');
      ['dragenter','dragover'].forEach(type=>drop.addEventListener(type,event=>{event.preventDefault();drop.classList.add('is-dragging')}));
      ['dragleave','drop'].forEach(type=>drop.addEventListener(type,event=>{event.preventDefault();drop.classList.remove('is-dragging')}));
      drop.addEventListener('drop',event=>upload(event.dataTransfer.files));
      supabase.auth.onAuthStateChange((_event,newSession)=>{session=newSession;render();});
      render();
      setStatus(session?'Online library ready.':'Gallery is online. Sign in to upload or delete images.');
    } catch(error) {
      setStatus('Could not connect to the online image library: '+(error.message||'unknown error'),true);
      renderOriginalsOnly();
    }
  }
  function renderOriginalsOnly() {
    $('libraryCount').textContent=originals.length+' IMAGES';
    $('libraryGrid').innerHTML=originals.map(item=>'<article class="library-card"><a class="library-image" href="'+esc(item.src)+'" target="_blank" rel="noreferrer"><img loading="lazy" src="'+esc(item.src)+'" alt="'+esc(item.name)+'"></a><div class="library-card-footer"><span>'+esc(item.name)+'</span></div></article>').join('');
  }
  start();
})();