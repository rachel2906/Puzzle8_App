export const API = {
  config: "/api/config",
  health: "/api/health",
  solve: "/api/solve",
  compare: "/api/compare",
};

async function request(url, options = {}, timeoutMs = 60000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!data) throw new Error("Máy chủ trả về dữ liệu không hợp lệ.");
    return data;
  } catch (err) {
    if (err.name === "AbortError") throw new Error("Máy chủ phản hồi quá lâu. Vui lòng thử lại.");
    if (err instanceof TypeError) throw new Error("Không kết nối được tới Flask backend. Hãy kiểm tra server đang chạy và thiết bị cùng mạng.");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const getJSON = (url, timeoutMs) => request(url, { cache: "no-store" }, timeoutMs);

export const postJSON = (url, body, timeoutMs) =>
  request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, timeoutMs);
