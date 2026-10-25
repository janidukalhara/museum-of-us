import { useEffect, useRef, useState } from "react";
import { Mic, Square, Download } from "lucide-react";
import { saveVoice } from "../storage";
export default function VoiceRecorder({
  url,
  mime,
  onSave,
  onQuiet,
}: {
  url: string;
  mime: string;
  onSave: (b: Blob) => void;
  onQuiet: () => void;
}) {
  const [recording, setRecording] = useState(false),
    [seconds, setSeconds] = useState(0),
    [message, setMessage] = useState(""),
    recorder = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null);
  useEffect(
    () => () => stream.current?.getTracks().forEach((t) => t.stop()),
    [],
  );
  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);
  const keep = async (b: Blob) => {
    onSave(b);
    try {
      await saveVoice(b);
      setMessage("Saved on this browser. Download a copy to keep or share.");
    } catch {
      setMessage("Your recording is ready. Download it to keep it.");
    }
  };
  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    setRecording(false);
  };
  const start = async () => {
    onQuiet();
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw new Error();
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(
        (t) => MediaRecorder.isTypeSupported(t),
      );
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined),
        chunks: BlobPart[] = [];
      recorder.current = r;
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => keep(new Blob(chunks, { type: r.mimeType }));
      r.onerror = () => {
        stop();
        setMessage("Recording stopped. Try again or upload an audio file.");
      };
      r.start();
      setSeconds(0);
      setRecording(true);
    } catch {
      setMessage(
        "Microphone access is unavailable. Allow it in your browser or upload a voice note.",
      );
    }
  };
  return (
    <section className="voice-recorder">
      <Mic size={28} />
      <h2>In my own voice.</h2>
      <p>
        A little message for the cinema finale. Your recording stays on this
        browser. Download it to keep a copy; the project guide explains how to
        include it for her.
      </p>
      <div className="record-actions">
        <button className="gold-button" onClick={recording ? stop : start}>
          {recording ? <Square size={16} /> : <Mic size={16} />}{" "}
          {recording ? `Stop recording · ${seconds}s` : "Record a message"}
        </button>
        <label className="outline-button">
          Upload audio
          <input
            type="file"
            accept="audio/*"
            disabled={recording}
            onChange={(e) => {
              const b = e.target.files?.[0];
              if (b?.type.startsWith("audio/")) keep(b);
              else if (b) setMessage("Please choose an audio file.");
            }}
          />
        </label>
      </div>
      {recording && <span className="recording-indicator">● Recording</span>}
      {url && (
        <>
          <audio src={url} controls onPlay={onQuiet} />
          <a
            className="small-link"
            href={url}
            download={`my-anniversary-voice.${mime.includes("mp4") ? "m4a" : mime.includes("mpeg") ? "mp3" : mime.includes("wav") ? "wav" : mime.includes("ogg") ? "ogg" : "webm"}`}
          >
            <Download size={15} /> Download voice note
          </a>
        </>
      )}
      {message && <p role="status">{message}</p>}
      <details>
        <summary>A suggested opening</summary>
        <p lang="si">
          මගේ ආදරේ, මේ අවුරුදු හතරේ මගේ ජීවිතයට ගෙනාපු හැම ලස්සන මොහොතකටම
          ස්තුතියි. අපිට තවත් ඉගෙනගන්න දේවල් තියෙනවා. ඒ ගමන ඔයා එක්ක ආදරයෙන්
          යන්න මට ඕන. සුබ හතරවැනි සංවත්සරයක්, මගේ ආදරේ.
        </p>
      </details>
    </section>
  );
}
