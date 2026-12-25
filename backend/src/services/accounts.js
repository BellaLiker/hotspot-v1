// Keeps MikroTik the same as MySQL (MySQL is the master)
const db = require("../config/db").promise();
const mikrotik = require("./mikrotik");

async function getAccount(residentId) {
    const [rows] = await db.query(
        `SELECT a.*, r.check_out FROM hotspot_accounts a
         JOIN residents r ON r.id = a.resident_id WHERE a.resident_id = ?`,
        [residentId]
    );
    return rows[0];
}

// Send one account to the router. Returns true when the router is up to date.
// password is only given for a new account or a password reset
async function push(account, password) {
    let ok = false;
    try {
        const [[pkg]] = await db.query("SELECT * FROM packages WHERE id = ?", [account.package_id]);
        const profile = await mikrotik.saveProfile(pkg);
        const body = { profile, disabled: account.status === "disabled" ? "true" : "false" };
        if (password) body.password = password;

        const user = await mikrotik.findUser(account.username);
        if (user && user.comment !== `resident-${account.resident_id}`) {
            throw new Error("This username already exists on MikroTik");
        }
        if (user) {
            await mikrotik.updateUser(user[".id"], body);
            ok = true;
        } else if (password) {
            await mikrotik.addUser({ ...body, name: account.username, comment: `resident-${account.resident_id}` });
            ok = true;
        }
        if (ok) await mikrotik.kick(account.username); // log in again with the new rules
    } catch (err) {
        ok = false;
        console.error("MikroTik:", err.message);
    }
    await db.query("UPDATE hotspot_accounts SET sync_status = ? WHERE id = ?", [ok ? "synced" : "pending", account.id]);
    return ok;
}

// Paid package finished: go back to the Free package (price 0)
async function expire() {
    const [[free]] = await db.query("SELECT id FROM packages WHERE price = 0 ORDER BY id LIMIT 1");
    if (!free) return;
    const [rows] = await db.query("SELECT * FROM hotspot_accounts WHERE expires_at <= NOW()");
    for (const account of rows) {
        await db.query("UPDATE hotspot_accounts SET package_id = ?, expires_at = NULL WHERE id = ?", [free.id, account.id]);
        await push({ ...account, package_id: free.id });
    }
}

module.exports = { getAccount, push, expire };
