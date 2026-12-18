const $=s=>document.querySelector(s); const say=(el,msg,bad=false)=>{if(el){el.textContent=msg;el.classList.toggle('danger',bad)}}; const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); const requireLogin=()=>{if(!window.imaglUser){location.href='login.html';return false}return true};

(() => {
  if (/\/(?:contact(?:\.html)?)\/?$/i.test(window.location.pathname)) return;
  if (document.querySelector('.mitra-float')) return;
  if (!document.querySelector('link[data-mitra-widget]')) {
    const styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = 'mitra-widget.css';
    styles.dataset.mitraWidget = '';
    document.head.append(styles);
  }
  const mount = () => {
    if (document.querySelector('.mitra-float')) return;
    const link = document.createElement('a');
    link.className = 'mitra-float';
    link.href = 'contact.html#mitra-title';
    link.setAttribute('aria-label', 'Ask me — open the IMAGL Mitra contact chatbot');
    const prompt = document.createElement('span');
    prompt.className = 'mitra-ask';
    prompt.textContent = 'Ask me';
    const mascot = document.createElement('img');
    mascot.className = 'mitra-mascot';
    mascot.src = 'assets/imagl-mitra-photo.svg?v=3373';
    mascot.alt = '';
    mascot.width = 480;
    mascot.height = 500;
    mascot.loading = 'lazy';
    const name = document.createElement('span');
    name.className = 'mitra-name';
    name.textContent = 'IMAGL Mitra';
    link.append(prompt, mascot, name);
    document.body.append(link);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
