const express = require("express");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

const {
  registerAdmin,
  loginAdmin,
} = require("../controllers/authController");

router.post("/register", registerAdmin);

router.post("/login", loginAdmin);

router.get("/profile", protect, (req, res) => {
  res.json({
    message: "Protected profile route accessed",
    admin: req.admin,
  });
});

module.exports = router;