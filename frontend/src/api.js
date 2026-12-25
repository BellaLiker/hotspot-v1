import { message } from "antd";

// One function for every request to the backend
export async function api(path, method = "GET", body) {
    const res = await fetch(`/api${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body && JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        if (res.status === 401 && !path.startsWith("/auth")) location.reload();
        throw new Error(data.message || "Cannot reach the server");
    }
    return data;
}

// Send a change and show the result
export async function send(path, method, body) {
    try {
        const data = await api(path, method, body);
        if (data.synced === false) message.warning(data.message, 6);
        else message.success(data.message || "Saved");
        return data;
    } catch (err) {
        message.error(err.message);
        return null;
    }
}
