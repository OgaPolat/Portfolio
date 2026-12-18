(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cfg = window.PORTFOLIO_CONFIG || {};
  const BUCKET = 'portfolio-images';
  const TYPES = ['image/jpeg','image/png','image/webp','image/gif'];
  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  let supabase = null;
  let session = null;
  let images = [];
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const status = (message,error=false) => {
    const el=$('libraryStatus'); if(!el)return;
    el.textContent=message; el.classList.toggle('is-error',error);
  };
  function render() {
    const total=images.length;
    $('libraryCount').textContent=total+' '+(total===1?'PHOTOGRAPH':'PHOTOGRAPHS');
    $('libraryLoginForm').hidden=Boolean(session);
    $('librarySignedIn').hidden=!session;
    $('libraryUploadArea').hidden=!session;
    if(!total) {
      $('libraryGrid').innerHTML='<div class="library-empty"><strong>The gallery is waiting for its first photograph.</strong><span>Sign in and add an image to start the collection.</span></div>';
    } else {
      $('libraryGrid').innerHTML=images.map((item,index)=>'<article class="library-card"><a class="library-image" href="'+esc(item.public_url)+'" target="_blank" rel="noreferrer"><img loading="lazy" src="'+esc(item.public_url)+'" alt="'+esc(item.file_name)+'"></a><div class="library-card-footer"><span title="'+esc(item.file_name)+'">'+String(index+1).padStart(2,'0')+' / '+esc(item.file_name)+'</span>'+(session?'<button type="button" data-delete="'+esc(item.id)+'" class="library-delete" aria-label="Delete '+esc(item.file_name)+'">Delete photo</button>':'')+'</div></article>').join('');
    }
  }
  async function loadImages() {
    const {data,error}=await supabase.from('portfolio_images').select('id,file_name,storage_path,public_url,content_type,size_bytes,created_at').order('created_at',{ascending:false});
    if(error) throw error;
    images=data||[]; render();
  }
  async function upload(files) {
    const selected=Array.from(files||[]);
    if(!selected.length)return;
    let saved=0;
    for(const file of selected) {
      let path=null;
      try {
        if(!session) throw new Error('Your session expired. Sign in again.');
        if(!TYPES.includes(file.type)) throw new Error('Unsupported file type. Use JPG, PNG, WEBP or GIF.');
        if(file.size>MAX_FILE_SIZE) throw new Error('This image is larger than 10 MB.');
        const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
        path=session.user.id+'/'+crypto.randomUUID()+'.'+ext;
        const {error:storageError}=await supabase.storage.from(BUCKET).upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type});
        if(storageError) throw new Error('Storage upload: '+storageError.message);
        const {data:publicData}=supabase.storage.from(BUCKET).getPublicUrl(path);
        const {error:rowError}=await supabase.from('portfolio_images').insert({
          file_name:file.name,storage_path:path,public_url:publicData.publicUrl,content_type:file.type,size_bytes:file.size
        });
        if(rowError) {
          await supabase.storage.from(BUCKET).remove([path]);
          throw new Error('Image record: '+rowError.message);
        }
        saved++;
      } catch(error) {
        status(file.name+': '+(error.message||'Upload failed'),true);
      }
    }
    $('libraryFiles').value='';
    try { await loadImages(); } catch(error) { status('Images may have uploaded, but the gallery could not refresh: '+error.message,true); return; }
    if(saved) status(saved+' photo(s) uploaded. They are now in the shared gallery on every device.');
    else status('No images uploaded. Read the detailed error above; it identifies whether storage or the image record was blocked.',true);
  }
  async function signIn(event) {
    event.preventDefault();
    const button=$('libraryLoginButton'); button.disabled=true;
    try {
      const identifier=$('libraryEmail').value.trim();
      const email=identifier.toLowerCase()==='oga'?'ogapolat2@gmail.com':identifier;
      const {data,error}=await supabase.auth.signInWithPassword({email,password:$('libraryPassword').value});
      if(error) throw error;
      session=data.session;
      $('libraryPassword').value='';
      render();
      status('Signed in. You can add and delete photographs.');
    } catch(error) { status('Sign-in failed: '+(error.message||'Check your email and password.'),true); }
    finally { button.disabled=false; }
  }
  async function removeImage(id) {
    const item=images.find(row=>row.id===id); if(!item)return;
    if(!confirm('Delete this photograph from the shared gallery?'))return;
    const {error:storageError}=await supabase.storage.from(BUCKET).remove([item.storage_path]);
    if(storageError) throw new Error('Could not delete the stored file: '+storageError.message);
    const {error}=await supabase.from('portfolio_images').delete().eq('id',id);
    if(error) throw new Error('The file was removed, but its gallery record could not be deleted: '+error.message);
    images=images.filter(row=>row.id!==id); render(); status('Photograph deleted from the shared gallery.');
  }
  async function start() {
    if(!cfg.supabaseUrl||!cfg.publishableKey) { status('Cloud gallery configuration is missing.',true); return; }
    try {
      const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.57.0');
      supabase=createClient(cfg.supabaseUrl,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
      const {data,error}=await supabase.auth.getSession();
      if(error) throw error;
      session=data.session;
      await loadImages();
      $('libraryLoginForm').addEventListener('submit',signIn);
      $('libraryLogout').addEventListener('click',async()=>{
        const {error}=await supabase.auth.signOut();
        if(error) { status('Sign out failed: '+error.message,true); return; }
        session=null; render(); status('Signed out. The public gallery is still visible.');
      });
      $('libraryUpload').addEventListener('click',()=>$('libraryFiles').click());
      $('libraryFiles').addEventListener('change',event=>upload(event.target.files));
      $('libraryGrid').addEventListener('click',async event=>{
        const button=event.target.closest('[data-delete]');
        if(button) try { await removeImage(button.dataset.delete); } catch(error) { status(error.message||'Could not delete photograph.',true); }
      });
      supabase.auth.onAuthStateChange((_event,newSession)=>{session=newSession;render();});
      render();
      status(session?'Your shared photo gallery is ready.':'Gallery is public. Sign in here to add or remove photos.');
    } catch(error) {
      status('Could not load the online gallery: '+(error.message||'Unknown connection error'),true);
    }
  }
  start();
})();