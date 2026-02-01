console.log("🚀 content.js loaded!");

// -----------------------------
// DATE FORMAT CONVERSION
// -----------------------------
function convertDdMmYyyyToYyyyMmDd(dateStr) {
    // Input: "10/11/2025"
    // Output: "2025-11-10"
    if (!dateStr.includes("/")) return dateStr;
    const [d, m, y] = dateStr.split("/");
    return `${y}-${m}-${d}`;
}

// -----------------------------
// PART 1 — Extraction helper
// -----------------------------
function getValueByLabel(labelText) {
    console.log("🔍 Searching label:", labelText);

    const spans = [...document.querySelectorAll("span")];
    let labelSpan = spans.find(s => s.innerText.trim() === labelText);

    if (!labelSpan) {
        console.log("❌ Label not found:", labelText);
        return "";
    }

    let row = labelSpan.closest(".row");
    if (!row) {
        console.log("❌ Row not found:", labelText);
        return "";
    }

    let rightCol = row.children[1];
    if (!rightCol) {
        console.log("❌ Right column not found:", labelText);
        return "";
    }

    let valueSpan = rightCol.querySelector("span");
    if (!valueSpan) {
        console.log("❌ Value span missing:", labelText);
        return "";
    }

    console.log("🎯 Found value:", valueSpan.innerText.trim());
    return valueSpan.innerText.trim();
}

function getLinkByLabel(labelText) {
    console.log("🔍 Finding link for:", labelText);

    const spans = [...document.querySelectorAll("span")];
    let labelSpan = spans.find(s => s.innerText.trim() === labelText);

    if (!labelSpan) return "";

    let row = labelSpan.closest(".row");
    if (!row) return "";

    let rightCol = row.children[1];
    if (!rightCol) return "";

    let link = rightCol.querySelector("a");
    return link ? link.href : "";
}

function extractOrderInfo() {
    console.log("📦 Extracting order info...");

    // Order code
    let orderCode = "";
    document.querySelectorAll("h6").forEach(h => {
        if (h.innerText.includes("Chi tiết đơn hàng")) {
            let s = h.querySelector("span");
            if (s) orderCode = s.innerText.trim();
        }
    });

    console.log("🆔 orderCode =", orderCode);

    // Order date — convert to yyyy-mm-dd
    let dateFull = getValueByLabel("Ngày đặt");   // e.g. "10/11/2025 15:12"
    let orderDateRaw = dateFull.split(" ")[0];    // "10/11/2025"
    let orderDate = convertDdMmYyyyToYyyyMmDd(orderDateRaw);
    console.log("📅 orderDate =", orderDate);

    // Order value
    let rawValue = getValueByLabel("Tổng thanh toán"); // e.g. "119.700 VND"
    let orderValue = rawValue.replace(/\D/g, "");
    console.log("💰 orderValue =", orderValue);

    // Customer URL
    let customerUrl = getLinkByLabel("Người mua");
    console.log("👤 customerUrl =", customerUrl);

    // Proxy list
    let proxyRows = [...document.querySelectorAll("table tbody tr")];
    let proxyList = proxyRows
        .map(r => {
            let td = r.querySelector("td:nth-child(2)");
            return td ? td.innerText.trim() : "";
        })
        .filter(Boolean)
        .join("\n");

    console.log("🧩 proxyList:", proxyList);

    return {
        orderCode,
        orderDate,
        orderValue,
        customerUrl,
        proxyList
    };
}

// -----------------------------
// PART 2 — Auto-fill local form
// -----------------------------
function addDays(dateStr, days) {
    console.log("➕ Adding days:", days, "to:", dateStr);

    // dateStr is already yyyy-mm-dd
    let dt = new Date(dateStr);
    dt.setDate(dt.getDate() + days);

    let dd = String(dt.getDate()).padStart(2, "0");
    let mm = String(dt.getMonth() + 1).padStart(2, "0");
    let yyyy = dt.getFullYear();

    let result = `${yyyy}-${mm}-${dd}`; // return yyyy-mm-dd
    console.log("📅 New date:", result);
    return result;
}

function fillAddOrderPage(data) {
    console.log("📝 Auto-filling add_order page with:", data);

    document.querySelector("#id_order_code").value = data.orderCode;
    document.querySelector("#id_order_date").value = data.orderDate; // yyyy-mm-dd

    let expire = addDays(data.orderDate, 30);
    document.querySelector("#id_expire_date").value = expire; // yyyy-mm-dd

    document.querySelector("#id_customer_url").value = data.customerUrl;
    document.querySelector("#id_revenue").value = data.orderValue;
    document.querySelector("#id_proxies_raw_data").value = data.proxyList;

    console.log("✅ Form auto-filled successfully!");
}

// -----------------------------
// PART 3 — Listen to messages
// -----------------------------
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    console.log("📩 Incoming message:", msg);

    if (msg === "GET_ORDER_INFO") {
        let info = extractOrderInfo();
        if (!info.orderCode) {
            sendResponse(null);
        } else {
            sendResponse(info);
        }
    }

    if (msg.action === "FILL_ORDER" && msg.data) {
        fillAddOrderPage(msg.data);
        sendResponse({ filled: true });
    }
});
