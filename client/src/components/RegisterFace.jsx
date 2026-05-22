import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import Webcam from "react-webcam";

import * as faceapi from "face-api.js";

import axios from "axios";

import { useParams } from "react-router-dom";

const RegisterFace = () => {
  const { id } = useParams();

  const webcamRef = useRef(null);

  const [cameraOn, setCameraOn] =
    useState(false);

  const [descriptorSaved, setDescriptorSaved] =
    useState(false);

  const intervalRef = useRef(null);

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    const MODEL_URL = "/models";

    await faceapi.nets.tinyFaceDetector.loadFromUri(
      MODEL_URL
    );

    await faceapi.nets.faceLandmark68Net.loadFromUri(
      MODEL_URL
    );

    await faceapi.nets.faceRecognitionNet.loadFromUri(
      MODEL_URL
    );

    console.log("Models Loaded");
  };

  const startCamera = () => {
    setCameraOn(true);

    intervalRef.current = setInterval(
      async () => {
        if (
          webcamRef.current &&
          webcamRef.current.video &&
          webcamRef.current.video
            .readyState === 4
        ) {
          const video =
            webcamRef.current.video;

          if (
            video.videoWidth === 0 ||
            video.videoHeight === 0
          )
            return;

          const detections =
            await faceapi
              .detectAllFaces(
                video,
                new faceapi.TinyFaceDetectorOptions()
              )
              .withFaceLandmarks()
              .withFaceDescriptors();

          if (
            detections.length > 0 &&
            !descriptorSaved
          ) {
            const descriptor =
              Array.from(
                detections[0].descriptor
              );

            const token =
              localStorage.getItem(
                "token"
              );

            await axios.post(
              `http://localhost:5000/api/students/descriptor/${id}`,
              {
                descriptor,
              },
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            alert(
              "Face Registered Successfully"
            );

            setDescriptorSaved(true);

            stopCamera();
          }
        }
      },
      2000
    );
  };

  const stopCamera = () => {
    setCameraOn(false);

    clearInterval(intervalRef.current);

    const stream =
      webcamRef.current?.video?.srcObject;

    if (stream) {
      const tracks = stream.getTracks();

      tracks.forEach((track) =>
        track.stop()
      );
    }
  };

  return (
    <div style={styles.container}>
      <h1>Register Student Face</h1>

      {cameraOn && (
        <Webcam
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          width={500}
        />
      )}

      <div style={{ marginTop: "20px" }}>
        <button
          onClick={startCamera}
          style={styles.button}
        >
          Start Camera
        </button>

        <button
          onClick={stopCamera}
          style={styles.stopButton}
        >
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

export default RegisterFace;