const router = require("express").Router();
const bcrypt = require("bcrypt");
const db = require("../config/db");
const requireLogin = require("../middleware/requireLogin");

// Block guessing: 5 wrong passwords = wait 5 minutes
const failed = new Map();
const WAIT = 5 * 60 * 1000;

router.post("/login", async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== "string" || typeof password !== "string") {
        return res.status(400).json({ message: "Username and password are required" });
    }

    let record = failed.get(req.ip);
    if (record && Date.now() - record.time > WAIT) record = undefined;
    if (record && record.count >= 5) {
        return res.status(429).json({ message: "Too many attempts. Try again in 5 minutes" });
    }

    const [rows] = await db.promise().query("SELECT * FROM admins WHERE username = ?", [username]);
    const admin = rows[0];

    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
        failed.set(req.ip, { count: (record?.count || 0) + 1, time: Date.now() });
        return res.status(401).json({ message: "Wrong username or password" });
    }

    failed.delete(req.ip);
    req.session.regenerate((err) => {
        if (err) return res.status(500).json({ message: "Login failed" });
        req.session.admin = { id: admin.id, username: admin.username, role: admin.role };
        res.json(req.session.admin);
    });
});

router.get("/me", requireLogin, (req, res) => res.json(req.session.admin));

router.post("/change-password", requireLogin, async (req, res) => {
    const { oldPassword, newPassword } = req.body || {};
    if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) {
        return res.status(400).json({ message: "New password: 8-72 characters" });
    }
    const [[admin]] = await db.promise().query("SELECT * FROM admins WHERE id = ?", [req.session.admin.id]);
    if (!admin || !(await bcrypt.compare(String(oldPassword || ""), admin.password_hash))) {
        return res.status(400).json({ message: "Old password is wrong" });
    }
    await db.promise().query("UPDATE admins SET password_hash = ? WHERE id = ?", [await bcrypt.hash(newPassword, 12), admin.id]);
    res.json({ message: "Password changed" });
});

router.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ message: "Logged out" });
    });
});

module.exports = router;
