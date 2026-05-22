const express = require("express");
const uploads = require("../middleware/uploadMiddleware");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  addStudent,
  getStudents,
  deleteStudent,
  uploadStudentPhoto,
  saveDescriptor,
} = require("../controllers/studentController");

router.post("/add", protect, addStudent);

router.get("/", protect, getStudents);

router.delete("/:id", protect, deleteStudent);

router.post(
  "/descriptor/:id",
  protect,
  saveDescriptor
);

router.post(
  "/uploads/:id",
  protect,
  uploads.single("photo"),
  uploadStudentPhoto
);

module.exports = router;