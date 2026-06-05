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
    const attendance = await Attendance.find()
      .populate("student")
      .sort({ createdAt: -1 });

    res.json(attendance);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
const manualAttendance = async (req, res) => {
  try {
    const { students } = req.body;

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    for (const item of students) {
      const alreadyMarked = await Attendance.findOne({
        student: item._id,

        date: {
          $gte: today,
        },
      });

      if (alreadyMarked) {
        alreadyMarked.status = item.status;
        await alreadyMarked.save();
      } else {
        await Attendance.create({
          student: item._id,

          status: item.status,

          date: new Date(),
        });
      }
    }

    res.json({
      message: "Attendance submitted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
module.exports = {
  markAttendance,
  getAttendance,
  manualAttendance,
};
