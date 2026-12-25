const db = require("../config/db").promise();
const accounts = require("../services/accounts");
const mikrotik = require("../services/mikrotik");
const { fail, text, int, wifiName, wifiPassword } = require("../utils/check");

const done = (ok, message) => ({
    synced: ok,
    message: ok ? message : "Saved, but MikroTik is not updated. Check the router, then Sync or reset the password"
});

const load = async (req) => {
    const account = await accounts.getAccount(int(req.params.id, "Resident"));
    if (!account) throw fail(404, "Resident not found");
    return account;
};

const mustStay = (account) => {
    if (account.check_out) throw fail(409, "This resident has checked out");
};

exports.list = async (req, res) => {
    const [rows] = await db.query(
        `SELECT r.id, r.name, r.phone, r.check_in, r.check_out, rooms.room_no, residences.name AS residence,
                a.username, a.status, a.expires_at, a.sync_status, p.name AS package
         FROM residents r
         JOIN rooms ON rooms.id = r.room_id
         JOIN residences ON residences.id = rooms.residence_id
         JOIN hotspot_accounts a ON a.resident_id = r.id
         JOIN packages p ON p.id = a.package_id
         ORDER BY r.check_out IS NOT NULL, r.name`
    );
    res.json(rows);
};

// Check in: add the resident and the free Wi-Fi account together
exports.create = async (req, res) => {
    const body = req.body || {};
    const name = text(body.name, "Name");
    const phone = String(body.phone || "").trim().slice(0, 20) || null;
    const roomId = int(body.room_id, "Room");
    const username = wifiName(body.username);
    const password = wifiPassword(body.password);

    const [[free]] = await db.query("SELECT id FROM packages WHERE price = 0 ORDER BY id LIMIT 1");
    if (!free) throw fail(409, "Create a package with price 0 first");

    const conn = await db.getConnection();
    let residentId;
    try {
        await conn.beginTransaction();
        const [r] = await conn.query(
            "INSERT INTO residents (room_id, name, phone, check_in) VALUES (?, ?, ?, CURDATE())",
            [roomId, name, phone]
        );
        residentId = r.insertId;
        await conn.query(
            "INSERT INTO hotspot_accounts (resident_id, package_id, username) VALUES (?, ?, ?)",
            [residentId, free.id, username]
        );
        await conn.commit();
    } catch (err) {
        await conn.rollback();
        if (err.code === "ER_DUP_ENTRY") throw fail(409, "This Wi-Fi username already exists");
        if (err.code === "ER_NO_REFERENCED_ROW_2") throw fail(400, "Room not found");
        throw err;
    } finally {
        conn.release();
    }
    const ok = await accounts.push(await accounts.getAccount(residentId), password);
    res.status(201).json(done(ok, "Resident added"));
};

exports.resetPassword = async (req, res) => {
    const account = await load(req);
    mustStay(account);
    const ok = await accounts.push(account, wifiPassword(req.body?.password));
    res.json(done(ok, "Password changed"));
};

exports.setStatus = async (req, res) => {
    const account = await load(req);
    mustStay(account);
    const status = req.body?.status;
    if (!["active", "disabled"].includes(status)) throw fail(400, "Status must be active or disabled");
    await db.query("UPDATE hotspot_accounts SET status = ? WHERE id = ?", [status, account.id]);
    const ok = await accounts.push({ ...account, status });
    res.json(done(ok, status === "active" ? "Account enabled" : "Account disabled"));
};

// Check out: keep the history, stop the Wi-Fi
exports.checkOut = async (req, res) => {
    const account = await load(req);
    mustStay(account);
    await db.query("UPDATE residents SET check_out = CURDATE() WHERE id = ?", [account.resident_id]);
    await db.query("UPDATE hotspot_accounts SET status = 'disabled', expires_at = NULL WHERE id = ?", [account.id]);
    const ok = await accounts.push({ ...account, status: "disabled" });
    res.json(done(ok, "Checked out"));
};

// Payment: record the money, then upgrade the package
exports.pay = async (req, res) => {
    const account = await load(req);
    mustStay(account);
    const packageId = int(req.body?.package_id, "Package");
    const method = req.body?.method;
    if (!["cash", "khqr"].includes(method)) throw fail(400, "Method must be cash or khqr");

    const [[pkg]] = await db.query("SELECT * FROM packages WHERE id = ? AND price > 0", [packageId]);
    if (!pkg) throw fail(400, "Choose a paid package");

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        // The price comes from the database, not from the browser
        await conn.query(
            "INSERT INTO payments (resident_id, package_id, amount, method) VALUES (?, ?, ?, ?)",
            [account.resident_id, pkg.id, pkg.price, method]
        );
        // Same package paid early: add the days after the old expiry date
        await conn.query(
            `UPDATE hotspot_accounts SET
               expires_at = IF(package_id = ? AND expires_at > NOW(), expires_at, NOW()) + INTERVAL ? DAY,
               package_id = ?
             WHERE id = ?`,
            [pkg.id, pkg.duration_days, pkg.id, account.id]
        );
        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
    const ok = await accounts.push({ ...account, package_id: pkg.id });
    res.json(done(ok, "Payment saved"));
};

exports.sync = async (req, res) => {
    let routerUsers;
    try {
        routerUsers = await mikrotik.users();
    } catch (err) {
        console.error("MikroTik:", err.message);
        throw fail(502, "Cannot connect to MikroTik");
    }
    const [rows] = await db.query("SELECT * FROM hotspot_accounts");
    const needPassword = [];
    let synced = 0;
    for (const account of rows) {
        if (await accounts.push(account)) synced++;
        else needPassword.push(account.username);
    }
    const known = new Set(rows.map((a) => a.username));
    const onlyOnRouter = routerUsers
        .map((u) => u.name)
        .filter((n) => n && !known.has(n) && n !== "default-trial");
    res.json({ synced, failed: needPassword, onlyOnRouter });
};
