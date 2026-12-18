(() => {
  const log=document.querySelector('[data-chat-log]'), form=document.querySelector('[data-chat-form]');
  if(!log||!form)return;
  const status=form.querySelector('[data-chat-status]'),steps=[...form.querySelectorAll('[data-chat-step]')],transcript=[];
  let topic='';
  function addMessage(role,text){const el=document.createElement('div');el.className='chat-message chat-message--'+role;el.textContent=text;log.append(el);log.scrollTop=log.scrollHeight;transcript.push({role,text});}
  function showStep(name){steps.forEach(s=>s.hidden=s.dataset.chatStep!==name);status.textContent='';status.classList.remove('is-error','is-success');form.querySelector('[data-chat-step="'+name+'"] input, [data-chat-step="'+name+'"] textarea, [data-chat-step="'+name+'"] button')?.focus();}
  function sayStatus(msg,kind=''){status.textContent=msg;status.classList.remove('is-error','is-success');if(kind)status.classList.add('is-'+kind);}
  function answerFor(raw){
    const q=raw.toLowerCase(),hi=/[\u0900-\u097f]|\b(kaun|kon|kya|kaise|batao|hai|mera|meri|aapka|aapke)\b/i.test(raw);
    const faqs=[
      [/\bceo\b|founder|owner|who (?:is|runs)|neeraj|नीरज|सीईओ|संस्थापक|मालिक|कौन/i,'IMAGL OFFICIAL was founded by Neeraj Kumar, who is its CEO. He is based in Vaishali, Bihar, India.','IMAGL OFFICIAL के founder और CEO Neeraj Kumar हैं। वे Vaishali, Bihar, India से हैं।'],
      [/what is imagl|about imagl|meaning of imagl|mission|imagl.*(do|mean|full form)|इमागल क्या|imagl क्या|मिशन|उद्देश्य/i,'IMAGL stands for “I Am A Good Listener.” It is a community built around sharing real stories and listening with respect.','IMAGL का मतलब “I Am A Good Listener” है। यह सच्ची कहानियाँ साझा करने और सम्मान से सुनने वाला community platform है।'],
      [/sign.?up|create (?:an? )?account|register|verification code|\botp\b|account|अकाउंट|खाता|साइन.?अप|वेरिफिकेशन/i,'Choose Login / Sign Up, create an account with an email you can access, and enter the verification code sent to that inbox. Keep the code private.','Login / Sign Up चुनकर अपनी email से account बनाएँ। Inbox में आया verification code उसी page पर डालें। Code share न करें।'],
      [/(forgot|forget|reset|recover).{0,30}password|password.{0,30}(forgot|reset|recover)|पासवर्ड/i,'Open Login and choose “Forgot password?”. Enter your account email, use the recovery link sent to you, then set a new password.','Login page पर “Forgot password?” चुनें। Account वाली email डालें, recovery link खोलें और नया password set करें।'],
      [/(share|submit|publish).{0,25}stor|stor.{0,25}(share|submit|publish)|कहानी|स्टोरी/i,'Use “Share Your Story” and submit it. The IMAGL team reviews submissions before a story appears publicly. Only share details you are comfortable publishing.','“Share Your Story” पर जाकर कहानी भेजें। Public gallery में आने से पहले IMAGL team उसे review करती है। केवल वही बातें साझा करें जिन्हें publish होने देना ठीक लगे।'],
      [/community|post|comment|like|कम्युनिटी|पोस्ट/i,'The Community page lets signed-in members share thoughts, connect, like posts, and leave respectful comments. Please follow the community guidelines.','Community page पर sign-in करके thoughts share, connect, like और respectful comments कर सकते हैं। Community guidelines का पालन करें।'],
      [/privacy|data|delete|remove|stored|message|suggestion|contact|प्राइवेसी|डेटा|डिलीट|सुझाव|मैसेज/i,'Contact messages are saved privately for authorized IMAGL administrators to review. Your name and reply email are optional. Never send passwords, payment details, or sensitive information.','Contact messages केवल authorized IMAGL administrators के review के लिए private तौर पर save होते हैं। Name और reply email optional हैं। Password, payment या sensitive जानकारी न भेजें।']
    ];
    const hit=faqs.find(([re])=>re.test(q));
    return hit?(hi?hit[2]:hit[1]):(hi?'मैं Mitra हूँ, आपकी IMAGL virtual receptionist। मैं IMAGL, account, password recovery, stories और community के बारे में जानकारी दे सकती हूँ। किसी और बात में मदद चाहिए तो “Leave a message” दबाकर team को संदेश भेजें।':'I’m IMAGL Mitra, the site receptionist. I can help with IMAGL, accounts, password recovery, stories, and the community. For anything else, choose “Leave a message” and I’ll pass it to the team.');
  }
  let asking=false;
  async function ask(raw){
    const q=raw.trim();
    if(asking)return;
    if(q.length<3){sayStatus('Please type a little more so I can understand your question.','error');return;}
    if(q.length>400){sayStatus('Please keep your question under 400 characters.','error');return;}
    asking=true;
    const askButton=form.querySelector('[data-question-send]');
    askButton.disabled=true;
    form.querySelectorAll('[data-question]').forEach(button=>button.disabled=true);
    form.elements.question.value='';
    addMessage('visitor',q);
    sayStatus('Mitra is thinking…');
    try{
      if(!window.sb)throw new Error('Chat service is unavailable');
      const messages=transcript.slice(-10).map(item=>({role:item.role==='visitor'?'user':'assistant',content:item.text.slice(0,700)}));
      const {data,error}=await sb.functions.invoke('imagl-mitra',{body:{messages}});
      if(error||typeof data?.reply!=='string'||!data.reply.trim())throw error||new Error('Empty reply');
      addMessage('assistant',data.reply.trim());
      sayStatus('Ask another question, or choose “Leave a message” if you need the team.');
    }catch(error){
      console.warn('IMAGL Mitra AI is unavailable; using the verified site guide.',error);
      addMessage('assistant',answerFor(q));
      sayStatus('Mitra AI is temporarily unavailable; this is a quick answer from the IMAGL site guide.','error');
    }finally{
      asking=false;
      askButton.disabled=false;
      form.querySelectorAll('[data-question]').forEach(button=>button.disabled=false);
      form.elements.question.focus();
    }
  }
  addMessage('assistant','Hello, I’m Mitra, your IMAGL virtual receptionist. Ask me about IMAGL, accounts, stories, or the community—or leave a message for our team.');
  form.querySelectorAll('[data-question]').forEach(b=>b.addEventListener('click',()=>ask(b.dataset.question)));
  form.querySelector('[data-question-send]').addEventListener('click',()=>ask(form.elements.question.value));
  form.elements.question.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ask(form.elements.question.value);}});
  form.querySelectorAll('[data-topic]').forEach(b=>b.addEventListener('click',()=>{topic=b.dataset.topic;addMessage('visitor','I’d like to leave a '+topic.toLowerCase()+'.');addMessage('assistant','Of course. You can share your name and an email if you would like a reply. Both are optional.');showStep('details');}));
  form.querySelector('[data-chat-continue]').addEventListener('click',()=>{const email=form.elements.email;if(email.value.trim()&&!email.checkValidity()){sayStatus('Please enter a valid email address, or leave it blank.','error');email.focus();return;}const name=form.elements.name.value.trim();addMessage('visitor',name?'My name is '+name+'.':'I would like to stay anonymous.');addMessage('assistant','Whenever you are ready, write your message below.');showStep('message');});
  form.addEventListener('submit',async e=>{e.preventDefault();if(!form.querySelector('[data-chat-step="message"]:not([hidden])'))return;if(form.elements.website.value.trim())return;const details=form.elements.details.value.trim(),name=form.elements.name.value.trim(),email=form.elements.email.value.trim().toLowerCase();if(details.length<10){sayStatus('Please share a little more so the team can understand your message.','error');form.elements.details.focus();return;}if(email&&!form.elements.email.checkValidity()){sayStatus('Please enter a valid email address, or leave it blank.','error');showStep('details');form.elements.email.focus();return;}if(!window.sb){sayStatus('The message service is temporarily unavailable. Your message is still here; please try again later.','error');return;}addMessage('visitor',details);const payload={name:name||'Guest',email:email||null,topic,details,conversation:transcript.slice()},button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent='SENDING…';try{const {error}=await sb.from('contact_submissions').insert(payload);if(error)throw error;addMessage('assistant','Thank you for sharing. Your message has been saved privately for the IMAGL team.');showStep('done');sayStatus('Message sent successfully.','success');}catch(error){console.error('IMAGL contact submission failed:',error);sayStatus('We could not save your message just now. Please try again in a moment.','error');transcript.pop();log.lastElementChild?.remove();}finally{button.disabled=false;button.innerHTML='SEND TO IMAGL <span>→</span>';}} );
  form.querySelector('[data-chat-restart]').addEventListener('click',()=>location.reload());
})();