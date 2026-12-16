document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('[data-post-form]');
  const feed = document.querySelector('[data-feed]');
  const statusBox = document.querySelector('#status');
  const counter = document.querySelector('#community-total');
  if (!feed) return;
  if (!window.sb) {
    feed.innerHTML = '<p class="feed-empty">Community is temporarily unavailable. Please try again soon.</p>';
    if (counter) counter.textContent = '—';
    return;
  }
  if (form) form.addEventListener('submit', submitPost);
  loadFeed();

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const when = (value) => value ? new Date(value).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}) : 'A moment ago';
  const initials = (name) => String(name || 'IM').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase() || 'IM';
  const say = (message, error=false) => { if (statusBox) { statusBox.textContent=message; statusBox.style.color=error?'#c20b2c':'#650014'; } };

  async function currentUser() {
    const {data,error}=await sb.auth.getUser();
    if(error) throw error;
    return data?.user || null;
  }
  async function requireUser() {
    const user=await currentUser();
    if(!user) { say('Please log in to share, like, or comment.'); window.location.href='login.html'; return null; }
    return user;
  }
  async function submitPost(event) {
    event.preventDefault();
    const content=String(new FormData(form).get('content')||'').trim();
    if(!content) return say('Write a thought before sharing.',true);
    const button=form.querySelector('button[type="submit"]');
    if(button) button.disabled=true;
    try {
      const user=await requireUser(); if(!user) return;
      const {error}=await sb.from('posts').insert({content,user_id:user.id});
      if(error) throw error;
      form.reset(); say('Your post is now in the community feed.');
      await loadFeed();
    } catch(error) { console.error('Post error:',error); say('Could not share your post. Please try again.',true); }
    finally { if(button) button.disabled=false; }
  }
  async function loadFeed() {
    feed.innerHTML='<p class="feed-empty">Loading community…</p>';
    try {
      const [{data:posts,error},{count,countError},{data:likes, error:likesError},{data:comments,error:commentsError},user]=await Promise.all([
        sb.from('posts').select('id,user_id,content,created_at').order('created_at',{ascending:false}).limit(40),
        sb.from('posts').select('*',{count:'exact',head:true}),
        sb.from('post_likes').select('post_id,user_id'),
        sb.from('comments').select('id,post_id,user_id,content,created_at').order('created_at',{ascending:true}).limit(500),
        currentUser()
      ]);
      if(error) throw error;
      if(countError) console.warn('Post count unavailable:',countError);
      if(likesError) console.warn('Like totals unavailable:',likesError);
      if(commentsError) console.warn('Comments unavailable:',commentsError);
      if(counter) counter.textContent=Number(count||posts?.length||0).toLocaleString();
      const ids=[...new Set([...(posts||[]).map(x=>x.user_id),...(comments||[]).map(x=>x.user_id)].filter(Boolean))];
      let profiles=[];
      if(ids.length) {
        const profileResult=await sb.from('profiles').select('id,display_name').in('id',ids);
        if(!profileResult.error) profiles=profileResult.data||[];
      }
      const names=new Map(profiles.map(p=>[p.id,p.display_name||'Community member']));
      const likeRows=likesError?[]:(likes||[]);
      const commentRows=commentsError?[]:(comments||[]);
      if(!posts?.length) { feed.innerHTML='<div class="feed-empty">The community is waiting for its first note.<br>Share a kind thought and start the conversation.</div>'; return; }
      feed.innerHTML=posts.map(post=>{
        const name=names.get(post.user_id)||'Community member';
        const postLikes=likeRows.filter(x=>x.post_id===post.id);
        const liked=!!user&&postLikes.some(x=>x.user_id===user.id);
        const postComments=commentRows.filter(x=>x.post_id===post.id);
        return '<article class="feed-card" data-post="'+esc(post.id)+'">'+
          '<header class="post-head"><span class="profile-avatar" aria-hidden="true">'+esc(initials(name))+'</span><div class="post-author"><strong>'+esc(name)+'</strong><small>IMAGL community · '+esc(when(post.created_at))+'</small></div></header>'+
          '<p class="post-copy">'+esc(post.content)+'</p>'+
          '<div class="post-actions"><button type="button" data-like="'+esc(post.id)+'" aria-pressed="'+liked+'">'+(liked?'♥':'♡')+' Like</button><button type="button" data-focus-comment="'+esc(post.id)+'">↩ Comment</button></div>'+
          '<div class="like-count">'+postLikes.length.toLocaleString()+' '+(postLikes.length===1?'like':'likes')+'</div>'+
          '<div class="comments" id="comments-'+esc(post.id)+'">'+postComments.map(c=>'<div class="comment-item"><strong>'+esc(names.get(c.user_id)||'Community member')+'</strong><p>'+esc(c.content)+'</p><time>'+esc(when(c.created_at))+'</time></div>').join('')+
          '<form class="comment-form" data-comment-form="'+esc(post.id)+'"><label class="sr-only" for="comment-'+esc(post.id)+'">Write a comment</label><input id="comment-'+esc(post.id)+'" name="content" maxlength="1000" required placeholder="Add a thoughtful comment…"><button type="submit">SEND</button></form></div></article>';
      }).join('');
      feed.querySelectorAll('[data-like]').forEach(button=>button.addEventListener('click',()=>toggleLike(button.dataset.like)));
      feed.querySelectorAll('[data-focus-comment]').forEach(button=>button.addEventListener('click',()=>document.querySelector('#comment-'+CSS.escape(button.dataset.focusComment))?.focus()));
      feed.querySelectorAll('[data-comment-form]').forEach(commentForm=>commentForm.addEventListener('submit',postComment));
    } catch(error) {
      console.error('Feed error:',error);
      feed.innerHTML='<div class="feed-empty">The community feed could not load just now. Please refresh in a moment.</div>';
      if(counter) counter.textContent='—';
    }
  }
  async function toggleLike(postId) {
    try {
      const user=await requireUser(); if(!user) return;
      const {data,error}=await sb.from('post_likes').select('post_id').eq('post_id',postId).eq('user_id',user.id).maybeSingle();
      if(error) throw error;
      const result=data
        ? await sb.from('post_likes').delete().eq('post_id',postId).eq('user_id',user.id)
        : await sb.from('post_likes').insert({post_id:postId,user_id:user.id});
      if(result.error) throw result.error;
      await loadFeed();
    } catch(error) { console.error('Like error:',error); say('Could not update your like. Please try again.',true); }
  }
  async function postComment(event) {
    event.preventDefault();
    const commentForm=event.currentTarget;
    const postId=commentForm.dataset.commentForm;
    const content=String(new FormData(commentForm).get('content')||'').trim();
    if(!content) return;
    const button=commentForm.querySelector('button'); if(button) button.disabled=true;
    try {
      const user=await requireUser(); if(!user) return;
      const {error}=await sb.from('comments').insert({post_id:postId,user_id:user.id,content});
      if(error) throw error;
      await loadFeed();
      document.querySelector('#comment-'+CSS.escape(postId))?.focus();
    } catch(error) { console.error('Comment error:',error); say('Could not add your comment. Please try again.',true); }
    finally { if(button) button.disabled=false; }
  }
});