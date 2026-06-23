import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import * as faceapi from "face-api.js";
import api from "../lib/api";

const MODEL_URL = "/models";

const RegisterFace = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const webcamRef = useRef(null);
  const intervalRef = useRef(null);

  const [student, setStudent] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [status, setStatus] = useState("Load the camera and look straight ahead.");
  const [saved, setSaved] = useState(false);

  // Load the face-api models once and look up the student's name.
  useEffect(() => {
    const init = async () => {
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
      setModelsLoaded(true);

      const { data } = await api.get("/students");
      setStudent(data.find((s) => s._id === id) || null);
    };
    init();

    // Stop the camera if the user navigates away mid-capture. We intentionally
    // read the live ref here: the webcam only mounts after capture starts, so we
    // need its current stream at unmount time, not the (null) value from setup.
    return () => {
      clearInterval(intervalRef.current);
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const stream = webcamRef.current?.video?.srcObject;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [id]);

  const startCamera = () => {
    setCameraOn(true);
    setSaved(false);
    setStatus("Detecting your face...");

    intervalRef.current = setInterval(captureFace, 1500);
  };

  const stopCamera = () => {
    clearInterval(intervalRef.current);
    setCameraOn(false);

    const stream = webcamRef.current?.video?.srcObject;
    stream?.getTracks().forEach((track) => track.stop());
  };

  // Grab one frame, compute the face descriptor and save it to the student.
  const captureFace = async () => {
    const video = webcamRef.current?.video;
    if (!video || video.readyState !== 4) return;

    const detection = await faceapi
      .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      setStatus("No face detected — move closer to the camera.");
      return;
    }

    clearInterval(intervalRef.current);

    try {
      await api.post(`/students/descriptor/${id}`, {
        descriptor: Array.from(detection.descriptor),
      });
      setSaved(true);
      setStatus("Face registered successfully!");
      stopCamera();
      setTimeout(() => navigate("/students"), 1500);
    } catch (error) {
      setStatus(error.response?.data?.message || "Failed to save face.");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Register Face</h1>
          <p className="page-subtitle">
            {student ? `${student.name} · ${student.stud_roll}` : "Capture a face for recognition"}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate("/students")}>
          ← Back
        </button>
      </div>

      <div className="card" style={{ maxWidth: 640, margin: "0 auto", textAlign: "center" }}>
        {!modelsLoaded ? (
          <div className="loading-screen" style={{ minHeight: 200 }}>
            <div className="spinner" />
            <p>Loading face models...</p>
          </div>
        ) : (
          <>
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

            <p
              style={{
                margin: "1.25rem 0",
                fontWeight: 600,
                color: saved ? "var(--present)" : "var(--text-muted)",
              }}
            >
              {status}
            </p>

            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
              {!cameraOn ? (
                <button className="btn btn-primary" onClick={startCamera}>
                  Start Camera
                </button>
              ) : (
                <button className="btn btn-danger" onClick={stopCamera}>
                  Stop Camera
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default RegisterFace;
