const $=s=>document.querySelector(s); const say=(el,msg,bad=false)=>{if(el){el.textContent=msg;el.classList.toggle('danger',bad)}}; const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); const requireLogin=()=>{if(!window.imaglUser){location.href='login.html';return false}return true};

/* IMAGL Mitra — live-chat widget + site knowledge.
   Answers come from the IMAGL site guide (no external AI service).
   To leave a message for the team, visitors use contact.html. */
(() => {
  if (/\/(?:contact(?:\.html)?)\/?$/i.test(window.location.pathname)) return;
  if (document.querySelector('.mitra-widget')) return;
  if (!document.querySelector('link[data-mitra-widget]')) {
    const styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = 'mitra-widget.css';
    styles.dataset.mitraWidget = '';
    document.head.append(styles);
  }

  const AVATAR = 'assets/imagl-mitra-avatar.svg';

  /* ---------- Mitra brain ---------- */
  const isHindi = raw =>
    /[\u0900-\u097f]/.test(raw) ||
    /\b(kaun|kon|kya|kaise|kaisa|kaisi|batao|bataiye|hai|hain|mera|meri|aapka|aapke|aap|mujhe|chahiye|karna|karu|karun|kahan|kab|kyun|namaste|dhanyavaad|shukriya|kahani|bheju|bhejna|sunao|accha|theek|thik)\b/i.test(raw);

  /* Each rule: [pattern, english, hindi]. Answers may contain
     [label](url) links — only relative pages, instagram.com and
     youtube.com are rendered as links. */
  const RULES = [
    [/^(hi|hii+|hello|hey|namaste|namaskar|नमस्ते|नमस्कार|हैलो|हेलो)\b/i,
      'Hello! I’m Mitra, your IMAGL listening assistant. Ask me about IMAGL, sharing your story, accounts, or the community — I’m here to listen.',
      'नमस्ते! मैं Mitra हूँ, आपकी IMAGL listening assistant। IMAGL, अपनी कहानी भेजने, account या community के बारे में कुछ भी पूछिए — मैं सुनने के लिए यहाँ हूँ।'],
    [/\b(thank|thanks|dhanyavaad|shukriya|धन्यवाद|शुक्रिया)\b/i,
      'You’re most welcome. Every voice matters here — come back any time you want to share or ask something.',
      'आपका बहुत स्वागत है। यहाँ हर आवाज़ मायने रखती है — जब भी कुछ साझा करना या पूछना हो, आ जाइए।'],
    [/who are you|your name|tum kaun|aap kaun|तुम कौन|आप कौन|तुम्हारा नाम|आपका नाम/i,
      'I’m IMAGL Mitra, the listening assistant of IMAGL OFFICIAL. I answer questions from the IMAGL site guide in English and Hindi. For anything personal, you can [leave a message for the team](contact.html).',
      'मैं IMAGL Mitra हूँ, IMAGL OFFICIAL की listening assistant। मैं website की जानकारी से English और Hindi में जवाब देती हूँ। किसी personal बात के लिए आप [team को message छोड़ सकते हैं](contact.html)।'],
    [/\bceo\b|founder|owner|who (?:is|runs|made|started)|neeraj|नीरज|सीईओ|संस्थापक|मालिक|कौन चलाता|किसने बनाया/i,
      'IMAGL OFFICIAL was founded by Neeraj Kumar, its Founder & CEO, from Vaishali, Bihar, India. He is also a theatre artist, singer, film and music-video director, and video editor. His vision: “Every Story Matters. Every Voice Deserves to Be Heard.”',
      'IMAGL OFFICIAL के Founder और CEO Neeraj Kumar हैं, Vaishali, Bihar, India से। वे theatre artist, singer, film व music-video director और video editor भी हैं। उनका vision है: “Every Story Matters. Every Voice Deserves to Be Heard.”'],
    [/documentary|documentry|film|video ban|डॉक्यूमेंट्री|डाक्यूमेंट्री|फिल्म|वीडियो बन/i,
      'Selected stories may be featured by IMAGL. When you [share your story](share-story.html), tick the permission box that allows IMAGL to contact you about featuring it. The team reviews every submission first and contacts you if your story is selected.',
      'चुनिंदा कहानियाँ IMAGL द्वारा feature की जा सकती हैं। जब आप [अपनी कहानी भेजें](share-story.html), तो वह permission वाला box tick करें जिससे IMAGL आपसे संपर्क कर सके। Team हर कहानी पहले review करती है और चयन होने पर आपसे संपर्क करती है।'],
    [/(share|submit|publish|send|bhej).{0,30}(stor|kahani)|stor.{0,30}(share|submit|publish|send)|कहानी|स्टोरी|kahani/i,
      'You can share your story on the [Share Your Story](share-story.html) page — add a title, category and your story (you can even record a voice note). Stories stay private until the IMAGL team reviews and approves them for the public gallery. Only share details you are comfortable publishing, and never include passwords or bank details.',
      'आप [Share Your Story](share-story.html) page पर अपनी कहानी भेज सकते हैं — title, category और कहानी लिखें, चाहें तो voice note भी record कर सकते हैं। कहानी तब तक private रहती है जब तक IMAGL team उसे review करके public gallery के लिए approve न करे। केवल वही बातें साझा करें जिन्हें publish होने देना ठीक लगे, और password या bank details कभी न लिखें।'],
    [/stories page|read stor|gallery|dusro ki kahani|doosron|कहानियाँ पढ़|कहानी पढ़|गैलरी/i,
      'Approved stories from real people are published in the [Stories Gallery](stories.html). Every public story is reviewed first and shared with permission.',
      'असली लोगों की approved कहानियाँ [Stories Gallery](stories.html) में publish होती हैं। हर public कहानी पहले review होती है और permission के साथ साझा की जाती है।'],
    [/community|post|comment|like|कम्युनिटी|पोस्ट|कमेंट/i,
      'The [Community](community.html) is where signed-in members share thoughts, photos and encouragement, like posts, and leave respectful comments. Please follow the community guidelines — kindness first.',
      '[Community](community.html) में sign-in करके members अपने विचार, photos और प्रोत्साहन साझा करते हैं, posts like करते हैं और सम्मानजनक comments करते हैं। कृपया community guidelines का पालन करें — सबसे पहले kindness।'],
    [/(forgot|forget|reset|recover).{0,30}password|password.{0,30}(forgot|reset|recover|bhool)|पासवर्ड|password bhool/i,
      'Open [Login](login.html) and choose “Forgot password?”. Enter your account email, open the recovery link sent to you, then set a new password. Never share that link or any code with anyone.',
      '[Login](login.html) page पर “Forgot password?” चुनें। Account वाली email डालें, भेजा गया recovery link खोलें और नया password set करें। वह link या कोई code किसी के साथ share न करें।'],
    [/sign.?up|create (?:an? )?account|register|verification code|\botp\b|account|अकाउंट|खाता|साइन.?अप|वेरिफिकेशन|login|log in|sign in|लॉगिन/i,
      'Choose [Login / Sign Up](login.html). To create an account, add your display name, email and a password of at least 8 characters, then enter the 6-digit verification code sent to your inbox. Keep the code private. Already a member? Just sign in with your email and password.',
      '[Login / Sign Up](login.html) चुनें। Account बनाने के लिए display name, email और कम से कम 8 characters का password डालें, फिर inbox में आया 6-digit verification code डालें। Code किसी को न बताएँ। पहले से member हैं तो email और password से sign in करें।'],
    [/instagram|insta\b|इंस्टाग्राम|इन्स्टाग्राम/i,
      'Follow IMAGL OFFICIAL on Instagram: [@imaglofficial](https://instagram.com/imaglofficial) — stories, updates and community moments live there too.',
      'Instagram पर IMAGL OFFICIAL को follow करें: [@imaglofficial](https://instagram.com/imaglofficial) — कहानियाँ, updates और community moments वहाँ भी मिलते हैं।'],
    [/youtube|yt\b|यूट्यूब/i,
      'Watch IMAGL on YouTube: [@imaglofficial](https://www.youtube.com/@imaglofficial). New videos, conversations and community stories are posted there. You can also open the [YouTube page](youtube.html) on this site.',
      'YouTube पर IMAGL देखें: [@imaglofficial](https://www.youtube.com/@imaglofficial)। नए videos, conversations और community stories वहाँ आते हैं। इस site का [YouTube page](youtube.html) भी खोल सकते हैं।'],
    [/privacy|data|delete|remove|stored|safe|प्राइवेसी|डेटा|डिलीट|सुरक्षित/i,
      'Your contact messages are saved privately for authorised IMAGL administrators only, and stories stay private until approved. Passwords are handled by Supabase Authentication and are not visible to IMAGL staff. Read the full [Privacy page](privacy.html), and never send passwords, payment details or sensitive information in chat.',
      'आपके contact messages केवल authorised IMAGL administrators के लिए private तौर पर save होते हैं, और कहानियाँ approve होने तक private रहती हैं। Passwords Supabase Authentication संभालता है, IMAGL staff को नहीं दिखते। पूरी जानकारी [Privacy page](privacy.html) पर पढ़ें, और chat में password, payment या sensitive जानकारी कभी न भेजें।'],
    [/guideline|rules|terms|niyam|नियम|शर्तें|guidelines/i,
      'Our community guidelines are simple: share only what you have the right to share, be kind, and never post threats, harassment, hate, spam or anyone’s private information. Full details are on the [Terms page](terms.html).',
      'हमारे community guidelines सरल हैं: केवल वही साझा करें जिसका आपको अधिकार हो, kindness रखें, और धमकी, उत्पीड़न, नफ़रत, spam या किसी की private जानकारी कभी post न करें। पूरी जानकारी [Terms page](terms.html) पर है।'],
    [/contact|message|leave|suggestion|feedback|sampark|संपर्क|संदेश|सुझाव|मैसेज/i,
      'You can [leave a message for the IMAGL team](contact.html) — a suggestion, feedback or question. Your name and reply email are optional, and the message is saved privately for the team to review.',
      'आप [IMAGL team को message छोड़ सकते हैं](contact.html) — सुझाव, feedback या सवाल। नाम और reply email optional हैं, और message team के review के लिए private तौर पर save होता है।'],
    [/anonymous|gumnaam|नाम छिपा|बिना नाम/i,
      'Yes — on the [Share Your Story](share-story.html) page you can choose to publish anonymously. Your contact details remain private either way.',
      'हाँ — [Share Your Story](share-story.html) page पर आप anonymously publish करने का विकल्प चुन सकते हैं। आपकी contact details दोनों ही हाल में private रहती हैं।'],
    [/what is imagl|about imagl|meaning|full form|mission|imagl.*(do|mean)|इमागल क्या|imagl क्या|मिशन|उद्देश्य|मतलब/i,
      'IMAGL stands for “I Am A Good Listener.” It is a place where every voice matters — real people share real stories of struggles, dreams, lessons and achievements, and are heard without judgment. Start from the [home page](index.html) or [share your own story](share-story.html).',
      'IMAGL का मतलब है “I Am A Good Listener”। यह वह जगह है जहाँ हर आवाज़ मायने रखती है — असली लोग अपने संघर्ष, सपने, सीख और उपलब्धियों की सच्ची कहानियाँ साझा करते हैं और बिना judgment के सुने जाते हैं। [Home page](index.html) से शुरू करें या [अपनी कहानी भेजें](share-story.html)।'],
  ];

  const FALLBACK = [
    'I can help with IMAGL, sharing your story, accounts, the community, Instagram and YouTube. For anything else, please [leave a message for the team](contact.html) or reach us on Instagram [@imaglofficial](https://instagram.com/imaglofficial) — a human will read it with care.',
    'मैं IMAGL, कहानी भेजने, account, community, Instagram और YouTube के बारे में मदद कर सकती हूँ। किसी और बात के लिए कृपया [team को message छोड़ें](contact.html) या Instagram [@imaglofficial](https://instagram.com/imaglofficial) पर संपर्क करें — team उसे ध्यान से पढ़ेगी।'
  ];

  function answerFor(raw) {
    const q = raw.trim();
    const hi = isHindi(q);
    const hit = RULES.find(([re]) => re.test(q));
    return hit ? (hi ? hit[2] : hit[1]) : (hi ? FALLBACK[1] : FALLBACK[0]);
  }

  /* Render [label](url) links safely; everything else is plain text. */
  function renderText(el, text) {
    const parts = text.split(/(\[[^\]]+\]\([^)\s]+\))/g);
    for (const part of parts) {
      const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      const ok = m && (/^[\w./-]+\.html(#[\w-]+)?$/.test(m[2]) ||
        /^https:\/\/(www\.)?(instagram\.com|youtube\.com)\//.test(m[2]));
      if (ok) {
        const a = document.createElement('a');
        a.href = m[2];
        a.textContent = m[1];
        if (/^https:/.test(m[2])) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        el.append(a);
      } else if (part) {
        el.append(document.createTextNode(part));
      }
    }
  }

  /* ---------- Widget UI ---------- */
  const mount = () => {
    if (document.querySelector('.mitra-widget')) return;

    const root = document.createElement('div');
    root.className = 'mitra-widget';

    const panel = document.createElement('section');
    panel.className = 'mitra-panel';
    panel.id = 'mitra-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'IMAGL Mitra live chat');

    const header = document.createElement('header');
    header.className = 'mitra-header';
    header.innerHTML =
      '<span class="mitra-header-avatar"><img src="' + AVATAR + '" alt="">' +
      '<span class="mitra-online-dot" aria-hidden="true"></span></span>' +
      '<span class="mitra-header-text"><strong>IMAGL Mitra</strong>' +
      '<span><i aria-hidden="true"></i>Online • Ready to listen</span></span>';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mitra-close';
    closeBtn.setAttribute('aria-label', 'Close chat');
    closeBtn.textContent = '×';
    header.append(closeBtn);

    const messages = document.createElement('div');
    messages.className = 'mitra-messages';
    messages.setAttribute('role', 'log');
    messages.setAttribute('aria-live', 'polite');
    messages.setAttribute('aria-label', 'Chat messages');

    const chips = document.createElement('div');
    chips.className = 'mitra-chips';
    const CHIP_QUESTIONS = [
      ['Share my story', 'How do I share my story?'],
      ['Who is the founder?', 'Who is the founder of IMAGL?'],
      ['Documentary selection', 'How are stories selected for a documentary?'],
      ['Instagram', 'What is the IMAGL Instagram?']
    ];

    const form = document.createElement('form');
    form.className = 'mitra-form';
    const input = document.createElement('input');
    input.className = 'mitra-input';
    input.type = 'text';
    input.maxLength = 400;
    input.autocomplete = 'off';
    input.placeholder = 'Ask Mitra anything…';
    input.setAttribute('aria-label', 'Ask IMAGL Mitra a question');
    const send = document.createElement('button');
    send.type = 'submit';
    send.className = 'mitra-send';
    send.setAttribute('aria-label', 'Send message');
    send.textContent = '➤';
    form.append(input, send);

    const powered = document.createElement('div');
    powered.className = 'mitra-powered';
    powered.textContent = 'IMAGL OFFICIAL • Every voice matters';

    panel.append(header, messages, chips, form, powered);

    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'mitra-launcher';
    launcher.setAttribute('aria-haspopup', 'dialog');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', 'mitra-panel');
    launcher.setAttribute('aria-label', 'Chat with IMAGL Mitra');
    launcher.innerHTML =
      '<span class="mitra-launcher-avatar"><img src="' + AVATAR + '" alt="">' +
      '<span class="mitra-online-dot" aria-hidden="true"></span></span>' +
      '<span class="mitra-launcher-text"><strong>IMAGL Mitra</strong>' +
      '<small>Online • Ask me</small></span>';

    root.append(panel, launcher);
    document.body.append(root);

    let greeted = false;
    let busy = false;

    const scrollDown = () => { messages.scrollTop = messages.scrollHeight; };

    function addBubble(role, text) {
      const row = document.createElement('div');
      row.className = 'mitra-row mitra-row--' + role;
      if (role === 'mitra') {
        const img = document.createElement('img');
        img.className = 'mitra-row-avatar';
        img.src = AVATAR;
        img.alt = '';
        row.append(img);
      }
      const bubble = document.createElement('div');
      bubble.className = 'mitra-bubble';
      renderText(bubble, text);
      row.append(bubble);
      messages.append(row);
      scrollDown();
      return row;
    }

    function ask(raw) {
      const q = (raw || '').trim();
      if (!q || busy) return;
      busy = true;
      send.disabled = true;
      addBubble('visitor', q);
      input.value = '';

      const typingRow = document.createElement('div');
      typingRow.className = 'mitra-row mitra-row--mitra';
      typingRow.setAttribute('aria-label', 'Mitra is typing');
      const tImg = document.createElement('img');
      tImg.className = 'mitra-row-avatar';
      tImg.src = AVATAR;
      tImg.alt = '';
      const tBubble = document.createElement('div');
      tBubble.className = 'mitra-bubble mitra-typing';
      tBubble.innerHTML = '<i></i><i></i><i></i>';
      typingRow.append(tImg, tBubble);
      messages.append(typingRow);
      scrollDown();

      const reply = answerFor(q);
      const delay = Math.min(650 + reply.length * 2, 1600);
      setTimeout(() => {
        typingRow.remove();
        addBubble('mitra', reply);
        busy = false;
        send.disabled = false;
        input.focus();
      }, delay);
    }

    for (const [label, question] of CHIP_QUESTIONS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'mitra-chip';
      chip.textContent = label;
      chip.addEventListener('click', () => ask(question));
      chips.append(chip);
    }

    function setOpen(open) {
      panel.hidden = !open;
      launcher.setAttribute('aria-expanded', String(open));
      if (open) {
        if (!greeted) {
          greeted = true;
          addBubble('mitra',
            'Hello, I’m Mitra — your IMAGL listening assistant. Ask me about IMAGL, sharing your story, or the community. Hindi mein bhi pooch sakte hain. 🙏');
        }
        setTimeout(() => input.focus(), 60);
        scrollDown();
      } else {
        launcher.focus();
      }
    }

    launcher.addEventListener('click', () => setOpen(panel.hidden));
    closeBtn.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !panel.hidden) setOpen(false);
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      ask(input.value);
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
