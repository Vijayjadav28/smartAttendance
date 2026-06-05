import React, { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import * as faceapi from "face-api.js";
import axios from "axios";

const AttendanceRecognition = () => {
  const attendanceMarkedRef = useRef(false);
  const webcamRef = useRef(null);
  const [students, setStudents] = useState([]);
  const [cameraOn, setCameraOn] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [showDateSelector, setShowDateSelector] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSession, setSelectedSession] = useState("morning");
  const [attendanceType, setAttendanceType] = useState("mark"); // mark or view
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recognizedStudent, setRecognizedStudent] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [attendanceStats, setAttendanceStats] = useState({
    total: 0,
    present: 0,
    absent: 0,
    percentage: 0
  });
  const intervalRef = useRef(null);

  useEffect(() => {
    loadModels();
    fetchStudents();
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedDate && attendanceType === "view") {
      fetchTodayAttendance();
    }
  }, [selectedDate, attendanceType]);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem("token");
      const { data } = await axios.get("http://localhost:5000/api/students", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStudents(data);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchTodayAttendance = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const { data } = await axios.get(
        `http://localhost:5000/api/attendance/date/${selectedDate}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setTodayAttendance(data);
      
      // Calculate statistics
      const total = students.length;
      const present = data.length;
      const percentage = total > 0 ? (present / total) * 100 : 0;
      
      setAttendanceStats({
        total,
        present,
        absent: total - present,
        percentage: percentage.toFixed(2)
      });
    } catch (error) {
      console.error("Error fetching attendance:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadModels = async () => {
    try {
      const MODEL_URL = "/models";
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
      console.log("Models Loaded");
      setModelsLoaded(true);
    } catch (error) {
      console.error("Error loading models:", error);
    }
  };

  const handleStartAttendance = () => {
    setShowDateSelector(true);
  };

  const confirmStartAttendance = () => {
    setShowDateSelector(false);
    setAttendanceType("mark");
    startCamera();
  };

  const startCamera = () => {
    if (!modelsLoaded) {
      alert("Models are still loading. Please wait...");
      return;
    }
    
    attendanceMarkedRef.current = false;
    setCameraOn(true);
    setRecognizedStudent(null);
    
    setTimeout(() => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      intervalRef.current = setInterval(async () => {
        await detectFace();
      }, 2000);
    }, 1000);
  };

  const detectFace = async () => {
    if (!webcamRef.current || !webcamRef.current.video) return;

    const video = webcamRef.current.video;
    if (video.readyState !== 4 || video.videoWidth === 0 || video.videoHeight === 0) return;

    try {
      const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({
          inputSize: 512,
          scoreThreshold: 0.5
        }))
        .withFaceLandmarks()
        .withFaceDescriptors();

      if (!detections || detections.length === 0) return;

      const validDetections = detections.filter(detection => {
        return detection && 
               detection.detection && 
               detection.detection.box && 
               detection.descriptor &&
               !isNaN(detection.detection.box.x) &&
               !isNaN(detection.detection.box.y) &&
               !isNaN(detection.detection.box.width) &&
               !isNaN(detection.detection.box.height);
      });

      if (validDetections.length === 0) return;

      const liveDescriptor = validDetections[0].descriptor;
      let matchedStudent = null;
      let bestDistance = 0.6;

      for (const student of students) {
        if (student.faceDescriptor && student.faceDescriptor.length > 0) {
          try {
            const distance = faceapi.euclideanDistance(
              liveDescriptor,
              student.faceDescriptor
            );
            
            if (distance < bestDistance) {
              bestDistance = distance;
              matchedStudent = student;
            }
          } catch (error) {
            console.error(`Error comparing with student ${student.name}:`, error);
          }
        }
      }

      if (matchedStudent && !attendanceMarkedRef.current) {
        attendanceMarkedRef.current = true;
        setRecognizedStudent(matchedStudent);
        await markAttendance(matchedStudent);
      }
      
    } catch (error) {
      console.error("Face detection error:", error);
      if (error.message && error.message.includes("Box.constructor")) {
        console.log("Invalid box coordinates received - skipping frame");
      }
    }
  };

  const markAttendance = async (matchedStudent) => {
    try {
      const token = localStorage.getItem("token");
      
      const attendanceData = {
        studentId: matchedStudent._id,
        date: selectedDate,
        session: selectedSession,
        markedBy: "face-recognition"
      };

      const response = await axios.post(
        "http://localhost:5000/api/attendance/mark",
        attendanceData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      console.log("Attendance marked:", response.data);
      setShowSuccessModal(true);
      
      // Auto close modal after 3 seconds
      setTimeout(() => {
        setShowSuccessModal(false);
        stopCamera();
      }, 3000);
      
    } catch (error) {
      console.error("Error marking attendance:", error.response?.data || error.message);
      alert(`Error: ${error.response?.data?.message || "Failed to mark attendance"}`);
      attendanceMarkedRef.current = false;
    }
  };

  const stopCamera = () => {
    setCameraOn(false);
    setAttendanceType("mark");
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (webcamRef.current?.video?.srcObject) {
      const stream = webcamRef.current.video.srcObject;
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      webcamRef.current.video.srcObject = null;
    }
  };

  const handleViewAttendance = () => {
    setAttendanceType("view");
    fetchTodayAttendance();
  };

  const getSessionLabel = (session) => {
    switch(session) {
      case "morning": return "Morning (9:00 AM - 12:00 PM)";
      case "afternoon": return "Afternoon (1:00 PM - 4:00 PM)";
      case "full-day": return "Full Day";
      default: return session;
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.mainTitle}>🎓 Face Recognition Attendance System</h1>
      
      {!modelsLoaded && (
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
          <div style={styles.loading}>Loading AI Models...</div>
        </div>
      )}

      {/* Date Selector Modal */}
      {showDateSelector && modelsLoaded && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h2 style={styles.modalTitle}>Select Attendance Details</h2>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>📅 Date:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>⏰ Session:</label>
              <select
                value={selectedSession}
                onChange={(e) => setSelectedSession(e.target.value)}
                style={styles.select}
              >
                <option value="morning">Morning Session (9:00 AM - 12:00 PM)</option>
                <option value="afternoon">Afternoon Session (1:00 PM - 4:00 PM)</option>
                <option value="full-day">Full Day</option>
              </select>
            </div>

            <div style={styles.modalButtons}>
              <button onClick={confirmStartAttendance} style={styles.confirmButton}>
                Start Attendance
              </button>
              <button onClick={() => setShowDateSelector(false)} style={styles.cancelButton}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && recognizedStudent && (
        <div style={styles.successModalOverlay}>
          <div style={styles.successModal}>
            <div style={styles.successIcon}>✅</div>
            <h2 style={styles.successTitle}>Attendance Marked Successfully!</h2>
            <p style={styles.successText}>
              <strong>{recognizedStudent.name}</strong> has been marked present for<br/>
              {getSessionLabel(selectedSession)} on {new Date(selectedDate).toLocaleDateString()}
            </p>
            <div style={styles.successDetails}>
              <p>📚 Roll No: {recognizedStudent.stud_roll}</p>
              <p>🏫 Department: {recognizedStudent.department}</p>
            </div>
          </div>
        </div>
      )}

      {/* Camera View */}
      {cameraOn && (
        <div style={styles.cameraContainer}>
          <div style={styles.cameraHeader}>
            <h3>Marking Attendance for: {new Date(selectedDate).toLocaleDateString()}</h3>
            <p>Session: {getSessionLabel(selectedSession)}</p>
          </div>
          <Webcam 
            ref={webcamRef} 
            screenshotFormat="image/jpeg" 
            width={640}
            videoConstraints={{
              width: 640,
              height: 480,
              facingMode: "user"
            }}
            style={styles.webcam}
          />
          <p style={styles.cameraHint}>Looking into the camera for face recognition...</p>
        </div>
      )}

      {/* Control Buttons */}
      <div style={styles.buttonContainer}>
        {!cameraOn && attendanceType !== "view" && (
          <button 
            onClick={handleStartAttendance} 
            style={styles.primaryButton}
            disabled={!modelsLoaded}
          >
            🎥 Start Attendance
          </button>
        )}

        {!cameraOn && (
          <button 
            onClick={handleViewAttendance} 
            style={styles.secondaryButton}
          >
            📊 View Today's Attendance
          </button>
        )}

        {cameraOn && (
          <button onClick={stopCamera} style={styles.dangerButton}>
            ⏹️ Stop Camera
          </button>
        )}
      </div>

      {/* View Attendance Section */}
      {attendanceType === "view" && !cameraOn && (
        <div style={styles.attendanceView}>
          <div style={styles.attendanceHeader}>
            <h2>📋 Attendance for {new Date(selectedDate).toLocaleDateString()}</h2>
            <div style={styles.dateSelector}>
              <label>Select Date: </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={styles.dateInput}
              />
            </div>
          </div>

          {/* Statistics Cards */}
          <div style={styles.statsContainer}>
            <div style={styles.statCard}>
              <div style={styles.statIcon}>👨‍🎓</div>
              <div style={styles.statInfo}>
                <h3>Total Students</h3>
                <p>{attendanceStats.total}</p>
              </div>
            </div>
            <div style={{...styles.statCard, background: "#10b981"}}>
              <div style={styles.statIcon}>✅</div>
              <div style={styles.statInfo}>
                <h3>Present</h3>
                <p>{attendanceStats.present}</p>
              </div>
            </div>
            <div style={{...styles.statCard, background: "#ef4444"}}>
              <div style={styles.statIcon}>❌</div>
              <div style={styles.statInfo}>
                <h3>Absent</h3>
                <p>{attendanceStats.absent}</p>
              </div>
            </div>
            <div style={{...styles.statCard, background: "#3b82f6"}}>
              <div style={styles.statIcon}>📊</div>
              <div style={styles.statInfo}>
                <h3>Attendance %</h3>
                <p>{attendanceStats.percentage}%</p>
              </div>
            </div>
          </div>

          {/* Attendance Table */}
          {loading ? (
            <div style={styles.loadingSpinner}>Loading...</div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>S.No</th>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Roll No</th>
                    <th style={styles.th}>Department</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => {
                    const attendance = todayAttendance.find(a => a.studentId === student._id);
                    return (
                      <tr key={student._id}>
                        <td style={styles.td}>{index + 1}</td>
                        <td style={styles.td}>{student.name}</td>
                        <td style={styles.td}>{student.stud_roll}</td>
                        <td style={styles.td}>{student.department}</td>
                        <td style={styles.td}>
                          {attendance ? (
                            <span style={styles.presentBadge}>✓ Present</span>
                          ) : (
                            <span style={styles.absentBadge}>✗ Absent</span>
                          )}
                        </td>
                        <td style={styles.td}>
                          {attendance ? new Date(attendance.createdAt).toLocaleTimeString() : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: "30px",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    minHeight: "100vh",
  },
  mainTitle: {
    textAlign: "center",
    color: "white",
    marginBottom: "30px",
    fontSize: "32px",
  },
  loadingContainer: {
    textAlign: "center",
    padding: "40px",
  },
  spinner: {
    border: "4px solid #f3f3f3",
    borderTop: "4px solid #3498db",
    borderRadius: "50%",
    width: "40px",
    height: "40px",
    animation: "spin 1s linear infinite",
    margin: "0 auto 20px",
  },
  loading: {
    color: "white",
    marginTop: "10px",
    fontWeight: "bold",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.7)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modal: {
    background: "white",
    padding: "30px",
    borderRadius: "10px",
    width: "400px",
    maxWidth: "90%",
  },
  modalTitle: {
    marginBottom: "20px",
    textAlign: "center",
  },
  formGroup: {
    marginBottom: "20px",
  },
  label: {
    display: "block",
    marginBottom: "8px",
    fontWeight: "bold",
  },
  input: {
    width: "100%",
    padding: "10px",
    border: "1px solid #ddd",
    borderRadius: "5px",
    fontSize: "16px",
  },
  select: {
    width: "100%",
    padding: "10px",
    border: "1px solid #ddd",
    borderRadius: "5px",
    fontSize: "16px",
  },
  modalButtons: {
    display: "flex",
    gap: "10px",
    marginTop: "20px",
  },
  confirmButton: {
    flex: 1,
    padding: "10px",
    background: "#10b981",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  cancelButton: {
    flex: 1,
    padding: "10px",
    background: "#6b7280",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  successModalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.8)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1001,
  },
  successModal: {
    background: "white",
    padding: "40px",
    borderRadius: "10px",
    textAlign: "center",
    maxWidth: "500px",
  },
  successIcon: {
    fontSize: "64px",
    marginBottom: "20px",
  },
  successTitle: {
    color: "#10b981",
    marginBottom: "15px",
  },
  successText: {
    marginBottom: "20px",
    lineHeight: "1.6",
  },
  successDetails: {
    background: "#f3f4f6",
    padding: "15px",
    borderRadius: "5px",
    marginTop: "15px",
  },
  cameraContainer: {
    textAlign: "center",
    marginTop: "20px",
  },
  cameraHeader: {
    background: "white",
    padding: "15px",
    borderRadius: "10px",
    marginBottom: "15px",
  },
  webcam: {
    borderRadius: "10px",
    boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
  },
  cameraHint: {
    color: "white",
    marginTop: "10px",
    fontSize: "14px",
  },
  buttonContainer: {
    display: "flex",
    justifyContent: "center",
    gap: "15px",
    marginTop: "30px",
  },
  primaryButton: {
    padding: "12px 30px",
    background: "#10b981",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
    transition: "transform 0.2s",
  },
  secondaryButton: {
    padding: "12px 30px",
    background: "#3b82f6",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
  },
  dangerButton: {
    padding: "12px 30px",
    background: "#ef4444",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
  },
  attendanceView: {
    background: "white",
    borderRadius: "10px",
    padding: "20px",
    marginTop: "30px",
  },
  attendanceHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
    flexWrap: "wrap",
  },
  dateSelector: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  dateInput: {
    padding: "8px",
    border: "1px solid #ddd",
    borderRadius: "5px",
  },
  statsContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "15px",
    marginBottom: "30px",
  },
  statCard: {
    background: "#8b5cf6",
    color: "white",
    padding: "15px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    gap: "15px",
  },
  statIcon: {
    fontSize: "32px",
  },
  statInfo: {
    flex: 1,
  },
  tableWrapper: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    border: "1px solid #ddd",
    padding: "12px",
    background: "#1e293b",
    color: "white",
    textAlign: "center",
  },
  td: {
    border: "1px solid #ddd",
    padding: "10px",
    textAlign: "center",
  },
  presentBadge: {
    background: "#d1fae5",
    color: "#065f46",
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "12px",
    fontWeight: "bold",
  },
  absentBadge: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "12px",
    fontWeight: "bold",
  },
  loadingSpinner: {
    textAlign: "center",
    padding: "40px",
    fontSize: "18px",
  },
};

// Add keyframes for spinner
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

export default AttendanceRecognition;