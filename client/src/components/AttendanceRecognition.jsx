import { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import * as faceapi from "face-api.js";
import api from "../lib/api";
import StatusBadge from "./StatusBadge";

const MODEL_URL = "/models";
const MATCH_THRESHOLD = 0.55; // lower = stricter face match
const today = () => new Date().toISOString().split("T")[0];

const AttendanceRecognition = () => {
  const webcamRef = useRef(null);
  const intervalRef = useRef(null);
  const processedRef = useRef(new Set()); // student ids handled this session
  const studentsRef = useRef([]); // latest students, for use inside the loop

  const [students, setStudents] = useState([]);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [date, setDate] = useState(today());
  const [log, setLog] = useState([]); // { student, status, time }
  const [toast, setToast] = useState(null);

  // Load models + students once on mount.
  useEffect(() => {
    const init = async () => {
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
      setModelsLoaded(true);

      const { data } = await api.get("/students");
      setStudents(data);
    };
    init();

    // Stop the camera if the user leaves the page mid-session. We intentionally
    // read the live ref here: the webcam only mounts after the session starts, so
    // we need its current stream at unmount time, not the (null) value from setup.
    return () => {
      clearInterval(intervalRef.current);
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const stream = webcamRef.current?.video?.srcObject;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // Keep a ref of students so the recognition loop always sees the latest list.
  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  const showToast = (message, ok = true) => {
    setToast({ message, ok });
    setTimeout(() => setToast(null), 2500);
  };

  const startCamera = () => {
    processedRef.current = new Set();
    setLog([]);
    setCameraOn(true);
    intervalRef.current = setInterval(recognize, 1500);
  };

  const stopCamera = () => {
    clearInterval(intervalRef.current);
    setCameraOn(false);

    const stream = webcamRef.current?.video?.srcObject;
    stream?.getTracks().forEach((track) => track.stop());
  };

  // Find the registered student whose face is closest to the live one.
  const findMatch = (liveDescriptor) => {
    let best = null;
    let bestDistance = MATCH_THRESHOLD;

    for (const student of studentsRef.current) {
      if (!student.faceDescriptor?.length) continue;

      const distance = faceapi.euclideanDistance(
        liveDescriptor,
        student.faceDescriptor,
      );

      if (distance < bestDistance) {
        bestDistance = distance;
        best = { student, distance };
      }
    }
    return best;
  };

  // Run one detection pass and mark any newly recognised students present.
  const recognize = async () => {
    const video = webcamRef.current?.video;
    if (!video || video.readyState !== 4) return;

    const detections = await faceapi
      .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptors();

    for (const detection of detections) {
      const match = findMatch(detection.descriptor);
      if (!match) continue;

      const { student, distance } = match;
      if (processedRef.current.has(student._id)) continue;

      processedRef.current.add(student._id);
      await markPresent(student, distance);
    }
  };

  const markPresent = async (student, distance) => {
    try {
      await api.post("/attendance/mark", {
        studentId: student._id,
        date,
        recognitionConfidence: Math.max(0, 1 - distance),
      });
      addToLog(student, "Present");
      showToast(`${student.name} marked present`);
    } catch (error) {
      if (error.response?.status === 400) {
        // Already marked earlier today — still useful to show.
        addToLog(student, "Already marked");
      } else {
        processedRef.current.delete(student._id); // allow a retry
        showToast("Could not mark attendance", false);
      }
    }
  };

  const addToLog = (student, status) => {
    setLog((prev) => [
      { student, status, time: new Date().toLocaleTimeString() },
      ...prev,
    ]);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Take Attendance</h1>
          <p className="page-subtitle">Recognise faces and mark them present</p>
        </div>
      </div>

      {!modelsLoaded ? (
        <div className="loading-screen">
          <div className="spinner" />
          <p>Loading face recognition models...</p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)",
            gap: "1.5rem",
            alignItems: "start",
          }}
        >
          {/* Camera panel */}
          <div className="card">
            <div className="form-row" style={{ marginBottom: "1rem" }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Date</label>
                <input
                  className="input"
                  type="date"
                  value={date}
                  max={today()}
                  disabled={cameraOn}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                borderRadius: 12,
                overflow: "hidden",
                background: "#0f172a",
                minHeight: 360,
                display: "grid",
                placeItems: "center",
              }}
            >
              {cameraOn ? (
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  screenshotFormat="image/jpeg"
                  width={560}
                  videoConstraints={{ facingMode: "user" }}
                  style={{ display: "block", width: "100%" }}
                />
              ) : (
                <div style={{ color: "#94a3b8", padding: "2rem" }}>
                  📷 Camera is off
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "center", marginTop: "1.25rem" }}>
              {!cameraOn ? (
                <button className="btn btn-primary" onClick={startCamera}>
                  Start Recognition
                </button>
              ) : (
                <button className="btn btn-danger" onClick={stopCamera}>
                  Stop Recognition
                </button>
              )}
            </div>
          </div>

          {/* Session log */}
          <div className="table-card">
            <div className="table-card-header">
              Marked this session ({log.length})
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Status</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {log.length === 0 ? (
                    <tr>
                      <td colSpan="3">
                        <div className="empty-state">
                          <div className="empty-icon">👀</div>
                          Waiting for faces...
                        </div>
                      </td>
                    </tr>
                  ) : (
                    log.map((entry, i) => (
                      <tr key={`${entry.student._id}-${i}`}>
                        <td>
                          <strong>{entry.student.name}</strong>
                          <div style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                            {entry.student.stud_roll}
                          </div>
                        </td>
                        <td>
                          <StatusBadge
                            status={entry.status === "Present" ? "Present" : undefined}
                          />
                          {entry.status !== "Present" && (
                            <span className="badge badge-muted">Already</span>
                          )}
                        </td>
                        <td>{entry.time}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            background: toast.ok ? "var(--present)" : "var(--absent)",
            color: "#fff",
            padding: "0.85rem 1.25rem",
            borderRadius: 10,
            boxShadow: "var(--shadow-md)",
            fontWeight: 600,
            zIndex: 200,
          }}
        >
          {toast.ok ? "✅" : "⚠️"} {toast.message}
        </div>
      )}
    </>
  );
};

export default AttendanceRecognition;
