import { useRef, useState, useEffect } from 'react';
import './App.css';

function App() {
  const offerPC = useRef(null);
  const answerPC = useRef(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const remoteStreamRef = useRef(null);
  const [showRemoteVideo, setShowRemoteVideo] = useState(false);

  const wsRef = useRef(null);

  useEffect(() => {
    if (showRemoteVideo && remoteVideoRef.current && remoteStreamRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
  }, [showRemoteVideo]);

  const connectToRoom = async () => {
    if (wsRef.current) return;

    const ws = new WebSocket("ws://localhost:8080");
    wsRef.current = ws;

    ws.onmessage = async (event) => {
      const message = JSON.parse(event.data);

      if (message.type === "role-offer") {
        const pc = new RTCPeerConnection();
        offerPC.current = pc;

        pc.onicecandidate = e => {
          if (e.candidate) {
            ws.send(JSON.stringify({
              type: "ice-candidate",
              candidate: e.candidate,
              roomId: message.roomId
            }));
          }
        };

        pc.ontrack = (event) => {

          if (!remoteStreamRef.current) {
            remoteStreamRef.current = new MediaStream();
            setShowRemoteVideo(true);
          }

          remoteStreamRef.current.addTrack(event.track);
        };

        pc.onnegotiationneeded = async () => {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          ws.send(JSON.stringify({
            type: "create-offer",
            sdp: pc.localDescription,
            roomId: message.roomId
          }));
        };

        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        stream.getTracks().forEach(t => pc.addTrack(t, stream));

      } else if (message.type === "create-offer") {
        const pc = new RTCPeerConnection();
        answerPC.current = pc;

        pc.onicecandidate = e => {
          if (e.candidate) {
            ws.send(JSON.stringify({
              type: "ice-candidate",
              candidate: e.candidate,
              roomId: message.roomId
            }));
          }
        };

        pc.ontrack = (event) => {

          if (!remoteStreamRef.current) {
            remoteStreamRef.current = new MediaStream();
            setShowRemoteVideo(true);
          }

          remoteStreamRef.current.addTrack(event.track);
        };

        await pc.setRemoteDescription(message.sdp);

        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        stream.getTracks().forEach(t => pc.addTrack(t, stream));

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        ws.send(JSON.stringify({
          type: "create-answer",
          sdp: pc.localDescription,
          roomId: message.roomId
        }));

      } else if (message.type === "create-answer") {
        await offerPC.current.setRemoteDescription(message.sdp);

      } else if (message.type === "ice-candidate") {
        if (offerPC.current) {
          offerPC.current.addIceCandidate(message.candidate);
        } else if (answerPC.current) {
          answerPC.current.addIceCandidate(message.candidate);
        }
      }
    };

    ws.onopen = async () => {
      ws.send(JSON.stringify({ type: "join" }));

      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localVideoRef.current.srcObject = stream;
    };
  };

  return (
    <>
      <button onClick={connectToRoom}>Connect</button>

      <div style={{ display: "flex", gap: 20, marginTop: 20 }}>
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          style={{ width: 300, background: "black" }}
        />

        {showRemoteVideo && (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            style={{ width: 300, background: "black" }}
          />
        )}
      </div>
    </>
  );
}

export default App;
