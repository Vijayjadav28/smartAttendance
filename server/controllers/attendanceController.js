const Attendance = require("../models/Attendance");

// Returns the start (00:00) and end (next day 00:00) of a given day.
// Useful for finding "all attendance for a date" with a range query.
const getDayRange = (value) => {
  const start = value ? new Date(value) : new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
};

// Mark a single student present (used by the face recognition flow).
const markAttendance = async (req, res) => {
  try {
    const { studentId, date, recognitionConfidence } = req.body;

    const { start, end } = getDayRange(date);

    const alreadyMarked = await Attendance.findOne({
      student: studentId,
      date: { $gte: start, $lt: end },
    });

    if (alreadyMarked) {
      return res.status(400).json({
        message: "Attendance already marked for this day",
      });
    }

    const attendance = await Attendance.create({
      student: studentId,
      date: start,
      status: "Present",
      markedVia: "face_recognition",
      recognitionConfidence: recognitionConfidence || 0,
      createdBy: req.admin?.id,
    });

    res.status(201).json({
      message: "Attendance marked successfully",
      attendance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Return every attendance record, newest first (used by the records page).
const getAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find()
      .populate("student")
      .sort({ createdAt: -1 });

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Return the attendance for one specific day (used by the dashboard / live view).
const getAttendanceByDate = async (req, res) => {
  try {
    const { start, end } = getDayRange(req.params.date);

    const attendance = await Attendance.find({
      date: { $gte: start, $lt: end },
    }).populate("student");

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Save a list of {_id, status} records for today (used by the manual form).
const manualAttendance = async (req, res) => {
  try {
    const { students, date } = req.body;

    const { start } = getDayRange(date);

    for (const item of students) {
      await Attendance.findOneAndUpdate(
        { student: item._id, date: start },
        {
          student: item._id,
          date: start,
          status: item.status,
          markedVia: "manual",
          createdBy: req.admin?.id,
        },
        { upsert: true, new: true },
      );
    }

    res.json({ message: "Attendance submitted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  markAttendance,
  getAttendance,
  getAttendanceByDate,
  manualAttendance,
};
