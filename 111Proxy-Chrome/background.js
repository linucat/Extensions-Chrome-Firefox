// Biến lưu trữ thông tin đăng nhập hiện tại
let currentAuth = null;

// Tự động Chặn WebRTC ngay khi extension khởi chạy hoặc cài đặt
chrome.runtime.onInstalled.addListener(() => setWebRTC(true));
chrome.runtime.onStartup.addListener(() => setWebRTC(true));

// Lắng nghe tin nhắn từ popup.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SET_PROXY') {
        setProxy(message.config);
    } else if (message.type === 'CLEAR_PROXY') {
        clearProxy();
    } 
    // Không cần listener SET_WEBRTC_POLICY nữa vì luôn ON, 
    // nhưng giữ lại nếu muốn force lại từ popup
    else if (message.type === 'FORCE_WEBRTC_BLOCK') {
        setWebRTC(true);
    }
});

function setProxy(config) {
    // 1. Cấu hình Proxy Server
    const proxyConfig = {
        mode: "fixed_servers",
        rules: {
            singleProxy: {
                scheme: config.scheme || "http",
                host: config.host,
                port: config.port
            },
            bypassList: ["localhost", "127.0.0.1"]
        }
    };

    // 2. Lưu thông tin đăng nhập
    if (config.username && config.password) {
        currentAuth = {
            username: config.username,
            password: config.password
        };
    } else {
        currentAuth = null;
    }

    // 3. Áp dụng cài đặt
    chrome.proxy.settings.set({ value: proxyConfig, scope: "regular" }, () => {
        console.log("111Proxy Activated:", config.scheme, config.host, config.port);
    });
}

function clearProxy() {
    currentAuth = null;
    chrome.proxy.settings.clear({ scope: "regular" }, () => {
        console.log("111Proxy Deactivated (Direct).");
    });
}

// 4. Lắng nghe sự kiện yêu cầu đăng nhập (Proxy Auth)
chrome.webRequest.onAuthRequired.addListener(
    (details) => {
        if (currentAuth) {
            console.log("Auto-filling Proxy Auth...");
            return {
                authCredentials: {
                    username: currentAuth.username,
                    password: currentAuth.password
                }
            };
        }
    },
    { urls: ["<all_urls>"] },
    ["blocking"]
);

// 5. Hàm xử lý WebRTC (Luôn Block)
function setWebRTC(enabled) {
    if (!chrome.privacy || !chrome.privacy.network) return;

    // disable_non_proxied_udp: Chặn leak IP thật
    const value = enabled ? 'disable_non_proxied_udp' : 'default';
    chrome.privacy.network.webRTCIPHandlingPolicy.set({ value: value }, () => {
        if (chrome.runtime.lastError) {
            console.error("WebRTC Error:", chrome.runtime.lastError);
        } else {
            console.log("WebRTC Policy enforced:", value);
        }
    });
}