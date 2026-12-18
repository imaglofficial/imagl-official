(() => {
  const log = document.querySelector('[data-chat-log]');
  const form = document.querySelector('[data-chat-form]');
  if (!log || !form) return;

  const status = document.querySelector('[data-chat-status]');
  const steps = [...form.querySelectorAll('[data-chat-step]')];
  const transcript = [];
  let topic = '';

  function addMessage(role, text) {
    const item = document.createElement('div');
    item.className = `chat-message chat-message--${role}`;
    item.textContent = text;
    log.append(item);
    log.scrollTop = log.scrollHeight;
    transcript.push({ role, text });
  }

  function showStep(name) {
    steps.forEach(step => { step.hidden = step.dataset.chatStep !== name; });
    status.textContent = '';
    status.classList.remove('is-error', 'is-success');
    const field = form.querySelector(`[data-chat-step="${name}"] input, [data-chat-step="${name}"] textarea, [data-chat-step="${name}"] button`);
    field?.focus();
  }

  function sayStatus(message, kind = '') {
    status.textContent = message;
    status.classList.remove('is-error', 'is-success');
    if (kind) status.classList.add(`is-${kind}`);
  }

  addMessage('assistant', 'Hello. I’m IMAGL Mitra. I’m here to listen and pass your message to the IMAGL team.');

  form.querySelectorAll('[data-topic]').forEach(button => button.addEventListener('click', () => {
    topic = button.dataset.topic;
    addMessage('visitor', topic);
    addMessage('assistant', 'Thank you. You can share your name and an email if you would like a reply. Both are optional.');
    showStep('details');
  }));

  form.querySelector('[data-chat-continue]').addEventListener('click', () => {
    const email = form.elements.email;
    if (email.value.trim() && !email.checkValidity()) {
      sayStatus('Please enter a valid email address, or leave it blank.', 'error');
      email.focus();
      return;
    }
    const name = form.elements.name.value.trim();
    addMessage('visitor', name ? `My name is ${name}.` : 'I would like to stay anonymous.');
    addMessage('assistant', 'Whenever you are ready, write your message below.');
    showStep('message');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const website = form.elements.website.value.trim();
    if (website) return;
    const details = form.elements.details.value.trim();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim().toLowerCase();
    if (details.length < 10) {
      sayStatus('Please share a little more so the team can understand your message.', 'error');
      form.elements.details.focus();
      return;
    }
    if (email && !form.elements.email.checkValidity()) {
      sayStatus('Please enter a valid email address, or leave it blank.', 'error');
      showStep('details');
      form.elements.email.focus();
      return;
    }
    if (!window.sb) {
      sayStatus('The message service is temporarily unavailable. Your message is still here; please try again later.', 'error');
      return;
    }

    addMessage('visitor', details);
    const payload = {
      name: name || 'Guest',
      email: email || null,
      topic,
      details,
      conversation: transcript.slice()
    };
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'SENDING…';
    try {
      const { error } = await sb.from('contact_submissions').insert(payload);
      if (error) throw error;
      addMessage('assistant', 'Thank you for sharing. Your message has been saved for the IMAGL team.');
      showStep('done');
      sayStatus('Message sent successfully.', 'success');
    } catch (error) {
      console.error('IMAGL contact submission failed:', error);
      sayStatus('We could not save your message just now. Please try again in a moment.', 'error');
      transcript.pop();
      log.lastElementChild?.remove();
    } finally {
      button.disabled = false;
      button.innerHTML = 'SEND TO IMAGL <span>→</span>';
    }
  });

  form.querySelector('[data-chat-restart]').addEventListener('click', () => location.reload());
})();
