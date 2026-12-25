require("dotenv").config();
const readline = require("readline/promises");
const bcrypt = require("bcrypt");
const db = require("../config/db");

(async () => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const username = (await rl.question("Username: ")).trim();
    const password = await rl.question("Password (8 or more characters): ");
    rl.close();

    if (!username || password.length < 8) {
        console.log("Username is empty or password is too short");
    } else {
        // Creates the admin, or resets the password if the username exists
        await db.promise().query(
            "INSERT INTO admins (username, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)",
            [username, await bcrypt.hash(password, 12)]
        );
        console.log("Admin saved:", username);
    }
    await db.promise().end();
})();
