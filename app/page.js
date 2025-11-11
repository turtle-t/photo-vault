"use client";
import { useState, useRef, useEffect } from "react";

export default function HomePage() {
  const [tab, setTab] = useState("photo"); // 'photo' or 'video'
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [chunks, setChunks] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [accessCode, setAccessCode] = useState(null);
  const [timer, setTimer] = useState(0);
  const [emoji, setEmoji] = useState("✨");
  const [emojiPosition, setEmojiPosition] = useState({ x: 50, y: 50 });
  const [isDragging, setIsDragging] = useState(false);

  // Emoji options
  const emojiOptions = ["✨", "🌸", "💖", "🦄", "🌟", "🎀", "💫", "🩷", "💕", "🌺"];

  // start webcam
  useEffect(() => {
    (async () => {
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 1280, height: 720 }, 
        audio: tab === "video" 
      });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        videoRef.current.play();
      }
    })();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [tab]);

  // Handle emoji drag - improved for easier movement
  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setEmojiPosition({ 
      x: Math.max(5, Math.min(95, x)), 
      y: Math.max(5, Math.min(95, y)) 
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // handle timer before capture
  const startTimer = () => {
    setTimer(5);
    const interval = setInterval(() => {
      setTimer((t) => {
        if (t <= 1) {
          clearInterval(interval);
          capturePhoto();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  // capture photo
  const capturePhoto = async () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    
    ctx.drawImage(video, 0, 0);
    
    // Add emoji at dragged position
    const emojiX = (emojiPosition.x / 100) * canvas.width;
    const emojiY = (emojiPosition.y / 100) * canvas.height;
    
    ctx.font = "bold 80px Arial";
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.strokeStyle = "rgba(236, 72, 153, 0.8)";
    ctx.lineWidth = 3;
    ctx.strokeText(emoji, emojiX, emojiY);
    ctx.fillText(emoji, emojiX, emojiY);

    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.95));
    await uploadFile(blob, "photo");
  };

  // record video
  const startRecording = () => {
    setChunks([]);
    const rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    rec.ondataavailable = (e) => e.data.size > 0 && setChunks((prev) => [...prev, e.data]);
    rec.onstop = async () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      await uploadFile(blob, "video");
      setRecording(false);
    };
    rec.start();
    setRecording(true);
    window._recorder = rec;
  };

  const stopRecording = () => {
    if (window._recorder) window._recorder.stop();
  };

  // upload
  const uploadFile = async (blob, type) => {
    setUploading(true);
    const form = new FormData();
    form.append("file", blob, type === "photo" ? "photo.jpg" : "video.webm");
    form.append("type", type);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (res.ok) setAccessCode(data.code);
      else alert(data.error);
    } catch (error) {
      alert("Upload failed: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 py-4 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-rose-400 bg-clip-text text-transparent mb-2">
            🌸 Pink Studio
          </h1>
          <p className="text-pink-600 text-sm">Drag emoji anywhere on photo!</p>
          
          {/* Telegram Bot Link */}
          <div className="mt-2 bg-pink-100 rounded-lg p-3 inline-block">
            <p className="text-pink-700 text-sm font-semibold">
              Get your photos on Telegram:{" "}
              <a 
                href="https://t.me/turtle1_cam_bot" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-600 underline font-mono"
              >
                @turtle1_cam_bot
              </a>
            </p>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-lg p-4 border border-pink-100">
          
          {/* Tabs */}
          <div className="flex space-x-2 mb-4 bg-pink-50 rounded-xl p-1">
            <button
              onClick={() => setTab("photo")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 text-sm ${
                tab === "photo" 
                  ? "bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-md" 
                  : "text-pink-500 hover:bg-pink-100"
              }`}
            >
              📸 Photo
            </button>
            <button
              onClick={() => setTab("video")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 text-sm ${
                tab === "video" 
                  ? "bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-md" 
                  : "text-pink-500 hover:bg-pink-100"
              }`}
            >
              🎥 Video
            </button>
          </div>

          {/* Video Preview with Draggable Emoji */}
          <div 
            className="relative mb-4 rounded-xl overflow-hidden shadow-md bg-gray-100 cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <video 
              ref={videoRef} 
              className="w-full rounded-xl"
              style={{
                height: "250px",
                objectFit: "cover"
              }}
            ></video>
            
            {/* Draggable Emoji - Larger and easier to grab */}
            <div 
              className={`absolute text-5xl cursor-move select-none transition-transform ${
                isDragging ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                left: `${emojiPosition.x}%`,
                top: `${emojiPosition.y}%`,
                transform: 'translate(-50%, -50%)',
                textShadow: '2px 2px 8px rgba(0,0,0,0.7)',
                filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.8))'
              }}
              onMouseDown={handleMouseDown}
            >
              {emoji}
            </div>
            
            {/* Timer Overlay */}
            {timer > 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-xl">
                <div className="text-white text-4xl font-bold animate-pulse">
                  {timer}
                </div>
              </div>
            )}

            {/* Recording Indicator */}
            {recording && (
              <div className="absolute top-2 right-2 flex items-center space-x-1 bg-red-500 text-white px-2 py-1 rounded-full animate-pulse text-xs">
                <div className="w-2 h-2 bg-white rounded-full"></div>
                <span className="font-semibold">REC</span>
              </div>
            )}

            {/* Drag Instruction */}
            {!isDragging && (
              <div className="absolute bottom-2 left-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs">
                👆 Drag emoji to move
              </div>
            )}
          </div>

          <canvas ref={canvasRef} style={{ display: "none" }}></canvas>

          {/* Controls Section */}
          <div className="space-y-3">
            {/* Photo Controls */}
            {tab === "photo" && (
              <>
                {/* Emoji Selector */}
                <div className="bg-pink-50 rounded-xl p-3">
                  <h3 className="font-semibold text-pink-700 mb-2 text-center text-sm">Choose Your Emoji ✨</h3>
                  <div className="flex flex-wrap justify-center gap-2">
                    {emojiOptions.map((emj) => (
                      <button
                        key={emj}
                        onClick={() => setEmoji(emj)}
                        className={`text-2xl p-2 rounded-lg transition-all duration-200 ${
                          emoji === emj 
                            ? "bg-pink-400 text-white scale-110 shadow-md" 
                            : "bg-white hover:bg-pink-100 hover:scale-105 border border-pink-200"
                        }`}
                      >
                        {emj}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Capture Button */}
                <div className="text-center pt-1">
                  <button
                    onClick={startTimer}
                    disabled={uploading || timer > 0}
                    className="bg-gradient-to-r from-pink-400 to-rose-400 hover:from-pink-500 hover:to-rose-500 text-white font-bold py-3 px-8 rounded-xl text-base shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:transform-none w-full max-w-xs"
                  >
                    {timer > 0 ? `Getting ready... ${timer}` : "📸 Capture Photo (5s)"}
                  </button>
                </div>
              </>
            )}

            {/* Video Controls */}
            {tab === "video" && (
              <div className="text-center space-y-3">
                <div className="bg-pink-50 rounded-xl p-3">
                  <h3 className="font-semibold text-pink-700 mb-1 text-sm">Video Recording</h3>
                  <p className="text-pink-600 text-xs">Record your special moments</p>
                </div>
                
                {!recording ? (
                  <button
                    onClick={startRecording}
                    className="bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white font-bold py-3 px-8 rounded-xl text-base shadow-lg transition-all duration-300 transform hover:scale-105 w-full max-w-xs"
                  >
                    🎬 Start Recording
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold py-3 px-8 rounded-xl text-base shadow-lg transition-all duration-300 transform hover:scale-105 animate-pulse w-full max-w-xs"
                  >
                    ⏹️ Stop & Save
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Uploading Indicator */}
          {uploading && (
            <div className="text-center mt-3">
              <div className="inline-flex items-center space-x-2 bg-pink-100 text-pink-700 px-4 py-2 rounded-full text-sm">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-pink-400 border-t-transparent"></div>
                <span className="font-semibold">Uploading your media...</span>
              </div>
            </div>
          )}

          {/* Access Code Display - Fixed visibility */}
          {accessCode && (
            <div className="mt-4 text-center">
              <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-xl p-4 shadow-lg border-2 border-white">
                <h3 className="text-lg font-bold mb-2 drop-shadow-md">✨ Your Access Code ✨</h3>
                <div className="text-2xl font-mono font-bold bg-white bg-opacity-20 rounded-lg py-3 px-4 inline-block border-2 border-white border-opacity-40 backdrop-blur-sm">
                  {accessCode}
                </div>
                <p className="mt-3 text-pink-100 text-sm drop-shadow-md">
                  Send <span className="font-mono bg-white bg-opacity-20 px-2 py-1 rounded">/get {accessCode}</span> to{" "}
                  <a 
                    href="https://t.me/turtle1_cam_bot" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-white underline font-semibold hover:text-blue-200"
                  >
                    @turtle1_cam_bot
                  </a>
                </p>
                <div className="mt-2">
                  <a 
                    href="https://t.me/turtle1_cam_bot" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-white text-pink-600 px-4 py-2 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
                  >
                    <span>📱</span>
                    Open Telegram Bot
                    <span>→</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer with Bot Instructions */}
        <div className="text-center mt-4 text-pink-500 text-xs">
          <div className="bg-pink-50 rounded-lg p-3 mb-2">
            <p className="font-semibold text-pink-700">How to get your photos:</p>
            <ol className="text-pink-600 text-left mt-1 space-y-1">
              <li>1. Take photo above and get your code</li>
              <li>2. Go to <a href="https://t.me/turtle1_cam_bot" target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">@turtle1_cam_bot</a> on Telegram</li>
              <li>3. Send <code className="bg-pink-100 px-1 rounded">/get YOUR_CODE</code></li>
              <li>4. Receive your photo instantly! 🎉</li>
            </ol>
          </div>
          <p>Click and drag emoji anywhere • Made with 💖</p>
        </div>
      </div>
    </div>
  );
}