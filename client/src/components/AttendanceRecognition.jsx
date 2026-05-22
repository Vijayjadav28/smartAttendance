import React, { useEffect, useRef, useState } from "react";

import Webcam from "react-webcam";

import * as faceapi from "face-api.js";

import axios from "axios";

const AttendanceRecognition = () => {
  const attendanceMarkedRef = useRef(false);

  const webcamRef = useRef(null);

  const [students, setStudents] = useState([]);

  const [cameraOn, setCameraOn] = useState(false);

  const intervalRef = useRef(null);

  useEffect(() => {
    loadModels();

    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem("token");

      const { data } = await axios.get("http://localhost:5000/api/students", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setStudents(data);
    } catch (error) {
      console.log(error);
    }
  };

  const loadModels = async () => {
    const MODEL_URL = "/models";

    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);

    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);

    await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);

    console.log("Models Loaded");
  };

  const startCamera = () => {
    attendanceMarkedRef.current = false; // Reset the ref
    setCameraOn(true);

    intervalRef.current = setInterval(async () => {
      if (
        webcamRef.current &&
        webcamRef.current.video &&
        webcamRef.current.video.readyState === 4
      ) {
        const video = webcamRef.current.video;

        if (video.videoWidth === 0 || video.videoHeight === 0) return;

        const detections = await faceapi
          .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks()
          .withFaceDescriptors();

        if (detections.length > 0) {
          const liveDescriptor = detections[0].descriptor;

          let matchedStudent = null;

          students.forEach((student) => {
            if (student.faceDescriptor && student.faceDescriptor.length > 0) {
              const distance = faceapi.euclideanDistance(
                liveDescriptor,
                student.faceDescriptor,
              );

              console.log(student.name, distance);

              if (distance < 0.5) {
                matchedStudent = student;
              }
            }
          });

          if (matchedStudent && !attendanceMarkedRef.current) {
            alert(`${matchedStudent.name} Recognized`);
            stopCamera();

            const token = localStorage.getItem("token");
            attendanceMarkedRef.current = true;

            try {
              const response = await axios.post(
                "http://localhost:5000/api/attendance/mark",
                {
                  studentId: matchedStudent._id,
                },
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                },
              );

              console.log("Attendance marked:", response.data);
              alert("Attendance Marked Successfully");
            } catch (error) {
              console.error(
                "Error marking attendance:",
                error.response?.data || error.message,
              );
              alert(
                `Error: ${error.response?.data?.message || "Failed to mark attendance"}`,
              );
              attendanceMarkedRef.current = false;
            }
            stopCamera();
          }
        }
      }
    }, 2000);
  };

  const stopCamera = () => {
    setCameraOn(false);

    clearInterval(intervalRef.current);

    const stream = webcamRef.current?.video?.srcObject;

    if (stream) {
      const tracks = stream.getTracks();

      tracks.forEach((track) => track.stop());
    }
  };

  return (
    <div style={styles.container}>
      <h1>Attendance Recognition</h1>

      {cameraOn && (
        <Webcam ref={webcamRef} screenshotFormat="image/jpeg" width={500} />
      )}

      <div style={{ marginTop: "20px" }}>
        <button onClick={startCamera} style={styles.button}>
          Start Attendance
        </button>

        <button onClick={stopCamera} style={styles.stopButton}>
          Stop Camera
        </button>
      </div>
    </div>
  );
};

const styles = {
  container: {
    textAlign: "center",
    paddingTop: "40px",
  },

  button: {
    padding: "10px 20px",
    marginRight: "10px",
    cursor: "pointer",
  },

  stopButton: {
    padding: "10px 20px",
    cursor: "pointer",
    background: "red",
    color: "white",
    border: "none",
  },
};

export default AttendanceRecognition;
