const db = require("../config/db").promise();
const { fail, text, int } = require("../utils/check");

// A repeated name or number gives a clear message
const insert = async (sql, values) => {
    try {
        const [result] = await db.query(sql, values);
        return result.insertId;
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") throw fail(409, "This already exists");
        if (err.code === "ER_NO_REFERENCED_ROW_2") throw fail(400, "Residence not found");
        throw err;
    }
};

exports.list = async (req, res) => {
    const [rows] = await db.query("SELECT id, name FROM residences ORDER BY name");
    res.json(rows);
};

exports.create = async (req, res) => {
    const name = text(req.body?.name, "Name");
    res.status(201).json({ id: await insert("INSERT INTO residences (name) VALUES (?)", [name]), name });
};

exports.rooms = async (req, res) => {
    const [rows] = await db.query(
        `SELECT rooms.id, room_no, residence_id, residences.name AS residence,
                (SELECT COUNT(*) FROM residents WHERE room_id = rooms.id AND check_out IS NULL) AS people
         FROM rooms JOIN residences ON residences.id = residence_id
         ORDER BY residences.name, room_no`
    );
    res.json(rows);
};

exports.createRoom = async (req, res) => {
    const residenceId = int(req.body?.residence_id, "Residence");
    const roomNo = text(req.body?.room_no, "Room number", 20);
    const id = await insert("INSERT INTO rooms (residence_id, room_no) VALUES (?, ?)", [residenceId, roomNo]);
    res.status(201).json({ id });
};
