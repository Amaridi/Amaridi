"use client";
import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn btn-ghost"
      onClick={async () => {
        const url = location.href;
        if (navigator.share) {
          try { await navigator.share({ title, url }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? <Check size={16} /> : <Share2 size={16} />} {copied ? "Link copied" : "Share"}
    </button>
  );
}
