
const categories = {
    games: {
        name: "Oyunlar",
        items: ["Minecraft", "Valorant", "Roblox", "CS2", "GTA 5"]
    },
    food: {
        name: "Yemekler",
        items: ["Pizza", "Hamburger", "Döner", "Lahmacun", "Makarna"]
    },
    activities: {
        name: "Aktiviteler",
        items: ["Sinema", "Bowling", "Yüzmek", "Gezmek", "Oyun oynamak"]
    },
    movies: {
        name: "Film & Diziler",
        items: ["Breaking Bad", "Interstellar", "The Boys", "Dark"]
    },
    music: {
        name: "Müzikler",
        items: ["Pop", "Rock", "Rap", "Lo-fi"]
    },
    places: {
        name: "Gezilecek Yerler",
        items: ["Antalya", "İstanbul", "Kapadokya", "İzmir"]
    }
};

const STORAGE_KEYS = {
    app: "tierLoveData",
    profile: "tierLoveProfile"
};

const VALID_TIERS = ["S", "A", "B", "C", "D", "F"];

const CATEGORY_ICONS = {
    games: "🎮",
    food: "🍕",
    activities: "🎉",
    movies: "🎬",
    music: "🎵",
    places: "🌍"
};

const elements = {
    appShell: document.getElementById("appShell"),
    sharedView: document.getElementById("sharedView"),

    categoryGrid: document.getElementById("categoryGrid"),
    categoryLabel: document.getElementById("selectedCategoryLabel"),
    addCategoryButton: document.getElementById("addCategoryButton"),

    itemForm: document.getElementById("itemForm"),
    itemInput: document.getElementById("itemInput"),
    itemPool: document.getElementById("itemPool"),
    listTitleInput: document.getElementById("listTitleInput"),
    saveDraftButton: document.getElementById("saveDraftButton"),
    createListButton: document.getElementById("createListButton"),

    menuToggle: document.getElementById("menuToggle"),
    menuOverlay: document.getElementById("menuOverlay"),
    sideMenu: document.getElementById("sideMenu"),
    closeMenuButton: document.getElementById("closeMenu"),

    profilePhotoInput: document.getElementById("profilePhotoInput"),
    profilePhoto: document.getElementById("profilePhoto"),
    profilePhotoPlaceholder: document.getElementById("profilePhotoPlaceholder"),
    firstNameInput: document.getElementById("firstNameInput"),
    partnerNameInput: document.getElementById("partnerNameInput"),
    profileBioInput: document.getElementById("profileBioInput"),
    saveProfileButton: document.getElementById("saveProfileButton"),

    shareProfileButton: document.getElementById("shareProfileButton"),
    shareListButton: document.getElementById("shareListButton"),
    shareResult: document.getElementById("shareResult"),
    shareLinkInput: document.getElementById("shareLinkInput"),
    copyShareLinkButton: document.getElementById("copyShareLinkButton")
};

let selectedCategory = "games";
let categoryItems = {};
let items = [];
let draggedItem = null;
let selectedItemId = null;
let profilePhotoData = "";

function getElement(id) {
    const element = document.getElementById(id);

    if (!element) {
        console.warn(`TierLove: Missing HTML element: ${id}`);
    }

    return element;
}

function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createItem(name, tier = null) {
    return {
        id: generateId(),
        name,
        tier
    };
}

function isValidTier(tier) {
    return tier === null || VALID_TIERS.includes(tier);
}

function normalizeItem(item) {
    if (typeof item === "string") {
        const name = item.trim();

        return name ? createItem(name) : null;
    }

    if (!item || typeof item.name !== "string") {
        return null;
    }

    const name = item.name.trim();

    if (!name) return null;

    return {
        id: typeof item.id === "string" ? item.id : generateId(),
        name: name.slice(0, 100),
        tier: isValidTier(item.tier) ? item.tier : null
    };
}

function showToast(message) {
    let toast = getElement("tierToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "tierToast";
        toast.className = "tier-toast";
        toast.setAttribute("role", "status");
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

// --------------------------------------------------
// Storage
// --------------------------------------------------

function saveData() {
    if (!elements.listTitleInput) return false;

    categoryItems[selectedCategory] = items;

    const data = {
        version: 4,
        selectedCategory,
        title: elements.listTitleInput.value,
        categories,
        categoryItems
    };

    try {
        localStorage.setItem(STORAGE_KEYS.app, JSON.stringify(data));
        return true;
    } catch (error) {
        showToast("Kayıt yapılamadı. Depolama alanı dolmuş olabilir.");
        return false;
    }
}

function loadData() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEYS.app);

        if (savedData) {
            const data = JSON.parse(savedData);

            if (data.categories && typeof data.categories === "object") {
                Object.entries(data.categories).forEach(([key, value]) => {
                    if (
                        !value ||
                        typeof value.name !== "string" ||
                        !Array.isArray(value.items)
                    ) {
                        return;
                    }

                    const name = value.name.trim();

                    if (!name) return;

                    categories[key] = {
                        name: name.slice(0, 60),
                        items: value.items
                            .filter(item => typeof item === "string")
                            .map(item => item.slice(0, 100))
                    };
                });
            }

            if (data.categoryItems && typeof data.categoryItems === "object") {
                Object.entries(data.categoryItems).forEach(([key, savedItems]) => {
                    if (Array.isArray(savedItems)) {
                        categoryItems[key] = savedItems
                            .map(normalizeItem)
                            .filter(Boolean);
                    }
                });
            } else if (Array.isArray(data.items)) {
                categoryItems[data.selectedCategory || "games"] =
                    data.items.map(normalizeItem).filter(Boolean);
            }

            if (typeof data.title === "string" && elements.listTitleInput) {
                elements.listTitleInput.value = data.title;
            }

            if (categories[data.selectedCategory]) {
                selectedCategory = data.selectedCategory;
            }
        }
    } catch (error) {
        localStorage.removeItem(STORAGE_KEYS.app);
        showToast("Kayıt okunamadı. Yeni kayıt başlatıldı.");
    }

    Object.entries(categories).forEach(([key, category]) => {
        if (!Array.isArray(categoryItems[key])) {
            categoryItems[key] = category.items.map(name => createItem(name));
        }
    });

    items = categoryItems[selectedCategory] || [];

    if (elements.categoryLabel) {
        elements.categoryLabel.textContent = categories[selectedCategory].name;
    }

    renderCategories();
    renderItems();
    saveData();
}

// --------------------------------------------------
// Categories
// --------------------------------------------------

function renderCategories() {
    if (!elements.categoryGrid || !elements.addCategoryButton) return;

    elements.categoryGrid
        .querySelectorAll("[data-category]")
        .forEach(card => card.remove());

    Object.entries(categories).forEach(([key, category]) => {
        const card = document.createElement("button");

        card.type = "button";
        card.className = "category-card";
        card.dataset.category = key;

        const icon = document.createElement("span");
        icon.textContent = CATEGORY_ICONS[key] || "✨";

        const title = document.createElement("strong");
        title.textContent = category.name;

        card.append(icon, title);

        elements.categoryGrid.insertBefore(card, elements.addCategoryButton);
    });
}

function selectCategory(category) {
    if (!categories[category]) return;

    if (category === selectedCategory) {
        getElement("builder")?.scrollIntoView({ behavior: "smooth" });
        return;
    }

    saveData();

    selectedCategory = category;
    selectedItemId = null;

    if (!Array.isArray(categoryItems[category])) {
        categoryItems[category] = categories[category].items.map(name => createItem(name));
    }

    items = categoryItems[category];

    if (elements.categoryLabel) {
        elements.categoryLabel.textContent = categories[category].name;
    }

    renderItems();
    saveData();

    getElement("builder")?.scrollIntoView({ behavior: "smooth" });
}

elements.categoryGrid?.addEventListener("click", event => {
    const card = event.target.closest("[data-category]");

    if (card) {
        selectCategory(card.dataset.category);
    }
});

elements.addCategoryButton?.addEventListener("click", () => {
    const name = prompt("Yeni kategorinin adını yaz:");

    if (!name || !name.trim()) return;

    const categoryName = name.trim();

    if (categoryName.length > 60) {
        showToast("Kategori adı en fazla 60 karakter olabilir.");
        return;
    }

    const key = `custom-${generateId()}`;

    categories[key] = {
        name: categoryName,
        items: []
    };

    categoryItems[key] = [];

    renderCategories();
    selectCategory(key);

    showToast("Yeni kategori oluşturuldu! ✨");
});

// --------------------------------------------------
// Item Selection
// --------------------------------------------------

function updateSelectedItemUI() {
    document.querySelectorAll(".list-item[data-id]").forEach(element => {
        element.classList.toggle(
            "selected-item",
            element.dataset.id === selectedItemId
        );
    });
}

function moveSelectedItemToTier(tier) {
    if (!selectedItemId || !VALID_TIERS.includes(tier)) return;

    const item = items.find(currentItem => currentItem.id === selectedItemId);

    if (!item) {
        selectedItemId = null;
        updateSelectedItemUI();
        return;
    }

    item.tier = tier;
    selectedItemId = null;

    renderItems();
    saveData();

    showToast(`${item.name} ${tier} seviyesine taşındı!`);
}

function moveSelectedItemToPool() {
    if (!selectedItemId) return;

    const item = items.find(currentItem => currentItem.id === selectedItemId);

    if (!item) {
        selectedItemId = null;
        updateSelectedItemUI();
        return;
    }

    item.tier = null;
    selectedItemId = null;

    renderItems();
    saveData();

    showToast("Madde sıralanmamışlara geri taşındı.");
}

// --------------------------------------------------
// Tier List Rendering
// --------------------------------------------------

function renderItems() {
    if (!elements.itemPool) return;

    elements.itemPool.replaceChildren();

    const unrankedItems = items.filter(item => !item.tier);

    if (unrankedItems.length === 0) {
        const message = document.createElement("p");

        message.className = "empty-message";
        message.textContent = "Sıralanmamış madde bulunmuyor.";

        elements.itemPool.appendChild(message);
    }

    unrankedItems.forEach(item => {
        elements.itemPool.appendChild(createItemElement(item));
    });

    document.querySelectorAll(".tier-items").forEach(zone => {
        zone.replaceChildren();

        const tier = zone.dataset.dropzone;

        items
            .filter(item => item.tier === tier)
            .forEach(item => {
                zone.appendChild(createItemElement(item));
            });
    });

    updateSelectedItemUI();
}

function createItemElement(item) {
    const element = document.createElement("div");

    element.className = "list-item";
    element.draggable = true;
    element.dataset.id = item.id;

    const name = document.createElement("span");
    name.textContent = item.name;

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-item";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `${item.name} maddesini sil`);

    deleteButton.addEventListener("click", event => {
        event.stopPropagation();

        if (selectedItemId === item.id) {
            selectedItemId = null;
        }

        items = items.filter(currentItem => currentItem.id !== item.id);

        renderItems();
        saveData();

        showToast("Madde silindi.");
    });

    element.append(name, deleteButton);

    element.addEventListener("click", event => {
        if (event.target.closest(".delete-item")) return;

        selectedItemId = selectedItemId === item.id ? null : item.id;

        updateSelectedItemUI();

        if (selectedItemId) {
            showToast("Madde seçildi. Taşımak için bir seviyeye dokun.");
        }
    });

    element.addEventListener("dragstart", event => {
        draggedItem = item.id;
        event.dataTransfer?.setData("text/plain", item.id);
        element.classList.add("dragging");
    });

    element.addEventListener("dragend", () => {
        draggedItem = null;
        element.classList.remove("dragging");

        document.querySelectorAll(".drag-over").forEach(zone => {
            zone.classList.remove("drag-over");
        });
    });

    return element;
}

// --------------------------------------------------
// Touch Selection and Drag & Drop
// --------------------------------------------------

document.querySelectorAll(".tier-items").forEach(zone => {
    zone.addEventListener("click", event => {
        if (event.target.closest(".list-item")) return;

        moveSelectedItemToTier(zone.dataset.dropzone);
    });

    zone.addEventListener("dragover", event => {
        event.preventDefault();
        zone.classList.add("drag-over");
    });

    zone.addEventListener("dragleave", () => {
        zone.classList.remove("drag-over");
    });

    zone.addEventListener("drop", event => {
        event.preventDefault();
        zone.classList.remove("drag-over");

        const id = event.dataTransfer?.getData("text/plain") || draggedItem;

        if (!id) return;

        const item = items.find(currentItem => currentItem.id === id);

        if (!item) return;

        item.tier = zone.dataset.dropzone;
        selectedItemId = null;

        renderItems();
        saveData();
    });
});

elements.itemPool?.addEventListener("click", event => {
    if (event.target.closest(".list-item")) return;

    moveSelectedItemToPool();
});

elements.itemPool?.addEventListener("dragover", event => {
    event.preventDefault();
});

elements.itemPool?.addEventListener("drop", event => {
    event.preventDefault();

    const id = event.dataTransfer?.getData("text/plain") || draggedItem;

    if (!id) return;

    const item = items.find(currentItem => currentItem.id === id);

    if (!item) return;

    item.tier = null;
    selectedItemId = null;

    renderItems();
    saveData();
});

// --------------------------------------------------
// Add Items
// --------------------------------------------------

elements.itemForm?.addEventListener("submit", event => {
    event.preventDefault();

    const name = elements.itemInput.value.trim();

    if (!name) {
        showToast("Lütfen bir madde adı yaz.");
        return;
    }

    if (name.length > 100) {
        showToast("Madde adı en fazla 100 karakter olabilir.");
        return;
    }

    if (items.some(item => item.name.toLowerCase() === name.toLowerCase())) {
        showToast("Bu madde zaten listede bulunuyor.");
        return;
    }

    items.push(createItem(name));

    elements.itemInput.value = "";

    renderItems();
    saveData();
});

// --------------------------------------------------
// List Controls
// --------------------------------------------------

elements.listTitleInput?.addEventListener("input", saveData);

elements.saveDraftButton?.addEventListener("click", () => {
    if (saveData()) {
        showToast("Sıralaman başarıyla kaydedildi! 💜");
    }
});

elements.createListButton?.addEventListener("click", () => {
    getElement("builder")?.scrollIntoView({ behavior: "smooth" });
});

// --------------------------------------------------
// Profile
// --------------------------------------------------

function getProfileData() {
    return {
        firstName: elements.firstNameInput?.value.trim() || "",
        partnerName: elements.partnerNameInput?.value.trim() || "",
        bio: elements.profileBioInput?.value.trim() || ""
    };
}

function loadProfile() {
    try {
        const savedProfile = localStorage.getItem(STORAGE_KEYS.profile);

        if (!savedProfile) return;

        const profile = JSON.parse(savedProfile);

        if (elements.firstNameInput) {
            elements.firstNameInput.value = profile.firstName || "";
        }

        if (elements.partnerNameInput) {
            elements.partnerNameInput.value = profile.partnerName || "";
        }

        if (elements.profileBioInput) {
            elements.profileBioInput.value = profile.bio || "";
        }

        if (
            typeof profile.photo === "string" &&
            profile.photo.startsWith("data:image/") &&
            elements.profilePhoto
        ) {
            profilePhotoData = profile.photo;
            elements.profilePhoto.src = profilePhotoData;
            elements.profilePhoto.style.display = "block";

            if (elements.profilePhotoPlaceholder) {
                elements.profilePhotoPlaceholder.style.display = "none";
            }
        }
    } catch (error) {
        localStorage.removeItem(STORAGE_KEYS.profile);
    }
}

elements.profilePhotoInput?.addEventListener("change", event => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        showToast("Lütfen geçerli bir fotoğraf seç.");
        elements.profilePhotoInput.value = "";
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        showToast("Fotoğraf en fazla 2 MB olabilir.");
        elements.profilePhotoInput.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        profilePhotoData = reader.result;

        if (elements.profilePhoto) {
            elements.profilePhoto.src = profilePhotoData;
            elements.profilePhoto.style.display = "block";
        }

        if (elements.profilePhotoPlaceholder) {
            elements.profilePhotoPlaceholder.style.display = "none";
        }
    };

    reader.onerror = () => {
        showToast("Fotoğraf okunamadı. Tekrar dene.");
    };

    reader.readAsDataURL(file);
});

elements.saveProfileButton?.addEventListener("click", () => {
    const profile = {
        ...getProfileData(),
        photo: profilePhotoData
    };

    try {
        localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
        showToast("Profil başarıyla kaydedildi! 💜");
    } catch (error) {
        showToast("Profil kaydedilemedi. Daha küçük bir fotoğraf dene.");
    }
});

// --------------------------------------------------
// Navigation Menu
// --------------------------------------------------

function openMenu() {
    elements.sideMenu?.classList.add("active");
    elements.menuOverlay?.classList.add("active");

    elements.menuToggle?.setAttribute("aria-expanded", "true");
    elements.menuToggle?.setAttribute("aria-label", "Menüyü kapat");
}

function closeMenu() {
    elements.sideMenu?.classList.remove("active");
    elements.menuOverlay?.classList.remove("active");

    elements.menuToggle?.setAttribute("aria-expanded", "false");
    elements.menuToggle?.setAttribute("aria-label", "Menüyü aç");
}

elements.menuToggle?.addEventListener("click", () => {
    if (elements.sideMenu?.classList.contains("active")) {
        closeMenu();
    } else {
        openMenu();
    }
});

elements.closeMenuButton?.addEventListener("click", closeMenu);
elements.menuOverlay?.addEventListener("click", closeMenu);

document.querySelectorAll(".menu-link").forEach(link => {
    link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeMenu();
    }
});

// --------------------------------------------------
// Sharing Utilities
// --------------------------------------------------

function encodeShareData(data) {
    const json = JSON.stringify(data);
    const bytes = new TextEncoder().encode(json);

    let binary = "";

    bytes.forEach(byte => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");
}

function decodeShareData(encoded) {
    if (
        typeof encoded !== "string" ||
        encoded.length > 12000 ||
        !/^[A-Za-z0-9_-]+$/.test(encoded)
    ) {
        throw new Error("Invalid share data.");
    }

    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);

    const binary = atob(padded);

    const bytes = Uint8Array.from(
        binary,
        character => character.charCodeAt(0)
    );

    return JSON.parse(new TextDecoder().decode(bytes));
}

function createShareLink(data) {
    const url = new URL(window.location.href);

    url.searchParams.delete("share");
    url.hash = `share=${encodeShareData(data)}`;

    return url.toString();
}

function isLocalAddress() {
    const hostname = window.location.hostname;

    return (
        window.location.protocol === "file:" ||
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1"
    );
}

function checkShareAvailability() {
    if (isLocalAddress()) {
        showToast("Önce TierLove'u internette yayınlamalısın.");
        return false;
    }

    return true;
}

function displayShareLink(link) {
    if (!elements.shareLinkInput || !elements.shareResult) return;

    elements.shareLinkInput.value = link;
    elements.shareResult.hidden = false;

    elements.shareResult.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// --------------------------------------------------
// Share Profile
// --------------------------------------------------

elements.shareProfileButton?.addEventListener("click", () => {
    if (!checkShareAvailability()) return;

    const profile = getProfileData();

    if (!profile.firstName && !profile.partnerName && !profile.bio) {
        showToast("Önce profil bilgilerini doldur.");
        return;
    }

    const link = createShareLink({
        type: "profile",
        profile
    });

    if (link.length > 12000) {
        showToast("Profil bilgileri çok uzun. Biraz kısalt.");
        return;
    }

    displayShareLink(link);
    showToast("Profil bağlantısı hazır! 💜");
});

// --------------------------------------------------
// Share All Categories
// --------------------------------------------------

elements.shareListButton?.addEventListener("click", () => {
    if (!checkShareAvailability()) return;

    saveData();

    const sharedCategories = Object.entries(categories).map(([key, category]) => {
        const savedItems = categoryItems[key] || [];

        return {
            name: category.name,
            items: savedItems.map(item => ({
                name: item.name,
                tier: item.tier
            }))
        };
    });

    const shareData = {
        type: "list",
        title: elements.listTitleInput?.value.trim() || "TierLove Collection",
        categories: sharedCategories
    };

    const link = createShareLink(shareData);

    if (link.length > 12000) {
        showToast("Paylaşım bağlantısı çok uzun. Biraz madde azalt.");
        return;
    }

    displayShareLink(link);

    showToast("Bütün kategorilerin paylaşım bağlantısı hazır! 💜");
});

// --------------------------------------------------
// Copy Share Link
// --------------------------------------------------

elements.copyShareLinkButton?.addEventListener("click", async () => {
    const link = elements.shareLinkInput?.value;

    if (!link) return;

    try {
        await navigator.clipboard.writeText(link);
        showToast("Bağlantı kopyalandı! 💜");
    } catch (error) {
        elements.shareLinkInput.select();

        const copied = document.execCommand("copy");

        showToast(
            copied
                ? "Bağlantı kopyalandı! 💜"
                : "Bağlantı kopyalanamadı. Elle kopyalayabilirsin."
        );
    }
});

// --------------------------------------------------
// Shared Page Helpers
// --------------------------------------------------

function createSharedElement(tag, className, content) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    element.textContent = content;

    return element;
}

function showSharedError() {
    if (!elements.sharedView) return;

    elements.sharedView.replaceChildren();

    const wrapper = document.createElement("div");
    wrapper.className = "shared-error";

    wrapper.appendChild(
        createSharedElement("h1", "shared-title", "Bağlantı açılamadı")
    );

    wrapper.appendChild(
        createSharedElement(
            "p",
            "shared-bio",
            "Bu paylaşım bağlantısı geçersiz veya bozulmuş olabilir."
        )
    );

    elements.sharedView.appendChild(wrapper);
}

function validateSharedData(data) {
    if (!data || typeof data !== "object") return false;

    if (data.type === "profile") {
        if (!data.profile || typeof data.profile !== "object") return false;

        const fields = [
            data.profile.firstName,
            data.profile.partnerName,
            data.profile.bio
        ];

        return fields.every(value =>
            value === undefined ||
            (typeof value === "string" && value.length <= 500)
        );
    }

    if (data.type === "list") {
        // Support older single-category share links.
        if (Array.isArray(data.items)) {
            return (
                data.items.length <= 200 &&
                data.items.every(item =>
                    item &&
                    typeof item.name === "string" &&
                    item.name.length <= 100 &&
                    isValidTier(item.tier)
                )
            );
        }

        if (!Array.isArray(data.categories) || data.categories.length > 100) {
            return false;
        }

        return data.categories.every(category =>
            category &&
            typeof category.name === "string" &&
            category.name.length <= 100 &&
            Array.isArray(category.items) &&
            category.items.length <= 200 &&
            category.items.every(item =>
                item &&
                typeof item.name === "string" &&
                item.name.length <= 100 &&
                isValidTier(item.tier)
            )
        );
    }

    return false;
}

// --------------------------------------------------
// Shared Profile Page
// --------------------------------------------------

function renderSharedProfile(data) {
    const profile = data.profile;

    const wrapper = document.createElement("div");
    wrapper.className = "shared-profile-page";

    wrapper.appendChild(
        createSharedElement("span", "shared-eyebrow", "TIERLOVE PROFILE")
    );

    wrapper.appendChild(
        createSharedElement("h1", "shared-title", "Birlikte daha güzel 💜")
    );

    const card = document.createElement("section");
    card.className = "shared-card";

    card.appendChild(
        createSharedElement(
            "h2",
            "shared-profile-names",
            `${profile.firstName || "İsimsiz"} & ${profile.partnerName || "Partner"}`
        )
    );

    if (profile.bio) {
        card.appendChild(
            createSharedElement("p", "shared-bio", profile.bio)
        );
    }

    card.appendChild(
        createSharedElement(
            "p",
            "shared-note",
            "Bu profil TierLove ile oluşturuldu."
        )
    );

    wrapper.appendChild(card);
    elements.sharedView.appendChild(wrapper);
}

// --------------------------------------------------
// Shared Tier List Page
// --------------------------------------------------

function getSharedCategories(data) {
    if (Array.isArray(data.categories)) {
        return data.categories;
    }

    // Convert an older single-category share into the new format.
    if (Array.isArray(data.items)) {
        return [{
            name: data.category || "Paylaşılan Liste",
            items: data.items
        }];
    }

    return [];
}

function renderSharedCategory(category) {
    const section = document.createElement("section");
    section.className = "shared-category-section";

    const heading = createSharedElement(
        "h2",
        "shared-section-title",
        category.name
    );

    section.appendChild(heading);

    const board = document.createElement("div");
    board.className = "shared-board";

    VALID_TIERS.forEach(tier => {
        const tierItems = category.items.filter(item => item.tier === tier);

        if (tierItems.length === 0) return;

        const row = document.createElement("div");
        row.className = "shared-tier-row";

        const label = createSharedElement(
            "div",
            `tier-label tier-${tier.toLowerCase()}`,
            tier
        );

        const content = document.createElement("div");
        content.className = "shared-tier-items";

        tierItems.forEach(item => {
            content.appendChild(
                createSharedElement("span", "list-item", item.name)
            );
        });

        row.append(label, content);
        board.appendChild(row);
    });

    const unrankedItems = category.items.filter(item => item.tier === null);

    if (unrankedItems.length > 0) {
        const unranked = document.createElement("div");
        unranked.className = "shared-unranked";

        unranked.appendChild(
            createSharedElement("h3", "", "Sıralanmamış Maddeler")
        );

        unrankedItems.forEach(item => {
            unranked.appendChild(
                createSharedElement("span", "list-item", item.name)
            );
        });

        board.appendChild(unranked);
    }

    if (category.items.length === 0) {
        board.appendChild(
            createSharedElement(
                "p",
                "shared-empty-category",
                "Bu kategoride henüz madde eklenmemiş."
            )
        );
    }

    section.appendChild(board);

    return section;
}

function renderSharedList(data) {
    const wrapper = document.createElement("div");
    wrapper.className = "shared-list-page";

    const header = document.createElement("header");
    header.className = "shared-page-header";

    header.appendChild(
        createSharedElement("span", "shared-eyebrow", "TIERLOVE COLLECTION")
    );

    header.appendChild(
        createSharedElement(
            "h1",
            "shared-title",
            data.title || "TierLove Collection"
        )
    );

    header.appendChild(
        createSharedElement(
            "p",
            "shared-category",
            "Bu koleksiyon TierLove ile oluşturuldu. 💜"
        )
    );

    const categoriesList = getSharedCategories(data);

    const summary = createSharedElement(
        "p",
        "shared-summary",
        `${categoriesList.length} kategori paylaşıldı`
    );

    header.appendChild(summary);
    wrapper.appendChild(header);

    const collection = document.createElement("div");
    collection.className = "shared-collection";

    categoriesList.forEach(category => {
        collection.appendChild(renderSharedCategory(category));
    });

    wrapper.appendChild(collection);

    const footer = document.createElement("footer");
    footer.className = "shared-page-footer";

    footer.appendChild(
        createSharedElement(
            "h2",
            "shared-footer-title",
            "Sen de kendi listeni oluştur."
        )
    );

    footer.appendChild(
        createSharedElement(
            "p",
            "shared-footer-text",
            "Favorilerini sırala, karşılaştır ve arkadaşlarınla paylaş."
        )
    );

    const createButton = document.createElement("a");
    createButton.className = "shared-create-button";
    createButton.textContent = "TierLove'u keşfet";

    const homeUrl = new URL(window.location.href);
    homeUrl.searchParams.delete("share");
    homeUrl.hash = "";

    createButton.href = homeUrl.toString();

    footer.appendChild(createButton);
    wrapper.appendChild(footer);

    elements.sharedView.appendChild(wrapper);
}

// --------------------------------------------------
// Load Shared Page
// --------------------------------------------------

function loadSharedView() {
    if (!elements.sharedView || !elements.appShell) return false;

    const url = new URL(window.location.href);

    const queryShare = url.searchParams.get("share");

    const hashShare = url.hash.startsWith("#share=")
        ? url.hash.slice(7)
        : null;

    const encoded = queryShare || hashShare;

    if (!encoded) return false;

    try {
        const data = decodeShareData(encoded);

        if (!validateSharedData(data)) {
            throw new Error("Invalid shared content.");
        }

        elements.appShell.hidden = true;
        elements.sharedView.hidden = false;
        elements.sharedView.replaceChildren();

        if (data.type === "profile") {
            renderSharedProfile(data);
        } else if (data.type === "list") {
            renderSharedList(data);
        }

        document.title = data.title
            ? `${data.title} | TierLove`
            : "TierLove | Paylaşım";

        return true;
    } catch (error) {
        elements.appShell.hidden = true;
        elements.sharedView.hidden = false;

        showSharedError();

        return true;
    }
}

// --------------------------------------------------
// Initialization
// --------------------------------------------------

if (!loadSharedView()) {
    loadData();
    loadProfile();
}
