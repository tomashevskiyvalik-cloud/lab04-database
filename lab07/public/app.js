let allUsers = [];
let categories = [];

const content = document.getElementById("content");
const pagination = document.getElementById("pagination");

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

function message(text) {
    document.getElementById("message").textContent = text;
}

async function api(url, method = "GET", body) {
    const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Помилка запиту");
    }

    return data;
}

function currentUser() {
    return document.getElementById("currentUser").value;
}

function options(items, field) {
    return items.map(item =>
        `<option value="${esc(item._id)}">${esc(item[field])}</option>`
    ).join("");
}

async function init() {
    allUsers = await api("/api/users");
    categories = await api("/api/categories");

    document.getElementById("currentUser").innerHTML =
        options(allUsers, "username");

    document.getElementById("categoryFilter").innerHTML =
        '<option value="">Усі категорії</option>' +
        options(categories, "name");

    await loadPosts(1);
}

function postCard(post) {
    return `
        <article class="post">
            <h2>${esc(post.title)}</h2>
            <p class="meta">${esc(post.author || "")}
                ${esc(post.category || "")}</p>
            <p>${esc(post.content.slice(0, 160))}...</p>
            <div>${post.tags.map(t =>
                `<span class="tag">${esc(t)}</span>`
            ).join("")}</div>
            <p>Перегляди: ${post.views} |
                Лайки: ${post.likes} |
                Дизлайки: ${post.dislikes}</p>
            <button onclick="openPost('${post._id}')">
                Читати
            </button>
        </article>`;
}

async function loadPosts(page = 1) {
    const query = new URLSearchParams({
        page,
        search: document.getElementById("search").value,
        tags: document.getElementById("tags").value,
        category: document.getElementById("categoryFilter").value
    });

    const data = await api("/api/posts?" + query);

    content.innerHTML = `
        <h2>Публікації (${data.total})</h2>
        <div class="grid">${data.items.map(postCard).join("")}</div>`;

    pagination.innerHTML = `
        <button ${page <= 1 ? "disabled" : ""}
            onclick="loadPosts(${page - 1})">Назад</button>
        <span>Сторінка ${page} / ${Math.max(1, data.pages)}</span>
        <button ${page >= data.pages ? "disabled" : ""}
            onclick="loadPosts(${page + 1})">Далі</button>`;
}

function renderComments(comments, postId) {
    return comments.map(c => `
        <div class="comment">
            <strong>${esc(c.username)}</strong>
            <p>${esc(c.text)}</p>
            <p class="meta">Статус: ${esc(c.status)}</p>
            <div class="actions">
                <button onclick="reply('${postId}','${c._id}')">
                    Відповісти
                </button>
                <button onclick="moderate('${postId}','${c._id}','approved')">
                    Схвалити
                </button>
                <button onclick="moderate('${postId}','${c._id}','rejected')">
                    Відхилити
                </button>
            </div>
            <div class="replies">
                ${renderComments(c.replies || [], postId)}
            </div>
        </div>
    `).join("");
}

async function openPost(id) {
    const p = await api("/api/posts/" + id);

    pagination.innerHTML = "";

    content.innerHTML = `
        <article class="detail">
            <button onclick="loadPosts(1)">До списку</button>
            <h2>${esc(p.title)}</h2>
            <p>${esc(p.content)}</p>
            <p>Перегляди: ${p.views} | Версія: ${p.version}</p>

            <div class="actions">
                <button onclick="vote('${id}','likes')">
                    👍 ${p.likes}
                </button>
                <button onclick="vote('${id}','dislikes')">
                    👎 ${p.dislikes}
                </button>
                <button onclick="editPost('${id}')">
                    Редагувати
                </button>
                <button onclick="deletePost('${id}')">
                    Видалити
                </button>
            </div>

            <h3>Історія редагувань</h3>
            ${(p.history || []).map(h => `
                <div class="panel">
                    Версія ${h.version}
                    <h4>${esc(h.title)}</h4>
                    <p>${esc(h.content)}</p>
                </div>`).join("") || "Історія порожня"}

            <h3>Коментарі</h3>
            <textarea id="commentText" placeholder="Ваш коментар"></textarea>
            <button onclick="addComment('${id}')">Додати коментар</button>
            ${renderComments(p.comments, id)}
        </article>`;
}

async function vote(id, type) {
    await api(`/api/posts/${id}/vote`, "POST", { type });
    await openPost(id);
}

async function addComment(id) {
    const text = document.getElementById("commentText").value;

    await api(`/api/posts/${id}/comments`, "POST", {
        text,
        user_id: currentUser()
    });

    message("Коментар додано. Очікує модерації.");
    await openPost(id);
}

async function reply(id, parent_id) {
    const text = prompt("Введіть відповідь:");
    if (!text) return;

    await api(`/api/posts/${id}/comments`, "POST", {
        text,
        parent_id,
        user_id: currentUser()
    });

    await openPost(id);
}

async function moderate(id, cid, status) {
    await api(`/api/posts/${id}/comments/${cid}`, "PATCH", {
        status
    });

    message("Статус коментаря оновлено");
    await openPost(id);
}

function showCreate() {
    pagination.innerHTML = "";

    content.innerHTML = `
        <section class="panel">
            <h2>Створення публікації</h2>

            <form id="createForm">
                <input name="title" placeholder="Заголовок"
                    required minlength="3" maxlength="200">

                <textarea name="content" placeholder="Текст статті"
                    required minlength="10"></textarea>

                <label>Автор</label>
                <select name="author_id">
                    ${options(allUsers.filter(u =>
                        ["author", "admin"].includes(u.role)
                    ), "username")}
                </select>

                <label>Категорія</label>
                <select name="category_id">
                    ${options(categories, "name")}
                </select>

                <input name="tags" placeholder="Теги через кому">
                <label>Довгота</label>
                <input name="lon" type="number" step="any" value="25.3254">
                <label>Широта</label>
                <input name="lat" type="number" step="any" value="50.7472">

                <button type="submit">Опублікувати</button>
            </form>
        </section>`;

    document.getElementById("createForm").onsubmit = async e => {
        e.preventDefault();

        const body = Object.fromEntries(new FormData(e.target));

        await api("/api/posts", "POST", body);
        message("Публікацію створено");
        await loadPosts(1);
    };
}

async function editPost(id) {
    const p = await api("/api/posts/" + id);

    content.innerHTML = `
        <section class="panel">
            <h2>Редагування поста</h2>
            <form id="editForm">
                <input name="title" value="${esc(p.title)}" required>
                <textarea name="content" required>${esc(p.content)}</textarea>
                <button type="submit">Зберегти нову версію</button>
            </form>
        </section>`;

    document.getElementById("editForm").onsubmit = async e => {
        e.preventDefault();

        await api("/api/posts/" + id, "PUT",
            Object.fromEntries(new FormData(e.target)));

        message("Нову версію збережено");
        await openPost(id);
    };
}

async function deletePost(id) {
    if (!confirm("Видалити публікацію?")) return;

    await api("/api/posts/" + id, "DELETE");
    await loadPosts(1);
}

function bars(items) {
    const max = Math.max(1, ...items.map(i => i.count));

    return items.map(i => `
        <div>${esc(i.name)} — ${i.count}</div>
        <div class="bar" style="width:${i.count / max * 100}%"></div>
    `).join("");
}

async function showStats() {
    const s = await api("/api/stats");
    pagination.innerHTML = "";

    content.innerHTML = `
        <h2>Аналітична панель</h2>
        <div class="grid">
            <div class="stat">Пости<h1>${s.posts}</h1></div>
            <div class="stat">Користувачі<h1>${s.users}</h1></div>
            <div class="stat">Коментарі<h1>${s.comments}</h1></div>
            <div class="stat">Перегляди<h1>${s.views}</h1></div>
        </div>

        <div class="panel">
            <h2>Популярність категорій</h2>
            ${bars(s.categories)}
        </div>

        <div class="panel">
            <h2>Топ авторів</h2>
            ${bars(s.authors)}
        </div>`;
}

async function showNotifications() {
    const items = await api("/api/notifications/" + currentUser());
    pagination.innerHTML = "";

    content.innerHTML = `
        <h2>Сповіщення</h2>
        ${items.map(n => `
            <div class="panel">
                <p>${esc(n.message)}</p>
                <p>${n.read ? "Прочитано" : "Нове сповіщення"}</p>
                <button onclick="readNotification('${n._id}')">
                    Позначити прочитаним
                </button>
            </div>
        `).join("") || "Сповіщень немає"}`;
}

async function readNotification(id) {
    await api("/api/notifications/" + id, "PATCH", {});
    await showNotifications();
}

function showNearby() {
    pagination.innerHTML = "";

    content.innerHTML = `
        <div class="panel">
            <h2>Пошук за координатами</h2>
            <form id="geoForm">
                <input name="lon" type="number" step="any" value="25.3254">
                <input name="lat" type="number" step="any" value="50.7472">
                <input name="distance" type="number" value="50000">
                <button type="submit">Знайти поблизу</button>
            </form>
        </div>
        <div id="geoResults"></div>`;

    document.getElementById("geoForm").onsubmit = async e => {
        e.preventDefault();

        const query = new URLSearchParams(new FormData(e.target));
        const items = await api("/api/posts/nearby?" + query);

        document.getElementById("geoResults").innerHTML =
            `<h3>Знайдено: ${items.length}</h3>
            <div class="grid">${items.map(postCard).join("")}</div>`;
    };
}

window.addEventListener("unhandledrejection", e => {
    message(e.reason.message || "Виникла помилка");
});

init().catch(e => message(e.message));
