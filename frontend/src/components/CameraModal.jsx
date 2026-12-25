import { useEffect, useRef, useState } from 'react';
import { X, Camera, Video, Square } from 'lucide-react';

const CameraModal = ({ isOpen, mode = 'photo', onClose, onCapture }) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const discardRef = useRef(false);

  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');

  const stopStream = (discard = true) => {
    discardRef.current = discard;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
    setSeconds(0);
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setError('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Camera is not supported in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: mode === 'video',
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError(
          err?.name === 'NotAllowedError'
            ? 'Camera permission denied. Please allow camera access in your browser.'
            : 'Could not open camera. Make sure a camera is connected and not in use.'
        );
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleSnapPhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        stopStream();
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.9
    );
  };

  const handleStartRecording = () => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';

    const recorder = mimeType
      ? new MediaRecorder(streamRef.current, { mimeType })
      : new MediaRecorder(streamRef.current);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      if (discardRef.current) {
        chunksRef.current = [];
        return;
      }
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const file = new File([blob], `video-${Date.now()}.webm`, { type: 'video/webm' });
      stopStream(true);
      onCapture(file);
      onClose();
    };

    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
    setSeconds(0);
    timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };

  const handleStopRecording = () => {
    discardRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        stopStream();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#131921] text-white rounded-2xl border border-[#febd69]/40 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-[#232f3e] border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            {mode === 'video' ? (
              <Video className="h-4 w-4 text-[#febd69]" />
            ) : (
              <Camera className="h-4 w-4 text-[#febd69]" />
            )}
            {mode === 'video' ? 'Record Review Video' : 'Take Review Photo'}
          </h3>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close camera"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {error ? (
            <div className="py-12 px-4 text-center text-sm text-rose-300 bg-rose-950/40 rounded-xl border border-rose-500/40">
              {error}
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {recording && (
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-600 text-white text-xs font-bold">
                  <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                  REC {formatTimer(seconds)}
                </div>
              )}
            </div>
          )}

          {!error && (
            <div className="flex items-center justify-center gap-3">
              {mode === 'photo' ? (
                <button
                  type="button"
                  onClick={handleSnapPhoto}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-sm font-bold shadow-md"
                >
                  <Camera className="h-4 w-4" />
                  Capture Photo
                </button>
              ) : !recording ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-md"
                >
                  <Video className="h-4 w-4" />
                  Start Recording
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-sm font-bold shadow-md"
                >
                  <Square className="h-4 w-4 fill-current" />
                  Stop &amp; Attach Video
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CameraModal;
