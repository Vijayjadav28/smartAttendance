const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },

    date: {
      type: Date,
      default: () => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
      },
    },

    status: {
      type: String,
      enum: ["Present", "Absent", "Leave"],
      default: "Present",
    },

    time: {
      type: Date,
      default: Date.now,
    },

    recognitionConfidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },

    notes: {
      type: String,
      default: "",
    },

    markedVia: {
      type: String,
      enum: ["face_recognition", "manual"],
      default: "face_recognition",
    },
  },
  {
    timestamps: true,
  },
);

// Index for faster queries
attendanceSchema.index({ student: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ "student._id": 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
