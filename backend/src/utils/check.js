// Small input checks. A wrong value gives "400 Bad Request"
const fail = (status, message) => Object.assign(new Error(message), { status });

const text = (value, label, max = 100) => {
    const v = String(value ?? "").trim();
    if (!v || v.length > max) throw fail(400, `${label} is required (max ${max} characters)`);
    return v;
};

const int = (value, label, min = 1, max = 1000000) => {
    const v = Number(value);
    if (!Number.isInteger(v) || v < min || v > max) throw fail(400, `${label} must be a number from ${min} to ${max}`);
    return v;
};

const wifiName = (value) => {
    const v = String(value ?? "").trim();
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(v)) throw fail(400, "Wi-Fi username: 3-50 letters, numbers, . _ -");
    return v;
};

const wifiPassword = (value) => {
    const v = String(value ?? "");
    if (v.length < 6 || v.length > 63) throw fail(400, "Wi-Fi password: 6-63 characters");
    return v;
};

module.exports = { fail, text, int, wifiName, wifiPassword };
