const Student = require("../models/Student");

const addStudent = async (req, res) => {
  try {
    const { name, stud_roll, department } =
      req.body;

    const existingStudent =
      await Student.findOne({ stud_roll });

    if (existingStudent) {
      return res.status(400).json({
        message: "Student already exists",
      });
    }

    const student = await Student.create({
      name,
      stud_roll,
      department,
    });

    res.status(201).json({
      message: "Student added successfully",
      student,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
};

const getStudents = async (req, res) => {
  try {
    const students = await Student.find();

    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const deleteStudent = async (req, res) => {
  try {
    await Student.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Student deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const uploadStudentPhoto = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    student.photo = req.file.path;

    await student.save();

    res.status(200).json({
      message: "Photo uploaded successfully",
      photo: student.photo, 
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
const saveDescriptor = async (req, res) => {
  try {
    const { descriptor } = req.body;

    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    student.faceDescriptor = descriptor;

    await student.save();

    res.status(200).json({
      message: "Descriptor saved successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
module.exports = {
  addStudent,
  getStudents,
  deleteStudent,
  uploadStudentPhoto,
  saveDescriptor,
};
