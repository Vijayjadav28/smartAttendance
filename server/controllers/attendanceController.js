const Attendance = require("../models/Attendance");

const markAttendance = async (req, res) => {
  try {
    const { studentId } = req.body;

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const alreadyMarked = await Attendance.findOne({
      student: studentId,

      date: {
        $gte: today,
      },
    });

    if (alreadyMarked) {
      return res.status(400).json({
        message: "Attendance already marked today",
      });
    }

    const attendance = await Attendance.create({
      student: studentId,
    });

    res.status(201).json({
      message: "Attendance marked successfully",

      attendance,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
const getAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find().populate("student");

    res.json(attendance);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  markAttendance,
  getAttendance,
};
