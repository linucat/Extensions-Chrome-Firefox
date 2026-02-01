const translations = {
    vi: {
        tabHome: "Trang chủ",
        tabAbout: "Giới thiệu",
        profiles: "Hồ sơ đã lưu",
        // Dịch dòng chọn hồ sơ mặc định
        selectProfileDefault: "-- Chọn hồ sơ --",
        connect: "KẾT NỐI",
        disconnect: "NGẮT KẾT NỐI",
        statusOn: "ĐANG BẢO VỆ (HTTP PROXY ON)",
        statusOff: "Trạng thái: Tắt (Direct)",
        aboutDesc: "Cách dễ nhất để đổi HTTP Proxy và ẩn IP của bạn. Tối ưu hóa tốc độ và bảo mật.",
        alertEmpty: "Vui lòng nhập thông tin Proxy!",
        alertFormat: "Định dạng sai! Ít nhất phải có IP:Port",
        alertPort: "Port phải là số!",
        alertNameProfile: "Đặt tên cho hồ sơ này:",
        // Dịch nút Chrome Store
        chromeStoreBtn: "Cửa hàng Chrome"
    },
    en: {
        tabHome: "Home",
        tabAbout: "About",
        profiles: "Saved Profiles",
        // Default select profile text
        selectProfileDefault: "-- Select Profile --",
        connect: "CONNECT",
        disconnect: "DISCONNECT",
        statusOn: "PROTECTED (HTTP PROXY ON)",
        statusOff: "Status: Off (Direct)",
        aboutDesc: "The easiest way to switch HTTP proxy and hide your IP address. Optimized for Speed & Security.",
        alertEmpty: "Please enter Proxy info!",
        alertFormat: "Invalid format! Must be at least IP:Port",
        alertPort: "Port must be a number!",
        alertNameProfile: "Enter a name for this profile:",
        // Chrome Store button text
        chromeStoreBtn: "Chrome Web Store"
    }
};

let currentLang = 'en';

document.addEventListener('DOMContentLoaded', () => {
    const proxyInput = document.getElementById('proxyInput');
    const btnConnect = document.getElementById('btnConnect');
    const btnDisconnect = document.getElementById('btnDisconnect');
    const profileSelect = document.getElementById('profileSelect');
    const btnSaveProfile = document.getElementById('btnSaveProfile');
    const btnDeleteProfile = document.getElementById('btnDeleteProfile');
    const langToggle = document.getElementById('langToggle');
    const statusBadge = document.getElementById('statusBadge');
    const tabs = document.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');
    
    // Link về Chrome Store
    const chromeStoreLink = document.getElementById('chromeStoreLink');
    chromeStoreLink.href = `https://chrome.google.com/webstore/detail/${chrome.runtime.id}`;

    // 1. TABS LOGIC
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.tab).classList.add('active');
        });
    });

    // 2. LOAD DATA
    chrome.storage.local.get(['proxyConfig', 'rawInput', 'lang', 'proxyProfiles'], (result) => {
        currentLang = result.lang || 'en';
        // Render profiles trước để có thể update text dịch
        renderProfiles(result.proxyProfiles || {});
        updateLanguage(currentLang);

        if (result.rawInput) proxyInput.value = result.rawInput;
        
        if (result.proxyConfig && result.proxyConfig.enabled) {
            updateStatus(true);
        } else {
            updateStatus(false);
        }
    });

    // --- LANGUAGE ---
    langToggle.addEventListener('click', () => {
        currentLang = (currentLang === 'en') ? 'vi' : 'en';
        chrome.storage.local.set({ lang: currentLang });
        // Cần render lại profiles để dịch dòng đầu tiên
        chrome.storage.local.get(['proxyProfiles'], (result) => {
             renderProfiles(result.proxyProfiles || {});
             updateLanguage(currentLang);
        });
    });

    function updateLanguage(lang) {
        const t = translations[lang];
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.dataset.i18n;
            if (t[key]) el.textContent = t[key];
        });
        
        // Cập nhật lại text trạng thái nếu đang connect
        chrome.storage.local.get(['proxyConfig'], (result) => {
            updateStatus(result.proxyConfig && result.proxyConfig.enabled);
        });
    }

    // --- PROFILES ---
    function renderProfiles(profiles) {
        // Sử dụng text dịch cho option mặc định
        profileSelect.innerHTML = `<option value="">${translations[currentLang].selectProfileDefault}</option>`;
        Object.keys(profiles).forEach(name => {
            const option = document.createElement('option');
            option.value = name;
            option.textContent = name;
            profileSelect.appendChild(option);
        });
    }

    btnSaveProfile.addEventListener('click', () => {
        const rawInput = proxyInput.value.trim();
        if (!rawInput) {
            alert(translations[currentLang].alertEmpty);
            return;
        }
        const name = prompt(translations[currentLang].alertNameProfile);
        if (name) {
            chrome.storage.local.get(['proxyProfiles'], (result) => {
                const profiles = result.proxyProfiles || {};
                profiles[name] = { rawInput };
                chrome.storage.local.set({ proxyProfiles: profiles }, () => {
                    renderProfiles(profiles);
                    profileSelect.value = name;
                });
            });
        }
    });

    btnDeleteProfile.addEventListener('click', () => {
        const name = profileSelect.value;
        if (!name) return;
        if (confirm(`Delete "${name}"?`)) {
            chrome.storage.local.get(['proxyProfiles'], (result) => {
                const profiles = result.proxyProfiles || {};
                delete profiles[name];
                chrome.storage.local.set({ proxyProfiles: profiles }, () => {
                    renderProfiles(profiles);
                });
            });
        }
    });

    profileSelect.addEventListener('change', () => {
        const name = profileSelect.value;
        if (name) {
            chrome.storage.local.get(['proxyProfiles'], (result) => {
                const profile = result.proxyProfiles[name];
                if (profile) {
                    proxyInput.value = profile.rawInput;
                }
            });
        }
    });

    // --- CONNECT (ONLY HTTP SUPPORTED) ---
    btnConnect.addEventListener('click', () => {
        let rawInput = proxyInput.value.trim();
        
        if (!rawInput) {
            alert(translations[currentLang].alertEmpty);
            return;
        }

        // 1. Làm sạch input: Loại bỏ các tiền tố giao thức nếu người dùng lỡ nhập
        let cleanInput = rawInput.replace(/^(http:\/\/|https:\/\/|socks4:\/\/|socks5:\/\/)/i, '');

        // 2. Parse IP:Port:User:Pass
        const parts = cleanInput.split(':');
        if (parts.length < 2) {
            alert(translations[currentLang].alertFormat);
            return;
        }

        const host = parts[0].trim();
        const port = parseInt(parts[1].trim());
        const username = parts[2] ? parts[2].trim() : "";
        const password = parts[3] ? parts[3].trim() : "";

        if (isNaN(port)) {
            alert(translations[currentLang].alertPort);
            return;
        }

        const config = {
            scheme: 'http', // LUÔN LUÔN LÀ HTTP
            host,
            port,
            username,
            password,
            enabled: true
        };

        // Save State
        chrome.storage.local.set({
            proxyConfig: config,
            rawInput: proxyInput.value.trim()
        });

        // Send to Background
        chrome.runtime.sendMessage({ type: 'SET_PROXY', config: config });
        chrome.runtime.sendMessage({ type: 'FORCE_WEBRTC_BLOCK' });

        updateStatus(true);
    });

    // --- DISCONNECT ---
    btnDisconnect.addEventListener('click', () => {
        chrome.runtime.sendMessage({ type: 'CLEAR_PROXY' });
        chrome.storage.local.get(['proxyConfig'], (result) => {
            if (result.proxyConfig) {
                result.proxyConfig.enabled = false;
                chrome.storage.local.set({ proxyConfig: result.proxyConfig });
            }
        });
        updateStatus(false);
    });

    function updateStatus(enabled) {
        if (enabled) {
            statusBadge.textContent = translations[currentLang].statusOn;
            // Thêm class active để kích hoạt màu xanh nổi bật
            statusBadge.className = "status-badge active";
        } else {
            statusBadge.textContent = translations[currentLang].statusOff;
            statusBadge.className = "status-badge";
        }
    }
});