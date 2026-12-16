const config = window.IMAGL_CONFIG || {};
const isConfigured = config.SUPABASE_URL && config.SUPABASE_ANON_KEY &&
  !config.SUPABASE_URL.includes("PASTE_") && !config.SUPABASE_ANON_KEY.includes("PASTE_");

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

function showStatus(element, message, error = false) {
  element.textContent = message;
  element.style.color = error ? "#c20b2c" : "#650014";
}

async function supabaseRequest(table, method, body, query = "") {
  const response = await fetch(`${config.SUPABASE_URL}/rest/v1/${table}${query}`, {
    method,
    headers: {
      "apikey": config.SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${config.SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      "Prefer": method === "POST" ? "return=minimal" : "return=representation"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json().catch(() => null);
}

const storyForm = document.getElementById("story-form");
if (storyForm) storyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = document.getElementById("story-status");
  if (!storyForm || !status) return;
  if (!isConfigured) {
    showStatus(status, "Website design is ready, but database connection is not set up yet. Add your Supabase URL and anon key in config.js.", true);
    return;
  }
  const data = new FormData(storyForm);
  const story = {
    name: String(data.get("name")).trim(),
    contact_email: String(data.get("email")).trim(),
    title: String(data.get("title")).trim(),
    body: String(data.get("body")).trim(),
    youtube_permission: data.get("permission") === "on",
    allow_publication: data.get("public_permission") === "on",
    status: "pending"
  };
  try {
    await supabaseRequest("stories", "POST", story);
    storyForm.reset();
    showStatus(status, "Thank you. Your story has been submitted for review.");
  } catch (error) {
    showStatus(status, `Could not submit yet: ${error.message}. Check your Supabase table and Row Level Security policies.`, true);
  }
});

const postForm = document.getElementById("post-form");
if (postForm) postForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = document.getElementById("post-content").value.trim();
  if (!content) return;
  if (!isConfigured) {
    alert("Connect Supabase in config.js before publishing community posts.");
    return;
  }
  try {
    await supabaseRequest("posts", "POST", { content });
    document.getElementById("post-content").value = "";
    await loadPosts();
  } catch (error) {
    alert(`Post could not be published: ${error.message}`);
  }
});

async function loadPosts() {
  const feed = document.getElementById("community-feed");
  if (!isConfigured || !feed) return;
  try {
    const posts = await supabaseRequest("posts", "GET", null, "?select=content,created_at&order=created_at.desc&limit=30");
    feed.innerHTML = "";
    if (!posts || posts.length === 0) {
      feed.innerHTML = '<p class="empty-state">No community posts yet. Be the first to share something positive.</p>';
      return;
    }
    posts.forEach((post) => {
      const article = document.createElement("article");
      article.className = "post-item";
      const paragraph = document.createElement("p");
      paragraph.textContent = post.content;
      const small = document.createElement("small");
      small.textContent = post.created_at ? new Date(post.created_at).toLocaleString() : "Community post";
      article.append(paragraph, small);
      feed.appendChild(article);
    });
  } catch (error) {
    feed.innerHTML = '<p class="empty-state">Community feed could not load. Check the Supabase posts table and read policy.</p>';
  }
}
loadPosts();
