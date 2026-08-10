import { useState, useEffect } from "react";
import DownloadButton from "./DownloadButton";

function SummaryDashboard() {
    const [summary, setSummary] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [docId, setDocId] = useState(null);

    useEffect(() => {
        const storedDocId = localStorage.getItem("current_doc_id");

        if (!storedDocId) {
            setLoading(false);
            setDocId(null);
            return;
        }

        setDocId(storedDocId);
        let pollTimer = null;

        const fetchSummary = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`http://127.0.0.1:8000/summary?doc_id=${storedDocId}`);
                const data = await response.json();

                if (!response.ok) {
                    // If still processing in background, retry in 3 seconds
                    if (data.detail && data.detail.includes("still being processed")) {
                        pollTimer = setTimeout(fetchSummary, 3000);
                        return;
                    }
                    throw new Error(data.detail || "Failed to fetch summary.");
                }

                setSummary(data.summary || "No summary content returned.");
                setLoading(false);
            } catch (err) {
                console.error("Summary fetch error:", err);
                setError(err.message);
                setLoading(false);
            }
        };

        fetchSummary();

        return () => {
            if (pollTimer) clearTimeout(pollTimer);
        };
    }, []);

    const handleReset = () => {
        localStorage.removeItem("current_doc_id");
        setDocId(null);
        setSummary("");
        setError(null);
        setLoading(false);
    };

    return (
        <section className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-10">
                    <span className="inline-block bg-blue-100 text-blue-700 text-sm font-semibold px-4 py-2 rounded-full mb-4">
                        🤖 AI Legal Analysis
                    </span>
                    <h1 className="text-4xl md:text-5xl font-bold text-gray-900">
                        AI Summary Dashboard
                    </h1>
                    <p className="mt-4 text-gray-500 text-lg max-w-2xl mx-auto">
                        Instantly review AI-generated summaries, key insights, and important legal clauses.
                    </p>

                    {docId && (
                        <div className="mt-4">
                            <button
                                onClick={handleReset}
                                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-sm font-medium px-4 py-2 rounded-lg transition-colors inline-flex items-center gap-2"
                            >
                                🗑️ Clear Current Document
                            </button>
                        </div>
                    )}
                </div>

                {/* Main View States */}
                {!docId ? (
                    <div className="bg-white border-2 border-dashed border-gray-300 rounded-2xl p-12 text-center shadow-sm max-w-2xl mx-auto">
                        <div className="text-5xl mb-4">📄</div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">No Document Uploaded</h3>
                        <p className="text-gray-500">
                            Upload a legal agreement to generate an AI summary.
                        </p>
                    </div>
                ) : loading ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center shadow-sm max-w-2xl mx-auto">
                        <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-transparent mb-4"></div>
                        <p className="text-lg text-gray-600 font-medium">Extracting text & generating AI summary...</p>
                        <p className="text-xs text-gray-400 mt-2">OCR for image processing may take a few seconds.</p>
                    </div>
                ) : error ? (
                    <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-8 text-center max-w-2xl mx-auto">
                        <p className="font-semibold text-lg mb-2">⚠️ Summary Generation Issue</p>
                        <p className="text-sm mb-6">{error}</p>
                        <button
                            onClick={handleReset}
                            className="bg-red-600 text-white font-medium px-5 py-2.5 rounded-xl hover:bg-red-700 transition"
                        >
                            Reset & Upload New File
                        </button>
                    </div>
                ) : (
                    <div className="bg-white border border-gray-200 border-t-4 border-blue-500 rounded-2xl p-6 md:p-8 shadow-sm">
                        {/* Summary Header with Download Button */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b pb-4">
                            <h3 className="text-xl sm:text-2xl font-semibold text-gray-800">
                                📝 AI Summary
                            </h3>
                            <DownloadButton summary={summary} docId={docId} />
                        </div>

                        {/* Summary Content */}
                        <div className="text-gray-700 whitespace-pre-wrap leading-relaxed text-sm sm:text-base">
                            {summary}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

export default SummaryDashboard;