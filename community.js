document.addEventListener('DOMContentLoaded',()=>{const f=$('[data-post-form]'),feed=$('[data-feed]');if(f)f.onsubmit=async e=>{e.preventDefault();if(!requireLogin())return;const content=new FormData(f).get('content');const {error}=await sb.from('posts').insert({content,user_id:imaglUser.id});say($('#status'),error?error.message:'Post submitted.',!!error);if(!error){f.reset();loadFeed(feed)}};if(feed)loadFeed(feed)});async function loadFeed(el){if(!sb)return;const {data,error}=await sb.from('posts').select('id,content,created_at,user_id,profiles(display_name)').eq('status','approved').order('created_at',{ascending:false}).limit(40);if(error){el.textContent='Community feed unavailable. Check database policies.';return}el.innerHTML=(data||[]).map(p=>`<article class="feed-card"><p>${esc(p.content)}</p><small class="muted">${esc(p.profiles?.display_name||'Community member')} · ${new Date(p.created_at).toLocaleString()}</small><div class="actions"><button data-like="${p.id}">♡ Like</button><button data-comment="${p.id}">Comment</button></div><div id="comments-${p.id}"></div></article>`).join('')||'<p>Be the first to post.</p>';el.querySelectorAll('[data-like]').forEach(b=>b.onclick=()=>likePost(b.dataset.like));el.querySelectorAll('[data-comment]').forEach(b=>b.onclick=()=>addComment(b.dataset.comment));}async function likePost(id){if(!requireLogin())return;const {error}=await sb.from('post_likes').upsert({post_id:id,user_id:imaglUser.id},{onConflict:'post_id,user_id'});if(error)alert(error.message);else alert('Liked.')}async function addComment(id){if(!requireLogin())return;const content=prompt('Write a respectful comment:');if(!content?.trim())return;const {error}=await sb.from('comments').insert({post_id:id,user_id:imaglUser.id,content:content.trim()});if(error)alert(error.message);else alert('Comment added.')}
const mediaInput = document.getElementById("postMedia");
const mediaPreview = document.getElementById("mediaPreview");

if (mediaInput && mediaPreview) {
  mediaInput.addEventListener("change", function () {
    mediaPreview.innerHTML = "";

    const file = this.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/") &&
        !file.type.startsWith("video/")) {
      alert("Please select an image or video.");
      this.value = "";
      return;
    }

    const url = URL.createObjectURL(file);
    const preview = document.createElement(
      file.type.startsWith("image/") ? "img" : "video"
    );

    preview.src = url;

    if (preview.tagName === "VIDEO") {
      preview.controls = true;
    }

    mediaPreview.appendChild(preview);
  });
}
