const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  markAttendance,
  getAttendance,
  manualAttendance,
} = require("../controllers/attendanceController");

router.post("/mark", protect, markAttendance);
router.get("/", protect, getAttendance);    
router.post(
  "/manual",
  protect,
  manualAttendance,
);

module.exports = router;
