// src/components/DownloadButton.jsx
import React from "react";

function DownloadButton({ summary, docId }) {
    const downloadSummary = () => {
        // Option A: Backend PDF Stream (Recommended)
        if (docId) {
            window.open(`http://127.0.0.1:8000/download-summary?doc_id=${docId}`, "_blank");
            return;
        }

        // Option B: Client-side .txt fallback
        if (!summary) {
            alert("No summary available to download.");
            return;
        }

        const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "AI_Legal_Summary.txt";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <button
            onClick={downloadSummary}
            className="bg-green-600 hover:bg-green-700 text-white font-medium px-5 py-2.5 rounded-lg transition duration-300 flex items-center gap-2 shadow-sm"
        >
            📥 Download Summary
        </button>
    );
}

export default DownloadButton;