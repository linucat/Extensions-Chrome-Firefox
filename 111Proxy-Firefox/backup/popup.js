document.addEventListener("DOMContentLoaded", () => {
    const input = document.getElementById("proxyInput");
    const btnApply = document.getElementById("btnApply");
    const btnDisconnect = document.getElementById("btnDisconnect");
    const status = document.getElementById("status");

    // Load cài đặt cũ nếu có
    browser.storage.local.get("proxyConfig").then((data) => {
        if (data.proxyConfig) {
            input.value = data.proxyConfig.rawString || "";
        }
    });

    btnApply.addEventListener("click", () => {
        const rawString = input.value.trim();
        const parts = rawString.split(":");

        if (parts.length !== 4) {
            status.style.color = "red";
            status.textContent = "Sai định dạng! Phải là ip:port:user:pass";
            return;
        }

        const config = {
            host: parts[0],
            port: parseInt(parts[1]),
            username: parts[2],
            password: parts[3],
            rawString: rawString
        };

        // Lưu vào storage và gửi tin nhắn cập nhật
        browser.storage.local.set({ proxyConfig: config }).then(() => {
            browser.runtime.sendMessage({ type: "UPDATE_PROXY" });
            status.style.color = "green";
            status.textContent = "Đã bật Proxy thành công!";
        });
    });

    btnDisconnect.addEventListener("click", () => {
        browser.storage.local.remove("proxyConfig").then(() => {
            browser.runtime.sendMessage({ type: "CLEAR_PROXY" });
            status.style.color = "orange";
            status.textContent = "Đã tắt Proxy.";
            input.value = "";
        });
    });
});