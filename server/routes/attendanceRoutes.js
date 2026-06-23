const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  markAttendance,
  getAttendance,
  getAttendanceByDate,
  manualAttendance,
} = require("../controllers/attendanceController");

router.post("/mark", protect, markAttendance);
router.post("/manual", protect, manualAttendance);
router.get("/date/:date", protect, getAttendanceByDate);
router.get("/", protect, getAttendance);

module.exports = router;
