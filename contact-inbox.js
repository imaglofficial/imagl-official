(() => {
  const list = document.querySelector('[data-contact-inbox]');
  const status = document.querySelector('[data-inbox-status]');
  if (!list || !status) return;
  let loaded = false;
  let loading = false;

  document.addEventListener('imagl-auth-ready', loadInbox);
  if (window.imaglUser) loadInbox();
  else if (window.sb) window.sb.auth.getUser().then(({ data }) => {
    window.imaglUser = data?.user || null;
    loadInbox();
  });

  async function loadInbox() {
    if (loaded || loading) return;
    if (!window.imaglUser) {
      status.textContent = 'Sign in with an IMAGL administrator account to open this inbox.';
      list.innerHTML = '<a class="button button-red" href="login.html">SIGN IN</a>';
      return;
    }
    if (window.imaglUser.app_metadata?.role !== 'admin') {
      status.textContent = 'This private inbox is available to IMAGL administrators only.';
      return;
    }
    loaded = true;
    loading = true;
    status.textContent = 'Loading messages…';
    try {
      const { data, error } = await sb.from('contact_submissions')
        .select('id,name,email,topic,details,conversation,status,created_at')
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      if (!data?.length) {
        status.textContent = 'No contact messages yet.';
        return;
      }
      status.textContent = `${data.length} recent message${data.length === 1 ? '' : 's'}`;
      list.innerHTML = data.map(renderSubmission).join('');
      list.querySelectorAll('[data-set-status]').forEach(button => button.addEventListener('click', () => updateStatus(button.dataset.id, button.dataset.setStatus)));
    } catch (error) {
      console.error('IMAGL contact inbox could not load:', error);
      status.textContent = 'The inbox could not load. Apply the contact inbox database migration, then try again.';
      status.classList.add('is-error');
      loaded = false;
    } finally {
      loading = false;
    }
  }

  function renderSubmission(item) {
    const transcript = Array.isArray(item.conversation) ? item.conversation : [];
    const messages = transcript.map(message => `<li><strong>${esc(message.role === 'visitor' ? 'Visitor' : 'IMAGL Mitra')}</strong><p>${esc(message.text)}</p></li>`).join('');
    const replyEmail = item.email ? `<a href="mailto:${encodeURIComponent(item.email)}">${esc(item.email)}</a>` : 'No reply email provided';
    return `<article class="inbox-card"><header class="inbox-card-head"><div><span class="inbox-topic">${esc(item.topic)}</span><h2>${esc(item.name)}</h2><p>${replyEmail}</p></div><span class="inbox-status inbox-status--${esc(item.status)}">${esc(item.status)}</span></header><time>${esc(new Date(item.created_at).toLocaleString())}</time><p class="inbox-details">${esc(item.details)}</p><details><summary>View conversation (${transcript.length} messages)</summary><ol class="inbox-transcript">${messages || '<li>No transcript saved.</li>'}</ol></details><div class="inbox-actions">${item.status !== 'reviewed' ? `<button type="button" data-id="${esc(item.id)}" data-set-status="reviewed">MARK REVIEWED</button>` : ''}${item.status !== 'closed' ? `<button type="button" data-id="${esc(item.id)}" data-set-status="closed">CLOSE</button>` : ''}${item.status !== 'new' ? `<button type="button" data-id="${esc(item.id)}" data-set-status="new">MARK NEW</button>` : ''}</div></article>`;
  }

  async function updateStatus(id, nextStatus) {
    const { error } = await sb.from('contact_submissions').update({ status: nextStatus }).eq('id', id);
    if (error) {
      status.textContent = 'Could not update the message status.';
      status.classList.add('is-error');
      return;
    }
    loaded = false;
    loading = false;
    await loadInbox();
  }
})();
