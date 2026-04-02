    const STORAGE_KEYS = {
        USERS: "insta_users",
        POSTS: "insta_posts",
        COMMENTS: "insta_comments"
    };

    let currentUserId = null;      // id текущего пользователя
    let currentView = "feed";      // 'feed' or 'profile'
    let profileViewUserId = null;   // если смотрим чужой профиль

    // Helpers
    function generateId() {
        return Date.now() + '-' + Math.random().toString(36).substr(2, 8);
    }

    // Загрузка данных
    function loadData(key, defaultValue) {
        const data = localStorage.getItem(key);
        if (data) return JSON.parse(data);
        return defaultValue;
    }

    function saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    // Глобальные данные
    let users = [];
    let posts = [];
    let comments = [];

    function syncAllData() {
        saveData(STORAGE_KEYS.USERS, users);
        saveData(STORAGE_KEYS.POSTS, posts);
        saveData(STORAGE_KEYS.COMMENTS, comments);
    }

    // Создание демо-изображения (base64)
    function generateDemoImage(color, text) {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 30px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(text, canvas.width/2, canvas.height/2);
        return canvas.toDataURL('image/jpeg', 0.8);
    }

    function getDefaultAvatar(username) {
        const canvas = document.createElement('canvas');
        canvas.width = 200;
        canvas.height = 200;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#c4e0fa';
        ctx.fillRect(0, 0, 200, 200);
        ctx.fillStyle = '#1e3c72';
        ctx.font = 'bold 80px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(username.charAt(0).toUpperCase(), 100, 100);
        return canvas.toDataURL();
    }

    // Инициализация демо-данных
    function initDemoData() {
        if (users.length === 0) {
            const user1 = { id: generateId(), username: "alex", fullName: "Alex Johnson", bio: "Фотограф 📸", avatar: null };
            const user2 = { id: generateId(), username: "maria", fullName: "Maria Smith", bio: "Путешествия ✈️", avatar: null };
            user1.avatar = getDefaultAvatar("A");
            user2.avatar = getDefaultAvatar("M");
            users.push(user1, user2);

            // посты
            const post1 = { id: generateId(), userId: user1.id, imageUrl: "https://upload.wikimedia.org/wikipedia/commons/5/53/20190502_Newhaven_to_Dieppe_Ferry_5.jpg", caption: "Лучший закат! 🌅", createdAt: new Date().toISOString(), likes: [] };
            const post2 = { id: generateId(), userId: user2.id, imageUrl: generateDemoImage("#78e08f", "Mountain"), caption: "Горы зовут 🏔️", createdAt: new Date().toISOString(), likes: [] };
            const post3 = { id: generateId(), userId: user1.id, imageUrl: generateDemoImage("#82ccdd", "Coffee time"), caption: "Утро с кофе ☕", createdAt: new Date(Date.now() - 86400000).toISOString(), likes: [] };
            posts.push(post1, post2, post3);

            // комментарии
            const comment1 = { id: generateId(), postId: post1.id, userId: user2.id, text: "Очень красиво!", createdAt: new Date().toISOString() };
            const comment2 = { id: generateId(), postId: post1.id, userId: user1.id, text: "Спасибо!", createdAt: new Date().toISOString() };
            comments.push(comment1, comment2);
            syncAllData();
        }
    }

    // Пользовательские функции
    function getUserById(id) {
        return users.find(u => u.id === id);
    }

    function getPostsByUser(userId) {
        return posts.filter(p => p.userId === userId).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    function getAllPostsSorted() {
        return [...posts].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    function getCommentsForPost(postId) {
        return comments.filter(c => c.postId === postId).sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));
    }

    function likePost(postId, userId) {
        const post = posts.find(p => p.id === postId);
        if (post) {
            if (!post.likes.includes(userId)) {
                post.likes.push(userId);
            } else {
                post.likes = post.likes.filter(id => id !== userId);
            }
            syncAllData();
        }
    }

    function addComment(postId, userId, text) {
        if (!text.trim()) return;
        const newComment = {
            id: generateId(),
            postId: postId,
            userId: userId,
            text: text.trim(),
            createdAt: new Date().toISOString()
        };
        comments.push(newComment);
        syncAllData();
    }

    function createPost(userId, imageBase64, caption) {
        const newPost = {
            id: generateId(),
            userId: userId,
            imageUrl: imageBase64,
            caption: caption || "",
            createdAt: new Date().toISOString(),
            likes: []
        };
        posts.push(newPost);
        syncAllData();
    }

    function deletePost(postId, currentUserId) {
        const post = posts.find(p => p.id === postId);
        if (post && post.userId === currentUserId) {
            // удалить комментарии поста
            const toDeleteComments = comments.filter(c => c.postId === postId);
            for (let i = 0; i < toDeleteComments.length; i++) {
                const idx = comments.findIndex(c => c.id === toDeleteComments[i].id);
                if (idx !== -1) comments.splice(idx,1);
            }
            const postIndex = posts.findIndex(p => p.id === postId);
            posts.splice(postIndex,1);
            syncAllData();
        }
    }

    function updateUserProfile(userId, avatarBase64, bio) {
        const user = getUserById(userId);
        if (user) {
            if (avatarBase64) user.avatar = avatarBase64;
            if (bio !== undefined) user.bio = bio;
            syncAllData();
        }
    }

    // регистрация / логин
    function registerUser(username, password) {
        if (!username || !password) return { success: false, error: "Заполните все поля" };
        if (users.find(u => u.username === username)) return { success: false, error: "Имя уже занято" };
        const newId = generateId();
        const newUser = {
            id: newId,
            username: username,
            password: password, // в демо храним открыто
            fullName: username,
            bio: "Новый пользователь",
            avatar: getDefaultAvatar(username.charAt(0).toUpperCase())
        };
        users.push(newUser);
        syncAllData();
        return { success: true, userId: newId };
    }

    function loginUser(username, password) {
        const user = users.find(u => u.username === username && u.password === password);
        if (user) return { success: true, userId: user.id };
        return { success: false, error: "Неверные данные" };
    }

    // ---------- UI RENDER (динамический) ----------
    let rootEl = document.getElementById("root");

    function renderAuthScreen() {
        rootEl.innerHTML = `
            <div class="auth-screen">
                <div class="auth-card">
                    <div class="auth-logo">📸 d3tr1x.blog</div>
                    <div id="auth-form">
                        <input type="text" id="auth-username" placeholder="Имя пользователя" class="auth-input">
                        <input type="password" id="auth-password" placeholder="Пароль" class="auth-input">
                        <button id="auth-submit-btn" class="auth-btn">Войти</button>
                        <div id="auth-error" class="error-msg"></div>
                        <div id="toggle-auth-mode" class="toggle-auth">Нет аккаунта? Зарегистрироваться</div>
                    </div>
                </div>
            </div>
        `;
        let isLoginMode = true;
        const submitBtn = document.getElementById("auth-submit-btn");
        const toggleBtn = document.getElementById("toggle-auth-mode");
        const errorDiv = document.getElementById("auth-error");

        function handleAuth() {
            const username = document.getElementById("auth-username").value.trim();
            const password = document.getElementById("auth-password").value.trim();
            if (isLoginMode) {
                const res = loginUser(username, password);
                if (res.success) {
                    currentUserId = res.userId;
                    initAppAfterAuth();
                } else {
                    errorDiv.innerText = res.error;
                }
            } else {
                const res = registerUser(username, password);
                if (res.success) {
                    currentUserId = res.userId;
                    initAppAfterAuth();
                } else {
                    errorDiv.innerText = res.error;
                }
            }
        }

        submitBtn.onclick = handleAuth;
        toggleBtn.onclick = () => {
            isLoginMode = !isLoginMode;
            submitBtn.innerText = isLoginMode ? "Войти" : "Зарегистрироваться";
            toggleBtn.innerText = isLoginMode ? "Нет аккаунта? Зарегистрироваться" : "Уже есть аккаунт? Войти";
            errorDiv.innerText = "";
        };
    }

    function initAppAfterAuth() {
        loadGlobalData();
        currentView = "feed";
        profileViewUserId = null;
        renderMainApp();
    }

    function loadGlobalData() {
        users = loadData(STORAGE_KEYS.USERS, []);
        posts = loadData(STORAGE_KEYS.POSTS, []);
        comments = loadData(STORAGE_KEYS.COMMENTS, []);
        if (users.length === 0) {
            initDemoData();
            users = loadData(STORAGE_KEYS.USERS, []);
            posts = loadData(STORAGE_KEYS.POSTS, []);
            comments = loadData(STORAGE_KEYS.COMMENTS, []);
        }
    }

    function renderMainApp() {
        const currentUser = getUserById(currentUserId);
        if (!currentUser) {
            renderAuthScreen();
            return;
        }
        // основной интерфейс
        rootEl.innerHTML = `
            <div class="app">
                <div class="header">
                    <div class="logo">Instad3tr1x</div>
                    <div class="header-actions">
                        <i class="fas fa-sign-out-alt" id="logout-btn"></i>
                    </div>
                </div>
                <div class="content" id="main-content"></div>
                <div class="bottom-nav">
                    <button class="nav-item" data-nav="feed"><i class="fas fa-home"></i></button>
                    <button class="nav-item" data-nav="create"><i class="fas fa-plus-square"></i></button>
                    <button class="nav-item" data-nav="profile"><i class="fas fa-user"></i></button>
                </div>
            </div>
        `;

        document.getElementById("logout-btn").addEventListener("click", () => {
            currentUserId = null;
            renderAuthScreen();
        });

        document.querySelectorAll("[data-nav]").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const nav = btn.getAttribute("data-nav");
                if (nav === "feed") {
                    currentView = "feed";
                    profileViewUserId = null;
                    renderCurrentContent();
                } else if (nav === "create") {
                    openCreatePostModal();
                } else if (nav === "profile") {
                    currentView = "profile";
                    profileViewUserId = currentUserId;
                    renderCurrentContent();
                }
            });
        });
        renderCurrentContent();
    }

    function renderCurrentContent() {
        const contentDiv = document.getElementById("main-content");
        if (!contentDiv) return;
        if (currentView === "feed") {
            renderFeed(contentDiv);
        } else if (currentView === "profile") {
            renderProfilePage(contentDiv, profileViewUserId || currentUserId);
        }
    }

    function renderFeed(container) {
        const allPosts = getAllPostsSorted();
        if (allPosts.length === 0) {
            container.innerHTML = `<div class="empty-state"><i class="fas fa-camera"></i><p>Нет постов. Создайте первый!</p></div>`;
            return;
        }
        container.innerHTML = "";
        allPosts.forEach(post => {
            const postAuthor = getUserById(post.userId);
            if (!postAuthor) return;
            const postCard = createPostCardElement(post, postAuthor);
            container.appendChild(postCard);
        });
    }

    function createPostCardElement(post, author) {
        const currentUserObj = getUserById(currentUserId);
        const isLiked = post.likes.includes(currentUserId);
        const commentsList = getCommentsForPost(post.id);
        const card = document.createElement("div");
        card.className = "post-card";
        card.dataset.postId = post.id;

        // header
        const headerDiv = document.createElement("div");
        headerDiv.className = "post-header";
        const avatarImg = document.createElement("img");
        avatarImg.src = author.avatar || getDefaultAvatar(author.username);
        avatarImg.className = "avatar";
        const usernameSpan = document.createElement("span");
        usernameSpan.className = "post-user";
        usernameSpan.innerText = author.username;
        usernameSpan.addEventListener("click", (e) => {
            e.stopPropagation();
            currentView = "profile";
            profileViewUserId = author.id;
            renderCurrentContent();
        });
        headerDiv.appendChild(avatarImg);
        headerDiv.appendChild(usernameSpan);
        if (post.userId === currentUserId) {
            const deleteIcon = document.createElement("i");
            deleteIcon.className = "fas fa-trash-alt delete-post";
            deleteIcon.style.marginLeft = "auto";
            deleteIcon.style.cursor = "pointer";
            deleteIcon.addEventListener("click", () => {
                if (confirm("Удалить пост?")) {
                    deletePost(post.id, currentUserId);
                    renderCurrentContent();
                }
            });
            headerDiv.appendChild(deleteIcon);
        }
        // image
        const img = document.createElement("img");
        img.src = post.imageUrl;
        img.className = "post-image";
        // actions
        const actionsDiv = document.createElement("div");
        actionsDiv.className = "post-actions";
        const likeIcon = document.createElement("i");
        likeIcon.className = isLiked ? "fas fa-heart liked" : "far fa-heart";
        likeIcon.addEventListener("click", () => {
            likePost(post.id, currentUserId);
            renderCurrentContent();
        });
        const commentIcon = document.createElement("i");
        commentIcon.className = "far fa-comment";
        actionsDiv.appendChild(likeIcon);
        actionsDiv.appendChild(commentIcon);
        const likesCountSpan = document.createElement("div");
        likesCountSpan.className = "post-likes";
        likesCountSpan.innerText = post.likes.length + " отметок «Нравится»";
        const captionDiv = document.createElement("div");
        captionDiv.className = "post-caption";
        const capUserSpan = document.createElement("span");
        capUserSpan.className = "caption-username";
        capUserSpan.innerText = author.username;
        const capText = document.createElement("span");
        capText.innerText = post.caption || "";
        captionDiv.appendChild(capUserSpan);
        captionDiv.appendChild(capText);
        const timeDiv = document.createElement("div");
        timeDiv.className = "post-time";
        timeDiv.innerText = new Date(post.createdAt).toLocaleString();
        // comments section
        const commentsSection = document.createElement("div");
        commentsSection.className = "comments-section";
        const commentListDiv = document.createElement("div");
        commentListDiv.className = "comment-list";
        commentsList.forEach(comm => {
            const commUser = getUserById(comm.userId);
            if (commUser) {
                const commDiv = document.createElement("div");
                commDiv.className = "comment-item";
                commDiv.innerHTML = `<span class="comment-username">${escapeHtml(commUser.username)}</span> ${escapeHtml(comm.text)}`;
                commentListDiv.appendChild(commDiv);
            }
        });
        const addCommentForm = document.createElement("div");
        addCommentForm.className = "add-comment-form";
        const commentInput = document.createElement("input");
        commentInput.type = "text";
        commentInput.placeholder = "Добавить комментарий...";
        commentInput.className = "comment-input";
        const submitBtn = document.createElement("button");
        submitBtn.innerText = "Опубликовать";
        submitBtn.className = "comment-submit";
        submitBtn.onclick = () => {
            const text = commentInput.value.trim();
            if (text) {
                addComment(post.id, currentUserId, text);
                renderCurrentContent();
            }
        };
        addCommentForm.appendChild(commentInput);
        addCommentForm.appendChild(submitBtn);
        commentsSection.appendChild(commentListDiv);
        commentsSection.appendChild(addCommentForm);

        card.appendChild(headerDiv);
        card.appendChild(img);
        card.appendChild(actionsDiv);
        card.appendChild(likesCountSpan);
        card.appendChild(captionDiv);
        card.appendChild(timeDiv);
        card.appendChild(commentsSection);
        return card;
    }

    function renderProfilePage(container, userId) {
        const profileUser = getUserById(userId);
        if (!profileUser) return;
        const isOwnProfile = (userId === currentUserId);
        const userPosts = getPostsByUser(userId);
        container.innerHTML = `
            <div class="profile-header">
                <img class="profile-avatar" src="${profileUser.avatar || getDefaultAvatar(profileUser.username)}" alt="avatar">
                <div class="profile-info">
                    <div class="profile-username">${escapeHtml(profileUser.username)}</div>
                    <div class="profile-bio">${escapeHtml(profileUser.bio || "Нет био")}</div>
                    ${isOwnProfile ? '<button class="edit-profile-btn" id="editProfileBtn">Редактировать профиль</button>' : ''}
                </div>
            </div>
            <div class="profile-posts-grid" id="profile-posts-grid"></div>
        `;
        const grid = document.getElementById("profile-posts-grid");
        if (userPosts.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">Нет постов</div>`;
        } else {
            userPosts.forEach(post => {
                const img = document.createElement("img");
                img.src = post.imageUrl;
                img.className = "profile-post-img";
                img.addEventListener("click", () => {
                    // показать модалку? упрощенно, просто переключим на ленту и пролистаем, но для удобства можно модалку. Сделаем простой алерт не надо
                    alert("Пост: " + (post.caption || "без подписи"));
                });
                grid.appendChild(img);
            });
        }
        if (isOwnProfile) {
            document.getElementById("editProfileBtn")?.addEventListener("click", () => openEditProfileModal(profileUser));
        }
    }

    function openCreatePostModal() {
        const modalDiv = document.createElement("div");
        modalDiv.className = "modal";
        modalDiv.innerHTML = `
            <div class="modal-content">
                <h3>Новый пост</h3>
                <input type="file" id="post-image-input" accept="image/*">
                <div id="image-preview-container"></div>
                <textarea id="post-caption" rows="2" placeholder="Подпись..."></textarea>
                <button id="submit-post-btn">Опубликовать</button>
                <button class="close-modal">Отмена</button>
            </div>
        `;
        document.body.appendChild(modalDiv);
        const fileInput = modalDiv.querySelector("#post-image-input");
        const previewContainer = modalDiv.querySelector("#image-preview-container");
        let selectedBase64 = null;
        fileInput.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(ev) {
                    selectedBase64 = ev.target.result;
                    previewContainer.innerHTML = `<img src="${selectedBase64}" class="image-preview">`;
                };
                reader.readAsDataURL(file);
            }
        });
        modalDiv.querySelector("#submit-post-btn").onclick = () => {
            if (!selectedBase64) {
                alert("Выберите изображение");
                return;
            }
            const caption = modalDiv.querySelector("#post-caption").value;
            createPost(currentUserId, selectedBase64, caption);
            modalDiv.remove();
            if (currentView === "feed") renderCurrentContent();
            else if (currentView === "profile") renderCurrentContent();
        };
        modalDiv.querySelector(".close-modal").onclick = () => modalDiv.remove();
    }

    function openEditProfileModal(user) {
        const modalDiv = document.createElement("div");
        modalDiv.className = "modal";
        modalDiv.innerHTML = `
            <div class="modal-content">
                <h3>Редактировать профиль</h3>
                <input type="file" id="edit-avatar-input" accept="image/*">
                <div id="avatar-preview"></div>
                <textarea id="edit-bio" placeholder="Bio">${escapeHtml(user.bio || "")}</textarea>
                <button id="save-profile-btn">Сохранить</button>
                <button class="close-modal">Отмена</button>
            </div>
        `;
        document.body.appendChild(modalDiv);
        let newAvatarBase64 = null;
        const avatarInput = modalDiv.querySelector("#edit-avatar-input");
        const previewDiv = modalDiv.querySelector("#avatar-preview");
        avatarInput.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    newAvatarBase64 = ev.target.result;
                    previewDiv.innerHTML = `<img src="${newAvatarBase64}" class="image-preview" style="width:100px; border-radius:50%">`;
                };
                reader.readAsDataURL(file);
            }
        });
        modalDiv.querySelector("#save-profile-btn").onclick = () => {
            const newBio = modalDiv.querySelector("#edit-bio").value;
            updateUserProfile(user.id, newAvatarBase64, newBio);
            modalDiv.remove();
            renderCurrentContent();
        };
        modalDiv.querySelector(".close-modal").onclick = () => modalDiv.remove();
    }

    function escapeHtml(str) {
        if (!str) return "";
        return str.replace(/[&<>]/g, function(m) {
            if (m === '&') return '&amp;';
            if (m === '<') return '&lt;';
            if (m === '>') return '&gt;';
            return m;
        }).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function(c) {
            return c;
        });
    }

    // Старт приложения
    function bootstrap() {
        loadGlobalData();
        const storedUser = null; // нет автосессии, показываем логин
        if (users.length && false) {} // но логин обязателен
        renderAuthScreen();
    }
    bootstrap();