document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEYS = {
    users: "users",
    currentUser: "currentUser",
    bookings: "bookings",
    cards: "serviceCards",
  };

  const ADMIN_ACCOUNT = {
    name: "Администратор",
    email: "admin@gym.local",
    pass: "admin123",
    role: "admin",
  };

  const DEFAULT_SERVICE_CARDS = [
    {
      id: "svc_strength",
      title: "Силовые и кардиотренировки",
      description:
        "Зона свободных весов, блочные тренажёры, кардиозона с современным оборудованием. Дежурные инструкторы помогут составить программу.",
      price: "от 1 500 ₽ / мес",
      image: "./img/1776417233.png",
      alt: "Силовые тренировки",
    },
    {
      id: "svc_group",
      title: "Групповые занятия",
      description:
        "Аэробика, сайкл, стретчинг, боевые искусства и танцевальные программы. Расписание обновляется еженедельно.",
      price: "от 2 200 ₽ / мес",
      image: "./img/1776417240.png",
      alt: "Групповые занятия",
    },
    {
      id: "svc_personal",
      title: "Персональное сопровождение",
      description:
        "Индивидуальные программы, контроль техники, корректировка нагрузки и сопровождение до результата.",
      price: "от 1 800 ₽ / занятие",
      image: "./img/1776417247.png",
      alt: "Персональный тренинг",
    },
    {
      id: "svc_recovery",
      title: "Восстановительные процедуры",
      description:
        "Спортивный массаж, консультации по питанию и режиму дня, релакс-зона для полноценного восстановления.",
      price: "от 1 200 ₽ / сеанс",
      image: "./img/1776417252.png",
      alt: "Восстановление",
    },
    {
      id: "svc_online",
      title: "Дистанционные тренировки",
      description:
        "Видеотрансляции групповых занятий, онлайн-коучинг и доступ к обучающим материалам из любой точки.",
      price: "от 990 ₽ / мес",
      image: "./img/1776417259.png",
      alt: "Онлайн-формат",
    },
  ];

  const pageName = window.location.pathname.split("/").pop() || "index.html";

  function nowIso() {
    return new Date().toISOString();
  }

  function sanitizeName(rawName) {
    if (typeof rawName !== "string") return "";
    const normalized = rawName.replace(/\s+/g, " ").trim();
    const banned = ["хуй", "пизд", "еб", "бля", "сука", "нах"];
    const lowered = normalized.toLowerCase();
    if (banned.some((word) => lowered.includes(word))) return "";
    return normalized.replace(/[<>]/g, "").slice(0, 40);
  }

  function sanitizeText(rawText, maxLength = 240) {
    if (typeof rawText !== "string") return "";
    return rawText.replace(/\s+/g, " ").trim().replace(/[<>]/g, "").slice(0, maxLength);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function encodeRecords(records) {
    return records
      .map((record) => {
        const params = new URLSearchParams();
        Object.entries(record).forEach(([field, value]) => {
          params.set(field, String(value ?? ""));
        });
        return params.toString();
      })
      .join("\n");
  }

  function decodeRecords(raw, fallback) {
    if (!raw) return fallback;
    if (raw.trim().startsWith("[") || raw.trim().startsWith("{")) return fallback;

    try {
      return raw
        .split("\n")
        .filter(Boolean)
        .map((row) => Object.fromEntries(new URLSearchParams(row).entries()));
    } catch {
      return fallback;
    }
  }

  function readRecords(key, fallback) {
    return decodeRecords(localStorage.getItem(key), fallback);
  }

  function writeRecords(key, value) {
    localStorage.setItem(key, encodeRecords(value));
  }

  function getUsers() {
    return readRecords(STORAGE_KEYS.users, []);
  }

  function saveUsers(users) {
    writeRecords(STORAGE_KEYS.users, users);
  }

  function getBookings() {
    return readRecords(STORAGE_KEYS.bookings, []);
  }

  function saveBookings(bookings) {
    writeRecords(STORAGE_KEYS.bookings, bookings);
  }

  function getServiceCards() {
    const cards = readRecords(STORAGE_KEYS.cards, []);
    return Array.isArray(cards) ? cards : [];
  }

  function saveServiceCards(cards) {
    writeRecords(STORAGE_KEYS.cards, cards);
  }

  function getCurrentUserEmail() {
    return localStorage.getItem(STORAGE_KEYS.currentUser);
  }

  function setCurrentUserEmail(email) {
    localStorage.setItem(STORAGE_KEYS.currentUser, email);
  }

  function clearCurrentUserEmail() {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  }

  function getCurrentUser() {
    const currentEmail = getCurrentUserEmail();
    if (!currentEmail) return null;

    const users = getUsers();
    return users.find((user) => user.email === currentEmail) || null;
  }

  function isAdminUser(user) {
    return Boolean(user && user.role === "admin");
  }

  function ensureStorageSeed() {
    const users = getUsers();
    const hasAdmin = users.some((user) => user.email === ADMIN_ACCOUNT.email);

    if (!hasAdmin) {
      users.push({
        ...ADMIN_ACCOUNT,
        createdAt: nowIso(),
      });
      saveUsers(users);
    }

    const bookings = getBookings();
    if (!Array.isArray(bookings)) {
      saveBookings([]);
    }

    const cardsRaw = localStorage.getItem(STORAGE_KEYS.cards);
    const cards = getServiceCards();
    if (cardsRaw === null || (cardsRaw && !cards.length)) {
      saveServiceCards(DEFAULT_SERVICE_CARDS);
    }
  }

  function injectAdminLink() {
    const navList = document.querySelector(".nav__list");
    if (!navList) return;

    const currentUser = getCurrentUser();
    const hasAdminAccess = isAdminUser(currentUser);

    navList.querySelectorAll('a[href="admin.html"]').forEach((link) => {
      link.closest("li")?.remove();
    });

    if (!hasAdminAccess) return;

    const item = document.createElement("li");
    item.innerHTML = '<a href="admin.html" class="nav__link">Админка</a>';

    const accentLink = navList.querySelector(".nav__link--accent");
    const accentItem = accentLink ? accentLink.closest("li") : null;

    if (accentItem) {
      navList.insertBefore(item, accentItem);
    } else {
      navList.appendChild(item);
    }
  }

  function injectAccountLink() {
    const accentLink = document.querySelector(".nav__link--accent");
    if (!accentLink) return;

    const currentUser = getCurrentUser();
    if (!currentUser) {
      accentLink.href = "login.html";
      accentLink.textContent = "Войти";
      return;
    }

    accentLink.href = "account.html";
    accentLink.textContent = "Личный кабинет";
  }

  function initMobileMenu() {
    const burger = document.querySelector(".burger");
    const nav = document.querySelector(".nav");
    const navLinks = document.querySelectorAll(".nav__link");

    if (!burger || !nav) return;

    let overlay = document.querySelector(".nav-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "nav-overlay";
      document.body.appendChild(overlay);
    }

    const isMobile = () => window.matchMedia("(max-width: 767px)").matches;

    const setMenuState = (open) => {
      nav.classList.toggle("open", open);
      burger.classList.toggle("active", open);
      overlay.classList.toggle("active", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Закрыть меню" : "Меню");
      nav.setAttribute("aria-hidden", String(!open));
      document.body.style.overflow = open ? "hidden" : "";
    };

    burger.setAttribute("aria-controls", "nav-menu");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Меню");
    nav.setAttribute("aria-hidden", "true");

    burger.addEventListener("click", () => {
      setMenuState(!nav.classList.contains("open"));
    });

    overlay.addEventListener("click", () => setMenuState(false));
    navLinks.forEach((link) => link.addEventListener("click", () => setMenuState(false)));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        setMenuState(false);
      }
    });

    window.addEventListener("resize", () => {
      if (!isMobile()) {
        setMenuState(false);
      }
    });

    window.addEventListener("pageshow", () => setMenuState(false));
    setMenuState(false);
  }

  function initActiveNavLink() {
    document.querySelectorAll(".nav__link").forEach((link) => {
      if (link.getAttribute("href") === pageName) {
        link.classList.add("active");
      }
    });
  }

  function initScheduleFilter() {
    const filterBtns = document.querySelectorAll(".filter-btn");
    const scheduleItems = document.querySelectorAll(".schedule-item");

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((item) => item.classList.remove("active"));
        btn.classList.add("active");

        const selectedType = btn.dataset.type;
        scheduleItems.forEach((scheduleItem) => {
          const itemTypes = (scheduleItem.dataset.type || "")
            .split(",")
            .map((type) => type.trim())
            .filter(Boolean);

          const visible = selectedType === "all" || itemTypes.includes(selectedType);
          scheduleItem.style.display = visible ? "flex" : "none";
        });
      });
    });
  }

  function initAuthTabs() {
    const tabs = document.querySelectorAll(".auth-tab");
    const forms = document.querySelectorAll(".form");
    const authMsg = document.querySelector(".msg");

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((item) => item.classList.remove("active"));
        forms.forEach((form) => form.classList.remove("active"));

        tab.classList.add("active");
        const targetId = `form-${tab.dataset.form}`;
        document.getElementById(targetId)?.classList.add("active");

        if (authMsg) {
          authMsg.textContent = "";
          authMsg.className = "msg";
        }
      });
    });
  }

  function initAuthForms() {
    const loginForm = document.getElementById("form-login");
    const regForm = document.getElementById("form-reg");
    const authMsg = document.querySelector(".msg");

    if (regForm && authMsg) {
      regForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const name = regForm.querySelector('input[name="name"]').value.trim();
        const email = regForm.querySelector('input[name="email"]').value.trim().toLowerCase();
        const pass = regForm.querySelector('input[name="pass"]').value;
        const passConfirm = regForm.querySelector('input[name="passConfirm"]').value;

        const cleanName = sanitizeName(name);
        if (!cleanName || !isValidEmail(email) || pass.length < 6) {
          authMsg.textContent =
            "Введите корректное имя, email и пароль минимум 6 символов.";
          authMsg.className = "msg error";
          return;
        }

        if (pass !== passConfirm) {
          authMsg.textContent = "Пароли не совпадают";
          authMsg.className = "msg error";
          return;
        }

        const users = getUsers();
        if (users.some((user) => user.email === email)) {
          authMsg.textContent = "Email уже зарегистрирован";
          authMsg.className = "msg error";
          return;
        }

        users.push({
          name: cleanName,
          email,
          pass,
          role: "user",
          createdAt: nowIso(),
        });

        saveUsers(users);
        setCurrentUserEmail(email);

        authMsg.textContent = "Регистрация успешна";
        authMsg.className = "msg success";

        setTimeout(() => {
          window.location.href = "account.html";
        }, 700);
      });
    }

    if (loginForm && authMsg) {
      loginForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const email = loginForm.querySelector('input[name="email"]').value.trim().toLowerCase();
        const pass = loginForm.querySelector('input[name="pass"]').value;

        if (!isValidEmail(email) || pass.length < 6) {
          authMsg.textContent = "Введите корректный email и пароль минимум 6 символов";
          authMsg.className = "msg error";
          return;
        }

        const user = getUsers().find((item) => item.email === email && item.pass === pass);
        if (!user) {
          authMsg.textContent = "Неверный email или пароль";
          authMsg.className = "msg error";
          return;
        }

        setCurrentUserEmail(user.email);
        authMsg.textContent = "Вход выполнен";
        authMsg.className = "msg success";

        setTimeout(() => {
          window.location.href = "account.html";
        }, 700);
      });
    }
  }

  function buildBookingFromButton(button) {
    const scheduleItem = button.closest(".schedule-item");
    const card = button.closest(".card");

    const title =
      scheduleItem?.querySelector(".schedule-name")?.textContent?.trim() ||
      card?.querySelector("h3")?.textContent?.trim() ||
      "Заявка";

    const trainerText = scheduleItem?.querySelector(".schedule-trainer")?.textContent?.trim() || "";
    const timeText = scheduleItem?.querySelector(".schedule-time")?.textContent?.trim() || "";

    return {
      id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: nowIso(),
      page: pageName,
      title,
      trainer: trainerText,
      time: timeText,
      status: "new",
      userEmail: getCurrentUserEmail(),
    };
  }

  function initBookingButtons() {
    const bookingButtons = document.querySelectorAll(".schedule-item .btn, .card .btn");

    bookingButtons.forEach((button) => {
      if (button.closest("[data-admin-panel]")) return;
      if (button.closest("[data-account-page]")) return;

      button.addEventListener("click", (event) => {
        event.preventDefault();

        const currentUser = getCurrentUser();
        if (!currentUser) {
          alert("Сначала войдите в аккаунт");
          window.location.href = "login.html";
          return;
        }

        const bookings = getBookings();
        bookings.push(buildBookingFromButton(button));
        saveBookings(bookings);

        alert("Заявка отправлена. Администратор скоро свяжется с вами.");
      });
    });
  }

  function initWelcomeBlock() {
    const welcomeElement = document.querySelector(".welcome-msg");
    if (!welcomeElement) return;

    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const displayName = sanitizeName(currentUser.name) || "спортсмен";
    welcomeElement.textContent = `Добро пожаловать, ${displayName}!`;
  }

  function renderServiceCards() {
    const cardsContainer = document.querySelector("[data-service-cards]");
    if (!cardsContainer) return;

    const cards = getServiceCards();
    cardsContainer.innerHTML = cards
      .map((card) => {
        const title = escapeHtml(card.title);
        const description = escapeHtml(card.description);
        const price = escapeHtml(card.price);
        const image = escapeHtml(card.image);
        const alt = escapeHtml(card.alt || card.title);

        return `
          <div class="card">
            <div class="img-placeholder">
              <img src="${image}" alt="${alt}" />
            </div>
            <h3>${title}</h3>
            <p>${description}</p>
            ${price ? `<p class="card-price">${price}</p>` : ""}
          </div>
        `;
      })
      .join("");
  }

  function initAccountPage() {
    const accountPage = document.querySelector("[data-account-page]");
    if (!accountPage) return;

    const guestBlock = document.getElementById("account-guest-block");
    const contentBlock = document.getElementById("account-content-block");
    const nameElement = document.getElementById("account-name");
    const emailElement = document.getElementById("account-email");
    const roleElement = document.getElementById("account-role");
    const createdElement = document.getElementById("account-created");
    const bookingsBody = document.getElementById("account-bookings-body");
    const emptyBookings = document.getElementById("account-empty-bookings");
    const logoutBtn = document.getElementById("account-logout-btn");

    function formatDate(iso) {
      if (!iso) return "-";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "-";
      return date.toLocaleString("ru-RU");
    }

    function showGuest() {
      guestBlock?.classList.remove("hidden");
      contentBlock?.classList.add("hidden");
    }

    function showAccount(user) {
      const userBookings = getBookings().filter((booking) => booking.userEmail === user.email);

      guestBlock?.classList.add("hidden");
      contentBlock?.classList.remove("hidden");

      if (nameElement) nameElement.textContent = user.name || "-";
      if (emailElement) emailElement.textContent = user.email || "-";
      if (roleElement) roleElement.textContent = user.role === "admin" ? "Администратор" : "Пользователь";
      if (createdElement) createdElement.textContent = formatDate(user.createdAt);

      if (emptyBookings) {
        emptyBookings.classList.toggle("hidden", userBookings.length > 0);
      }

      if (bookingsBody) {
        bookingsBody.innerHTML = userBookings
          .map((booking) => {
            const details = [booking.time, booking.trainer].filter(Boolean).join(" | ");
            const statuses = {
              new: "Новая",
              confirmed: "Подтверждена",
              done: "Завершена",
              cancelled: "Отменена",
            };

            return `
              <tr>
                <td>${escapeHtml(booking.title || "-")}<div class="admin-muted">${escapeHtml(details || "-")}</div></td>
                <td>${formatDate(booking.createdAt)}</td>
                <td><span class="status-pill">${statuses[booking.status] || "Новая"}</span></td>
              </tr>
            `;
          })
          .join("");
      }
    }

    const currentUser = getCurrentUser();
    if (!currentUser) {
      clearCurrentUserEmail();
      showGuest();
    } else {
      showAccount(currentUser);
    }

    logoutBtn?.addEventListener("click", () => {
      clearCurrentUserEmail();
      window.location.href = "login.html";
    });
  }

  function initAdminPanel() {
    const panel = document.querySelector("[data-admin-panel]");
    if (!panel) return;

    const authBlock = document.getElementById("admin-auth-block");
    const contentBlock = document.getElementById("admin-content-block");
    const authForm = document.getElementById("admin-auth-form");
    const authMessage = document.getElementById("admin-auth-msg");

    const usersTableBody = document.getElementById("admin-users-body");
    const bookingsTableBody = document.getElementById("admin-bookings-body");
    const bookingsFilter = document.getElementById("booking-status-filter");
    const bookingsSearch = document.getElementById("booking-search");
    const cardsTableBody = document.getElementById("admin-cards-body");
    const cardForm = document.getElementById("admin-card-form");
    const cardIdInput = document.getElementById("admin-card-id");
    const cardTitleInput = document.getElementById("admin-card-title");
    const cardDescriptionInput = document.getElementById("admin-card-description");
    const cardPriceInput = document.getElementById("admin-card-price");
    const cardImageInput = document.getElementById("admin-card-image");
    const cardAltInput = document.getElementById("admin-card-alt");
    const cardCancelBtn = document.getElementById("admin-card-cancel");

    const statUsers = document.getElementById("admin-stat-users");
    const statBookings = document.getElementById("admin-stat-bookings");
    const statNew = document.getElementById("admin-stat-new");

    const clearBtn = document.getElementById("admin-clear-bookings-btn");

    function formatDate(iso) {
      if (!iso) return "-";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "-";
      return date.toLocaleString("ru-RU");
    }

    function getFilteredBookings() {
      const bookings = getBookings();
      const statusValue = bookingsFilter?.value || "all";
      const searchValue = (bookingsSearch?.value || "").trim().toLowerCase();

      return bookings.filter((booking) => {
        const statusMatch = statusValue === "all" || booking.status === statusValue;
        const searchMatch =
          !searchValue ||
          (booking.title || "").toLowerCase().includes(searchValue) ||
          (booking.userEmail || "").toLowerCase().includes(searchValue);

        return statusMatch && searchMatch;
      });
    }

    function renderStats() {
      const users = getUsers();
      const bookings = getBookings();
      const newBookings = bookings.filter((booking) => booking.status === "new");

      if (statUsers) statUsers.textContent = String(users.length);
      if (statBookings) statBookings.textContent = String(bookings.length);
      if (statNew) statNew.textContent = String(newBookings.length);
    }

    function renderUsers() {
      if (!usersTableBody) return;

      const currentUser = getCurrentUser();
      const users = getUsers();

      usersTableBody.innerHTML = users
        .map((user) => {
          const roleTitle = user.role === "admin" ? "Админ" : "Пользователь";
          const self = currentUser && currentUser.email === user.email;

          return `
            <tr>
              <td>${user.name || "-"}</td>
              <td>${user.email}</td>
              <td>${roleTitle}</td>
              <td>${formatDate(user.createdAt)}</td>
              <td class="admin-actions">
                <button class="admin-mini-btn" data-action="toggle-role" data-email="${user.email}" ${self ? "disabled" : ""}>Сменить роль</button>
                <button class="admin-mini-btn danger" data-action="delete-user" data-email="${user.email}" ${self ? "disabled" : ""}>Удалить</button>
              </td>
            </tr>
          `;
        })
        .join("");
    }

    function renderBookings() {
      if (!bookingsTableBody) return;

      const bookings = getFilteredBookings();

      bookingsTableBody.innerHTML = bookings
        .map((booking) => {
          const details = [booking.time, booking.trainer].filter(Boolean).join(" | ");

          return `
            <tr>
              <td>${booking.title || "-"}<div class="admin-muted">${details || "-"}</div></td>
              <td>${booking.userEmail || "-"}</td>
              <td>${formatDate(booking.createdAt)}</td>
              <td>
                <select data-action="change-status" data-id="${booking.id}">
                  <option value="new" ${booking.status === "new" ? "selected" : ""}>Новая</option>
                  <option value="confirmed" ${booking.status === "confirmed" ? "selected" : ""}>Подтверждена</option>
                  <option value="done" ${booking.status === "done" ? "selected" : ""}>Завершена</option>
                  <option value="cancelled" ${booking.status === "cancelled" ? "selected" : ""}>Отменена</option>
                </select>
              </td>
            </tr>
          `;
        })
        .join("");
    }

    function resetCardForm() {
      cardForm?.reset();
      if (cardIdInput) cardIdInput.value = "";
      if (cardCancelBtn) cardCancelBtn.classList.add("hidden");
    }

    function renderCards() {
      if (!cardsTableBody) return;

      const cards = getServiceCards();
      cardsTableBody.innerHTML = cards
        .map((card) => {
          return `
            <tr>
              <td>${escapeHtml(card.title)}</td>
              <td>${escapeHtml(card.price || "-")}</td>
              <td class="admin-muted">${escapeHtml(card.image || "-")}</td>
              <td class="admin-actions">
                <button class="admin-mini-btn" data-action="edit-card" data-id="${escapeHtml(card.id)}">Редактировать</button>
                <button class="admin-mini-btn danger" data-action="delete-card" data-id="${escapeHtml(card.id)}">Удалить</button>
              </td>
            </tr>
          `;
        })
        .join("");
    }

    function rerenderPanel() {
      renderStats();
      renderUsers();
      renderBookings();
      renderCards();
    }

    function showAuth() {
      authBlock?.classList.remove("hidden");
      contentBlock?.classList.add("hidden");
    }

    function showPanel() {
      authBlock?.classList.add("hidden");
      contentBlock?.classList.remove("hidden");
      rerenderPanel();
    }

    function syncAccessState() {
      const currentUser = getCurrentUser();
      if (isAdminUser(currentUser)) {
        showPanel();
      } else {
        showAuth();
      }
    }

    authForm?.addEventListener("submit", (event) => {
      event.preventDefault();

      const email = (document.getElementById("admin-email")?.value || "").trim().toLowerCase();
      const pass = document.getElementById("admin-pass")?.value || "";

      const user = getUsers().find((item) => item.email === email && item.pass === pass);
      if (!user || user.role !== "admin") {
        if (authMessage) {
          authMessage.textContent = "Доступ запрещен: нужен аккаунт администратора.";
          authMessage.className = "msg error";
        }
        return;
      }

      setCurrentUserEmail(user.email);
      if (authMessage) {
        authMessage.textContent = "Успешный вход в админку";
        authMessage.className = "msg success";
      }
      syncAccessState();
    });

    usersTableBody?.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;

      const action = button.dataset.action;
      const email = button.dataset.email;
      const users = getUsers();

      if (!email) return;

      if (action === "toggle-role") {
        const updated = users.map((user) => {
          if (user.email !== email) return user;
          return { ...user, role: user.role === "admin" ? "user" : "admin" };
        });

        saveUsers(updated);
        rerenderPanel();
        return;
      }

      if (action === "delete-user") {
        const current = getCurrentUserEmail();
        if (email === current) return;

        const updatedUsers = users.filter((user) => user.email !== email);
        const updatedBookings = getBookings().filter((booking) => booking.userEmail !== email);

        saveUsers(updatedUsers);
        saveBookings(updatedBookings);
        rerenderPanel();
      }
    });

    bookingsTableBody?.addEventListener("change", (event) => {
      const select = event.target.closest('select[data-action="change-status"]');
      if (!select) return;

      const bookingId = select.dataset.id;
      const status = select.value;

      const updated = getBookings().map((booking) =>
        booking.id === bookingId ? { ...booking, status } : booking,
      );

      saveBookings(updated);
      rerenderPanel();
    });

    bookingsFilter?.addEventListener("change", renderBookings);
    bookingsSearch?.addEventListener("input", renderBookings);

    cardForm?.addEventListener("submit", (event) => {
      event.preventDefault();

      const title = sanitizeText(cardTitleInput?.value, 80);
      const description = sanitizeText(cardDescriptionInput?.value, 320);
      const price = sanitizeText(cardPriceInput?.value, 60);
      const image = sanitizeText(cardImageInput?.value, 180);
      const alt = sanitizeText(cardAltInput?.value, 80) || title;

      if (!title || !description || !image) return;

      const id = cardIdInput?.value || `svc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const nextCard = { id, title, description, price, image, alt };
      const cards = getServiceCards();
      const hasCard = cards.some((card) => card.id === id);
      const updated = hasCard
        ? cards.map((card) => (card.id === id ? nextCard : card))
        : [...cards, nextCard];

      saveServiceCards(updated);
      resetCardForm();
      rerenderPanel();
    });

    cardCancelBtn?.addEventListener("click", resetCardForm);

    cardsTableBody?.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;

      const action = button.dataset.action;
      const cardId = button.dataset.id;
      const cards = getServiceCards();
      const card = cards.find((item) => item.id === cardId);

      if (!cardId || !card) return;

      if (action === "edit-card") {
        if (cardIdInput) cardIdInput.value = card.id;
        if (cardTitleInput) cardTitleInput.value = card.title || "";
        if (cardDescriptionInput) cardDescriptionInput.value = card.description || "";
        if (cardPriceInput) cardPriceInput.value = card.price || "";
        if (cardImageInput) cardImageInput.value = card.image || "";
        if (cardAltInput) cardAltInput.value = card.alt || "";
        if (cardCancelBtn) cardCancelBtn.classList.remove("hidden");
        cardTitleInput?.focus();
        return;
      }

      if (action === "delete-card") {
        if (!confirm("Удалить карточку?")) return;
        saveServiceCards(cards.filter((item) => item.id !== cardId));
        resetCardForm();
        rerenderPanel();
      }
    });

    clearBtn?.addEventListener("click", () => {
      if (!confirm("Удалить все заявки?")) return;
      saveBookings([]);
      rerenderPanel();
    });

    syncAccessState();
  }

  ensureStorageSeed();
  injectAdminLink();
  injectAccountLink();
  initMobileMenu();
  initActiveNavLink();
  initScheduleFilter();
  initAuthTabs();
  initAuthForms();
  initBookingButtons();
  initWelcomeBlock();
  renderServiceCards();
  initAccountPage();
  initAdminPanel();
});

// Данные услуг
const servicesData = [
  {
    id: "strength",
    title: "Силовые и кардиотренировки",
    shortDesc: "Зона свободных весов, блочные тренажёры, кардиозона с современным оборудованием. Дежурные инструкторы помогут составить программу.",
    price: "от 1 500 ₽ / мес",
    image: "./img/1776417233.png",
    alt: "Силовые тренировки",
    fullDescription: "Полноценный тренажёрный зал с профессиональным оборудованием последнего поколения. Здесь вы найдёте всё необходимое для эффективных силовых и кардионагрузок: от классических гантелей и штанг до современных блочных тренажёров и кардиомашин с интерактивными экранами. Наши дежурные инструкторы всегда готовы помочь с техникой выполнения упражнений и составить индивидуальную программу тренировок.",
    features: [
      "Зона свободных весов (штанги, гантели до 50 кг)",
      "Блочные тренажёры для всех групп мышц",
      "Кардиозона: беговые дорожки, эллипсы, велотренажёры",
      "Дежурные инструкторы на зоне",
      "Бесплатная первичная консультация",
      "Раздевалки с душем и полотенцами"
    ]
  },
  {
    id: "group",
    title: "Групповые занятия",
    shortDesc: "Аэробика, сайкл, стретчинг, боевые искусства и танцевальные программы. Расписание обновляется еженедельно.",
    price: "от 2 200 ₽ / мес",
    image: "./img/1776417240.png",
    alt: "Групповые занятия",
    fullDescription: "Энергичные и разнообразные групповые программы для любого уровня подготовки. Наши занятия проходят в просторных студиях с качественным звуком и освещением. Каждая тренировка — это не только польза для тела, но и заряд позитивных эмоций. Группы формируются по уровню подготовки.",
    features: [
      "Аэробика и сайкл-тренировки",
      "Йога и пилатес",
      "Стретчинг и МФР",
      "Танцевальные направления",
      "Боевые искусства",
      "Занятия для начинающих и продвинутых"
    ]
  },
  {
    id: "personal",
    title: "Персональное сопровождение",
    shortDesc: "Индивидуальные программы, контроль техники, корректировка нагрузки и сопровождение до результата.",
    price: "от 1 800 ₽ / занятие",
    image: "./img/1776417247.png",
    alt: "Персональный тренинг",
    fullDescription: "Индивидуальный подход к каждому клиенту. Персональный тренер разработает программу тренировок именно под ваши цели, учтёт особенности здоровья и поможет достичь результата быстрее и безопаснее. Контроль техники на каждом занятии и поддержка 24/7.",
    features: [
      "Индивидуальная программа тренировок",
      "Контроль техники выполнения",
      "Корректировка питания",
      "Регулярный замер прогресса",
      "Поддержка в мессенджерах",
      "Помощь в реабилитации"
    ]
  },
  {
    id: "recovery",
    title: "Восстановительные процедуры",
    shortDesc: "Спортивный массаж, консультации по питанию и режиму дня, релакс-зона для полноценного восстановления.",
    price: "от 1 200 ₽ / сеанс",
    image: "./img/1776417252.png",
    alt: "Восстановление",
    fullDescription: "Комплексный подход к восстановлению после тренировок. Наши специалисты помогут снять мышечное напряжение, улучшить кровообращение и предотвратить травмы. Процедуры подбираются индивидуально с учётом ваших потребностей.",
    features: [
      "Спортивный и классический массаж",
      "Консультации нутрициолога",
      "Релакс-зона с чаем",
      "Компрессионная терапия",
      "Криотерапия",
      "Парная и сауна"
    ]
  },
  {
    id: "online",
    title: "Дистанционные тренировки",
    shortDesc: "Видеотрансляции групповых занятий, онлайн-коучинг и доступ к обучающим материалам из любой точки.",
    price: "от 990 ₽ / мес",
    image: "./img/1776417259.png",
    alt: "Онлайн-формат",
    fullDescription: "Тренируйтесь где угодно и когда угодно! Наша онлайн-платформа предлагает живые трансляции групповых занятий, библиотеку записанных тренировок и возможность индивидуального онлайн-коучинга. Идеальное решение для занятых людей и путешественников.",
    features: [
      "Живые трансляции занятий",
      "Библиотека из 100+ тренировок",
      "Чат с тренерами",
      "Индивидуальный онлайн-коучинг",
      "Доступ к обучающим материалам",
      "Семейный тариф"
    ]
  }
];

// Функция для экранирования HTML
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Рендер карточек услуг
function renderServices() {
  const container = document.getElementById("servicesCardsContainer");
  if (!container) return;

  container.innerHTML = servicesData.map(service => `
    <div class="card" data-service-id="${service.id}">
      <div class="img-placeholder">
        <img src="${escapeHtml(service.image)}" alt="${escapeHtml(service.alt)}" />
      </div>
      <h3>${escapeHtml(service.title)}</h3>
      <p>${escapeHtml(service.shortDesc)}</p>
      <p class="card-price">${escapeHtml(service.price)}</p>
      <div class="card-buttons">
        <button class="btn btn-sm btn-details" data-action="details" data-service-id="${service.id}">Подробнее</button>
        <button class="btn btn-sm" data-action="book" data-service-id="${service.id}">Записаться</button>
      </div>
    </div>
  `).join("");
}

// Получение текущего пользователя из localStorage
function getCurrentUser() {
  const currentEmail = localStorage.getItem("currentUser");
  if (!currentEmail) return null;

  let users = [];
  const usersRaw = localStorage.getItem("users");
  if (usersRaw) {
    try {
      if (usersRaw.trim().startsWith("[") || usersRaw.trim().startsWith("{")) {
        users = JSON.parse(usersRaw);
      } else {
        users = usersRaw.split("\n").filter(Boolean).map(row => {
          const obj = {};
          new URLSearchParams(row).forEach((value, key) => {
            obj[key] = value;
          });
          return obj;
        });
      }
    } catch (e) {
      users = [];
    }
  }
  return users.find(u => u.email === currentEmail) || null;
}

// Создание заявки
function createBooking(serviceId) {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    alert("Сначала войдите в аккаунт");
    window.location.href = "login.html";
    return false;
  }

  const service = servicesData.find(s => s.id === serviceId);
  if (!service) return false;

  let bookings = [];
  const bookingsRaw = localStorage.getItem("bookings");
  if (bookingsRaw) {
    try {
      if (bookingsRaw.trim().startsWith("[") || bookingsRaw.trim().startsWith("{")) {
        bookings = JSON.parse(bookingsRaw);
      } else {
        bookings = bookingsRaw.split("\n").filter(Boolean).map(row => {
          const obj = {};
          new URLSearchParams(row).forEach((value, key) => {
            obj[key] = value;
          });
          return obj;
        });
      }
    } catch (e) {
      bookings = [];
    }
  }

  const newBooking = {
    id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    title: service.title,
    description: service.shortDesc,
    price: service.price,
    status: "new",
    userEmail: currentUser.email,
    type: "service_booking"
  };

  bookings.push(newBooking);

  // Сохраняем в том же формате, что и основной script.js
  const encodedBookings = bookings.map(booking => {
    const params = new URLSearchParams();
    Object.entries(booking).forEach(([key, value]) => {
      params.set(key, String(value ?? ""));
    });
    return params.toString();
  }).join("\n");

  localStorage.setItem("bookings", encodedBookings);
  alert(`Заявка на "${service.title}" отправлена! Администратор свяжется с вами.`);
  return true;
}

// Модальное окно
let currentModalServiceId = null;

function openModal(serviceId) {
  const service = servicesData.find(s => s.id === serviceId);
  if (!service) return;

  const modal = document.getElementById("serviceModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalImage = document.getElementById("modalImage");
  const modalPrice = document.getElementById("modalPrice");
  const modalDescription = document.getElementById("modalDescription");
  const modalFeaturesList = document.getElementById("modalFeaturesList");

  modalTitle.textContent = service.title;
  modalImage.src = service.image;
  modalImage.alt = service.alt || service.title;
  modalPrice.textContent = service.price;
  modalDescription.textContent = service.fullDescription;

  modalFeaturesList.innerHTML = service.features.map(f => `<li>${escapeHtml(f)}</li>`).join("");
  currentModalServiceId = service.id;

  modal.classList.add("show");
  setTimeout(() => {
    modal.classList.add("visible");
  }, 10);

  document.body.style.overflow = "hidden";
}

function closeModal() {
  const modal = document.getElementById("serviceModal");
  modal.classList.remove("visible");
  setTimeout(() => {
    modal.classList.remove("show");
    document.body.style.overflow = "";
  }, 300);
  currentModalServiceId = null;
}

// Инициализация обработчиков событий
function initEventListeners() {
  // Обработчики для кнопок в карточках (делегирование)
  const container = document.getElementById("servicesCardsContainer");
  if (container) {
    container.addEventListener("click", (e) => {
      const button = e.target.closest("button");
      if (!button) return;

      const action = button.getAttribute("data-action");
      const serviceId = button.getAttribute("data-service-id");

      if (action === "details" && serviceId) {
        e.preventDefault();
        openModal(serviceId);
      } else if (action === "book" && serviceId) {
        e.preventDefault();
        createBooking(serviceId);
      }
    });
  }

  // Закрытие модального окна
  const modal = document.getElementById("serviceModal");
  const closeButtons = document.querySelectorAll(".modal-close, #modalCloseBtn");
  
  closeButtons.forEach(btn => {
    btn.addEventListener("click", closeModal);
  });

  // Кнопка записи в модальном окне
  const modalBookBtn = document.getElementById("modalBookBtn");
  if (modalBookBtn) {
    modalBookBtn.addEventListener("click", () => {
      if (currentModalServiceId) {
        createBooking(currentModalServiceId);
        closeModal();
      }
    });
  }

  // Закрытие по клику на фон
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }

  // Закрытие по Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && modal.classList.contains("show")) {
      closeModal();
    }
  });
}

// Запуск при загрузке страницы
document.addEventListener("DOMContentLoaded", () => {
  renderServices();
  initEventListeners();
});
