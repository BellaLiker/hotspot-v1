const db = require("../config/db").promise();
const mikrotik = require("../services/mikrotik");
const { fail } = require("../utils/check");

exports.summary = async (req, res) => {
    const [[totals]] = await db.query(
        `SELECT
          (SELECT COUNT(*) FROM residents WHERE check_out IS NULL) AS residents,
          (SELECT COUNT(*) FROM rooms) AS rooms,
          (SELECT COUNT(*) FROM hotspot_accounts WHERE status = 'active') AS activeAccounts,
          (SELECT COUNT(*) FROM hotspot_accounts WHERE sync_status = 'pending') AS pending,
          (SELECT COUNT(*) FROM hotspot_accounts WHERE expires_at < NOW() + INTERVAL 7 DAY) AS expiringSoon,
          (SELECT COALESCE(SUM(amount), 0) FROM payments
             WHERE paid_at >= DATE_FORMAT(NOW(), '%Y-%m-01')) AS incomeThisMonth`
    );
    let router = { online: false };
    try {
        const r = await mikrotik.resource();
        router = {
            online: true,
            board: r["board-name"],
            version: r.version,
            freeMemoryMB: Math.round(Number(r["free-memory"]) / 1048576),
            sessions: (await mikrotik.active()).length
        };
    } catch (err) {
        console.error("MikroTik:", err.message);
    }
    res.json({ ...totals, router });
};

exports.online = async (req, res) => {
    try {
        res.json(await mikrotik.active());
    } catch (err) {
        console.error("MikroTik:", err.message);
        throw fail(502, "Cannot connect to MikroTik");
    }
};

exports.disconnect = async (req, res) => {
    if (!/^\*[0-9A-F]+$/i.test(req.params.id)) throw fail(400, "Bad id");
    await mikrotik.disconnect(req.params.id);
    res.json({ message: "Disconnected" });
};

exports.payments = async (req, res) => {
    const [rows] = await db.query(
        `SELECT p.id, r.name AS resident, k.name AS package, p.amount, p.method, p.paid_at
         FROM payments p
         JOIN residents r ON r.id = p.resident_id
         JOIN packages k ON k.id = p.package_id
         ORDER BY p.id DESC LIMIT 500`
    );
    res.json(rows);
};
