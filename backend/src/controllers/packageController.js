const db = require("../config/db").promise();
const accounts = require("../services/accounts");
const { fail, text, int } = require("../utils/check");

const read = (body = {}) => {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0 || price > 100000) throw fail(400, "Price is not valid");
    return {
        name: text(body.name, "Name", 50),
        download_mbps: int(body.download_mbps, "Download", 1, 10000),
        upload_mbps: int(body.upload_mbps, "Upload", 1, 10000),
        max_devices: int(body.max_devices, "Devices", 1, 50),
        idle_timeout_min: int(body.idle_timeout_min, "Idle timeout", 1, 1440),
        price,
        duration_days: price === 0 ? null : int(body.duration_days, "Days", 1, 3650)
    };
};

const save = async (sql, values) => {
    try {
        await db.query(sql, values);
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") throw fail(409, "This package name already exists");
        throw err;
    }
};

exports.list = async (req, res) => {
    const [rows] = await db.query("SELECT * FROM packages ORDER BY price, id");
    res.json(rows);
};

exports.create = async (req, res) => {
    await save("INSERT INTO packages SET ?", [read(req.body)]);
    res.status(201).json({ message: "Package added" });
};

exports.update = async (req, res) => {
    const id = int(req.params.id, "Package");
    await save("UPDATE packages SET ? WHERE id = ?", [read(req.body), id]);
    // Send the new limits to accounts that use this package
    const [rows] = await db.query("SELECT * FROM hotspot_accounts WHERE package_id = ?", [id]);
    let pending = 0;
    for (const a of rows) if (!(await accounts.push(a))) pending++;
    res.json({ message: pending ? `Saved. ${pending} account(s) are pending` : "Package saved" });
};
