document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('[data-post-form]');
    const feed = document.querySelector('[data-feed]');
    const statusBox = document.querySelector('#status');

    if (!window.sb) {
        if (feed) feed.textContent = 'Community connection unavailable. Check config.js.';
        return;
    }

    if (form) {
        form.addEventListener('submit', submitPost);
    }

    loadFeed();

    async function getCurrentUser() {
        const { data } = await sb.auth.getUser();
        return data?.user || null;
    }

    async function submitPost(event) {
        event.preventDefault();

        const formData = new FormData(form);
        const content = String(formData.get('content') || '').trim();
        const authorName = String(formData.get('author_name') || '').trim();
        const authorCountry = String(formData.get('author_country') || '').trim();

        if (!content) {
            say(statusBox, 'Please write something before posting.', true);
            return;
        }

        const button = form.querySelector('button[type="submit"]');
        if (button) button.disabled = true;

        try {
            const user = await getCurrentUser();

            const post = {
                content: content,
                user_id: user ? user.id : null,
                author_name: authorName || null,
                author_country: authorCountry || null
            };

            const { error } = await sb.from('posts').insert(post);

            if (error) throw error;

            form.reset();
            say(statusBox, 'Your post has been shared successfully!');
            await loadFeed();

        } catch (error) {
            console.error('Post error:', error);
            say(statusBox, 'Post failed: ' + error.message, true);
        } finally {
            if (button) button.disabled = false;
        }
    }

    async function loadFeed() {
        if (!feed) return;

        feed.textContent = 'Loading community...';

        const { data, error } = await sb
            .from('posts')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(40);

        if (error) {
            console.error('Feed error:', error);
            feed.textContent = 'Community feed unavailable: ' + error.message;
            return;
        }

        await updatePostCounter();

        if (!data || data.length === 0) {
            feed.innerHTML = '<p>Be the first to post in the IMAGL Community!</p>';
            return;
        }

        feed.innerHTML = data.map(post => {
            const name = post.author_name || 'Anonymous';
            const country = post.author_country || '';
            const location = country ? ' · ' + esc(country) : '';

            return `
                <article class="feed-card">
                    <h3>${esc(name)}</h3>
                    <small class="muted">${location ? location.substring(3) : 'Community Member'}</small>
                    <p>${esc(post.content)}</p>
                    <small class="muted">
                        ${post.created_at ? new Date(post.created_at).toLocaleString() : ''}
                    </small>

                    <div class="actions">
                        <button type="button" data-like="${post.id}">♡ Like</button>
                        <button type="button" data-comment="${post.id}">Comment</button>
                    </div>

                    <div id="comments-${post.id}">Loading comments...</div>
                </article>
            `;
        }).join('');

        feed.querySelectorAll('[data-like]').forEach(button => {
            button.addEventListener('click', () => likePost(button.dataset.like));
        });

        feed.querySelectorAll('[data-comment]').forEach(button => {
            button.addEventListener('click', () => addComment(button.dataset.comment));
        });

        for (const post of data) {
            await loadComments(post.id);
        }
    }

    async function updatePostCounter() {
        const counter = document.querySelector('#community-total');
        if (!counter) return;

        const { count, error } = await sb
            .from('posts')
            .select('*', { count: 'exact', head: true });

        if (error) {
            console.error('Counter error:', error);
            counter.textContent = '—';
            return;
        }

        counter.textContent = Number(count || 0).toLocaleString();
    }

    async function loadComments(postId) {
        const box = document.querySelector('#comments-' + postId);
        if (!box) return;

        const { data, error } = await sb
            .from('comments')
            .select('*')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Comments error:', error);
            box.textContent = 'Comments unavailable.';
            return;
        }

        if (!data || data.length === 0) {
            box.innerHTML = '<p class="muted">No comments yet.</p>';
            return;
        }

        box.innerHTML = data.map(comment => `
            <div class="comment-item">
                <strong>${esc(comment.author_name || 'Anonymous')}</strong>
                <small class="muted">
                    ${comment.author_country ? ' · ' + esc(comment.author_country) : ''}
                </small>
                <p>${esc(comment.content)}</p>
                <small class="muted">
                    ${comment.created_at ? new Date(comment.created_at).toLocaleString() : ''}
                </small>
            </div>
        `).join('');
    }

    async function likePost(postId) {
        const user = await getCurrentUser();

        if (!user) {
            alert('Please login to like a post.');
            return;
        }

        const { error } = await sb
            .from('post_likes')
            .upsert({
                post_id: postId,
                user_id: user.id
            }, {
                onConflict: 'post_id,user_id'
            });

        if (error) {
            alert('Like failed: ' + error.message);
        } else {
            alert('Liked successfully!');
        }
    }

    async function addComment(postId) {
        const content = prompt('Write your comment:');
        if (!content || !content.trim()) return;

        const authorName = prompt('Your name (optional):') || '';
        const authorCountry = prompt('Your country (optional):') || '';

        const user = await getCurrentUser();

        const comment = {
            post_id: postId,
            user_id: user ? user.id : null,
            content: content.trim(),
            author_name: authorName.trim() || null,
            author_country: authorCountry.trim() || null
        };

        const { error } = await sb.from('comments').insert(comment);

        if (error) {
            alert('Comment failed: ' + error.message);
            return;
        }

        alert('Comment added successfully!');
        await loadComments(postId);
    }
});
