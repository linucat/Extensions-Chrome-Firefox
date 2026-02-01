// --- background.js ---

function setProxy(config) {
    console.log("Đang thiết lập proxy:", config); // Log kiểm tra

    // Cấu hình cho Firefox
    // Lưu ý: Ngay cả khi vào trang https, ta vẫn trỏ về http proxy server
    const proxyAddress = `http://${config.host}:${config.port}`;

    const proxySettings = {
        proxyType: "manual",
        http: proxyAddress,
        ssl: proxyAddress,  // Quan trọng: Dùng proxy HTTP cho cả request HTTPS
        ftp: proxyAddress,
        socksVersion: 4,
        passthrough: "localhost, 127.0.0.1" // Không qua proxy với localhost
    };

    // Áp dụng cài đặt
    browser.proxy.settings.set({ value: proxySettings, scope: "regular" })
        .then(() => console.log("Đã set proxy thành công trong browser!"))
        .catch(err => console.error("Lỗi khi set proxy:", err));
}

function clearProxy() {
    console.log("Đang xóa proxy...");
    browser.proxy.settings.clear({ scope: "regular" });
}

// Xử lý xác thực (User/Pass)
browser.webRequest.onAuthRequired.addListener(
    (details) => {
        return browser.storage.local.get("proxyConfig").then((data) => {
            if (data.proxyConfig) {
                console.log("Đang điền User/Pass cho request...", details.url);
                return {
                    authCredentials: {
                        username: data.proxyConfig.username,
                        password: data.proxyConfig.password
                    }
                };
            }
            return {};
        });
    },
    { urls: ["<all_urls>"] },
    ["blocking"]
);

// Lắng nghe tin nhắn từ Popup
browser.runtime.onMessage.addListener((message) => {
    if (message.type === "UPDATE_PROXY") {
        browser.storage.local.get("proxyConfig").then((data) => {
            if (data.proxyConfig) setProxy(data.proxyConfig);
        });
    } else if (message.type === "CLEAR_PROXY") {
        clearProxy();
    }
});

// Khôi phục khi khởi động lại
browser.storage.local.get("proxyConfig").then((data) => {
    if (data.proxyConfig) setProxy(data.proxyConfig);
});