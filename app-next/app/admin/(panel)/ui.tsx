"use client";

import { upload } from "@vercel/blob/client";
import { useState } from "react";

/** Submit button that asks for confirmation first (for deletes). */
export function ConfirmButton({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) {
  return (
    <button className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="adm-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          window.prompt("Copy this:", value);
        }
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

/** Photo list for a listing: upload from phone/computer (Vercel Blob) or paste links. */
export function ImageField({ initial, uploadsEnabled }: { initial: string[]; uploadsEnabled: boolean }) {
  const [images, setImages] = useState<string[]>(initial);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const added: string[] = [];
    for (const [i, file] of Array.from(files).entries()) {
      setBusy(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const blob = await upload(`listings/${file.name.replace(/[^\w.-]+/g, "-")}`, file, { access: "public", handleUploadUrl: "/api/admin/upload" });
        added.push(blob.url);
      } catch (e) {
        setError((e as Error).message || "Upload failed");
        break;
      }
    }
    setImages((cur) => [...cur, ...added]);
    setBusy("");
  }

  const move = (i: number, d: number) =>
    setImages((cur) => {
      const next = [...cur];
      const j = i + d;
      if (j < 0 || j >= next.length) return cur;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="adm-images">
      <input type="hidden" name="images" value={images.join("\n")} />
      <div className="adm-image-grid">
        {images.map((src, i) => (
          <figure key={src + i}>
            <img src={src} alt="" />
            {i === 0 ? <span className="adm-cover">Cover</span> : null}
            <div>
              <button type="button" onClick={() => move(i, -1)} aria-label="Move left">←</button>
              <button type="button" onClick={() => move(i, 1)} aria-label="Move right">→</button>
              <button type="button" onClick={() => setImages((c) => c.filter((_, k) => k !== i))} aria-label="Remove">✕</button>
            </div>
          </figure>
        ))}
      </div>
      {uploadsEnabled ? (
        <label className="adm-btn adm-upload">
          {busy || "Upload photos"}
          <input type="file" accept="image/*" multiple hidden disabled={Boolean(busy)} onChange={(e) => onFiles(e.target.files)} />
        </label>
      ) : (
        <p className="adm-muted">Photo upload is off until Vercel Blob is connected (Vercel → Storage → Blob). You can paste image links meanwhile.</p>
      )}
      <div className="adm-row">
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="…or paste an image link (https://…)" />
        <button
          type="button"
          className="adm-btn"
          onClick={() => {
            if (/^https:\/\/\S+$/.test(link.trim())) {
              setImages((c) => [...c, link.trim()]);
              setLink("");
            } else setError("Paste a full image link starting with https://");
          }}
        >
          Add link
        </button>
      </div>
      {error ? <p className="adm-alert adm-alert--err">{error}</p> : null}
      <p className="adm-muted">The first photo is the cover. Use the arrows to reorder.</p>
    </div>
  );
}
