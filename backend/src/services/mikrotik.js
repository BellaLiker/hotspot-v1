// Everything that talks to MikroTik is in this file
async function call(method, path, body) {
    const { MT_URL, MT_USER, MT_PASS } = process.env;
    const res = await fetch(`${MT_URL}/rest${path}`, {
        method,
        headers: {
            Authorization: "Basic " + Buffer.from(`${MT_USER}:${MT_PASS}`).toString("base64"),
            "Content-Type": "application/json"
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(8000)
    });
    const data = await res.text();
    if (!res.ok) throw new Error(`MikroTik ${res.status}: ${data}`);
    return data ? JSON.parse(data) : null;
}

const users = () => call("GET", "/ip/hotspot/user");
const findUser = async (name) => (await users()).find((u) => u.name === name);
const active = () => call("GET", "/ip/hotspot/active");
const resource = () => call("GET", "/system/resource");

// One package = one MikroTik user profile named pkg-<id>
async function saveProfile(pkg) {
    const name = `pkg-${pkg.id}`;
    const body = {
        name,
        "rate-limit": `${pkg.upload_mbps}M/${pkg.download_mbps}M`,
        "shared-users": String(pkg.max_devices),
        "idle-timeout": `${pkg.idle_timeout_min}m`
    };
    const old = (await call("GET", "/ip/hotspot/user/profile")).find((p) => p.name === name);
    if (old) await call("PATCH", `/ip/hotspot/user/profile/${old[".id"]}`, body);
    else await call("PUT", "/ip/hotspot/user/profile", body);
    return name;
}

// Disconnect every device of one account
async function kick(name) {
    for (const s of await active()) {
        if (s.user === name) await call("DELETE", `/ip/hotspot/active/${s[".id"]}`);
    }
}

const disconnect = (id) => call("DELETE", `/ip/hotspot/active/${id}`);
const addUser = (body) => call("PUT", "/ip/hotspot/user", body);
const updateUser = (id, body) => call("PATCH", `/ip/hotspot/user/${id}`, body);

module.exports = { users, findUser, active, resource, saveProfile, kick, disconnect, addUser, updateUser };
