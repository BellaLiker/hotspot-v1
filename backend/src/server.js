require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);

const db = require("./config/db");
const accounts = require("./services/accounts");

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.startsWith("type-a-long")) {
    throw new Error("Set your own SESSION_SECRET in .env");
}

const app = express();

// Middleware
app.use(helmet());
app.use(express.json({ limit: "20kb" }));
app.use(session({
    secret: process.env.SESSION_SECRET,
    store: new MySQLStore({}, db.promise()),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", maxAge: 8 * 60 * 60 * 1000 }
}));

// Routes
app.get("/", (req, res) => res.json({ message: "API is running!" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api", require("./routes/api"));

// Errors: show our messages, hide internal details
app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ message: err.status ? err.message : "Server error" });
});

// Check expired packages at start, then every 10 minutes
const runExpire = () => accounts.expire().catch((err) => console.error("Expire:", err.message));
runExpire();
setInterval(runExpire, 10 * 60 * 1000);

const PORT = process.env.PORT || 5000;

// This computer only
app.listen(PORT, "127.0.0.1", () => {
    console.log(`Server running on port ${PORT}`);
});
