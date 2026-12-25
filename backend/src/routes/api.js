// All routes here need a login
const router = require("express").Router();
const requireLogin = require("../middleware/requireLogin");
const residences = require("../controllers/residenceController");
const packages = require("../controllers/packageController");
const residents = require("../controllers/residentController");
const dashboard = require("../controllers/dashboardController");

router.use(requireLogin);

router.get("/residences", residences.list);
router.post("/residences", residences.create);
router.get("/rooms", residences.rooms);
router.post("/rooms", residences.createRoom);

router.get("/packages", packages.list);
router.post("/packages", packages.create);
router.put("/packages/:id", packages.update);

router.get("/residents", residents.list);
router.post("/residents", residents.create);
router.post("/residents/:id/password", residents.resetPassword);
router.post("/residents/:id/status", residents.setStatus);
router.post("/residents/:id/checkout", residents.checkOut);
router.post("/residents/:id/pay", residents.pay);
router.post("/sync", residents.sync);

router.get("/dashboard", dashboard.summary);
router.get("/online", dashboard.online);
router.delete("/online/:id", dashboard.disconnect);
router.get("/payments", dashboard.payments);

module.exports = router;
