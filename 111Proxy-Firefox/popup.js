const translations = {
    vi: {
        statusLabel: "Trạng thái:",
        profilesTitle: "Hồ sơ (Profiles)",
        selectSavedHelper: "-- Chọn hồ sơ --",
        protocolLabel: "Giao thức",
        proxyInfoTitle: "Thông tin Proxy",
        webrtcTitle: "Chặn WebRTC Leak",
        webrtcDesc: "Ẩn IP thật khi dùng Proxy",
        btnConnect: "KẾT NỐI",
        btnDisconnect: "NGẮT KẾT NỐI",
        statusOn: "Đang hoạt động",
        statusOff: "Đã tắt (Direct)",
        statusErrorFormat: "Sai định dạng! Phải là ip:port:user:pass",
        saveSuccess: "Đã lưu hồ sơ!",
        deleteSuccess: "Đã xóa hồ sơ!"
    },
    en: {
        statusLabel: "Status:",
        profilesTitle: "Profiles",
        selectSavedHelper: "-- Select Profile --",
        protocolLabel: "Protocol",
        proxyInfoTitle: "Proxy Info",
        webrtcTitle: "Block WebRTC Leak",
        webrtcDesc: "Hide Real IP when using Proxy",
        btnConnect: "CONNECT",
        btnDisconnect: "DISCONNECT",
        statusOn: "Active",
        statusOff: "Inactive (Direct)",
        statusErrorFormat: "Invalid format! Must be ip:port:user:pass",
        saveSuccess: "Profile saved!",
        deleteSuccess: "Profile deleted!"
    }
};

let currentLang = 'vi';
let savedProxies = [];
let isProxyOn = false;

function setLanguage(lang) {
    currentLang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang][key]) {
            el.textContent = translations[lang][key];
        }
    });

    document.getElementById('lang-vi').classList.toggle('active', lang === 'vi');
    document.getElementById('lang-en').classList.toggle('active', lang === 'en');
    browser.storage.local.set({ language: lang });

    // Update dynamic status text
    updateStatusUI();
}

function updateStatusUI() {
    const statusText = document.getElementById("statusText");
    const statusDot = document.getElementById("statusDot");

    if (isProxyOn) {
        statusText.textContent = translations[currentLang].statusOn;
        statusText.style.color = "var(--success)";
        statusDot.classList.add("active");
    } else {
        statusText.textContent = translations[currentLang].statusOff;
        statusText.style.color = "var(--text-secondary)";
        statusDot.classList.remove("active");
    }
}

function renderSavedProxies() {
    const select = document.getElementById("savedProxies");
    select.innerHTML = `<option value="" data-i18n="selectSavedHelper">${translations[currentLang].selectSavedHelper}</option>`;

    savedProxies.forEach((p, index) => {
        const option = document.createElement("option");
        option.value = index;
        option.textContent = `[${p.scheme.toUpperCase()}] ${p.rawString.split(':')[0]}`;
        select.appendChild(option);
    });
}

function showMessage(msg, type = "info") {
    const el = document.getElementById("statusMessage");
    el.textContent = msg;
    el.style.color = type === "error" ? "red" : (type === "success" ? "green" : "#666");
    setTimeout(() => { el.textContent = ""; }, 3000);
}

document.addEventListener("DOMContentLoaded", () => {
    // UI Elements
    const input = document.getElementById("proxyInput");
    const protocolSelect = document.getElementById("protocolSelect");
    const savedSelect = document.getElementById("savedProxies");
    const webrtcToggle = document.getElementById("webrtcToggle");
    const btnApply = document.getElementById("btnApply"); // Connect
    const btnDisconnect = document.getElementById("btnDisconnect");
    const btnSave = document.getElementById("btnSave");
    const btnDelete = document.getElementById("btnDelete");

    // Load Settings
    browser.storage.local.get(["proxyConfig", "language", "savedProxies", "isProxyOn", "webrtcEnabled"]).then((data) => {
        if (data.proxyConfig) {
            input.value = data.proxyConfig.rawString || "";
            protocolSelect.value = data.proxyConfig.scheme || "http";
        }

        savedProxies = data.savedProxies || [];
        isProxyOn = data.isProxyOn || false;
        webrtcToggle.checked = data.webrtcEnabled || false;

        setLanguage(data.language || 'vi');
        renderSavedProxies();
        updateStatusUI();
    });

    // Language
    document.getElementById('lang-vi').addEventListener('click', () => { setLanguage('vi'); renderSavedProxies(); });
    document.getElementById('lang-en').addEventListener('click', () => { setLanguage('en'); renderSavedProxies(); });

    // Saved Proxy Changed
    savedSelect.addEventListener("change", () => {
        const idx = savedSelect.value;
        if (idx !== "") {
            const p = savedProxies[idx];
            input.value = p.rawString;
            protocolSelect.value = p.scheme;
        }
    });

    // Save Profile
    btnSave.addEventListener("click", () => {
        const rawString = input.value.trim();
        const scheme = protocolSelect.value;
        if (!rawString) return;

        if (rawString.split(':').length < 2) {
            showMessage(translations[currentLang].statusErrorFormat, "error");
            return;
        }

        savedProxies.push({ scheme, rawString });
        browser.storage.local.set({ savedProxies }).then(() => {
            renderSavedProxies();
            showMessage(translations[currentLang].saveSuccess, "success");
        });
    });

    // Delete Profile
    btnDelete.addEventListener("click", () => {
        const idx = savedSelect.value;
        if (idx === "") return;

        savedProxies.splice(idx, 1);
        browser.storage.local.set({ savedProxies }).then(() => {
            renderSavedProxies();
            input.value = "";
            savedSelect.value = "";
            showMessage(translations[currentLang].deleteSuccess, "info");
        });
    });

    // WebRTC Toggle
    webrtcToggle.addEventListener("change", () => {
        const enabled = webrtcToggle.checked;
        browser.storage.local.set({ webrtcEnabled: enabled });
        browser.runtime.sendMessage({ type: "SET_WEBRTC_POLICY", enabled: enabled });
    });

    // Connect
    btnApply.addEventListener("click", () => {
        const rawString = input.value.trim();
        const scheme = protocolSelect.value;
        const parts = rawString.split(":");

        if (parts.length !== 2 && parts.length !== 4) {
            showMessage(translations[currentLang].statusErrorFormat, "error");
            return;
        }

        const config = {
            scheme: scheme,
            host: parts[0],
            port: parseInt(parts[1]),
            username: parts.length === 4 ? parts[2] : "",
            password: parts.length === 4 ? parts[3] : "",
            rawString: rawString
        };

        browser.storage.local.set({ proxyConfig: config, isProxyOn: true }).then(() => {
            browser.runtime.sendMessage({ type: "UPDATE_PROXY" }); // Will also set DNS/WebRTC in background
            isProxyOn = true;
            updateStatusUI();
            showMessage(translations[currentLang].statusOn, "success");
        });
    });

    // Disconnect
    btnDisconnect.addEventListener("click", () => {
        browser.storage.local.set({ isProxyOn: false }).then(() => {
            browser.runtime.sendMessage({ type: "CLEAR_PROXY" });
            isProxyOn = false;
            updateStatusUI();
            showMessage(translations[currentLang].statusOff, "info");
        });
    });
});