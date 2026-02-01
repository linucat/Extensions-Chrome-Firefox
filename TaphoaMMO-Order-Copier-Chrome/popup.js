document.getElementById("copyBtn").addEventListener("click", () => {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        chrome.tabs.sendMessage(tabs[0].id, "GET_ORDER_INFO", response => {
            if (!response) {
                document.getElementById("status").innerText = "❌ Not an order page!";
                return;
            }
            chrome.storage.local.set({ savedOrder: response }, () => {
                document.getElementById("status").innerText = "✅ Order copied!";
            });
        });
    });
});

document.getElementById("pasteBtn").addEventListener("click", () => {
    chrome.storage.local.get("savedOrder", data => {
        if (!data.savedOrder) {
            document.getElementById("status").innerText = "❌ No saved data!";
            return;
        }

        chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
            chrome.tabs.sendMessage(
                tabs[0].id,
                { action: "FILL_ORDER", data: data.savedOrder },
                response => {
                    if (response && response.filled) {
                        document.getElementById("status").innerText = "✅ Pasted successfully!";
                    } else {
                        document.getElementById("status").innerText = "❌ Not on add_order page!";
                    }
                }
            );
        });
    });
});
