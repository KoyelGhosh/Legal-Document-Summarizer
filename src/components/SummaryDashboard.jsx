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

        const response = await fetch(
          `http://127.0.0.1:8000/summary?doc_id=${storedDocId}`
        );

        const data = await response.json();

        if (!response.ok) {
          if (
            data.detail &&
            data.detail.includes("still being processed")
          ) {
            pollTimer = setTimeout(fetchSummary, 3000);
            return;
          }

          throw new Error(
            data.detail || "Failed to fetch summary."
          );
        }

        setSummary(
          data.summary || "No summary content returned."
        );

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
    <section className="bg-[#F7F5FA] py-12 px-6">

      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="text-center mb-8">

          <span className="inline-block bg-[#EEEAF4] text-[#705D99] text-sm font-semibold px-4 py-2 rounded-full mb-4">
            🤖 AI Legal Analysis
          </span>

          <h1 className="text-4xl md:text-5xl font-bold text-[#30283F]">
            AI Summary Dashboard
          </h1>

          <p className="mt-4 text-[#5C4B80] text-lg max-w-2xl mx-auto">
            Instantly review AI-generated summaries, key insights,
            and important legal clauses.
          </p>

          {docId && (
            <div className="mt-4">
              <button
                onClick={handleReset}
                className="bg-[#EEEAF4] hover:bg-[#DED8EA] text-[#5C4B80] border border-[#A99DC1] text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                🗑️ Clear Current Document
              </button>
            </div>
          )}

        </div>

        {/* No document */}
        {!docId ? (
          <div className="bg-white border-2 border-dashed border-[#A99DC1] rounded-2xl p-12 text-center shadow-sm max-w-2xl mx-auto">

            <div className="text-5xl mb-4">
              📄
            </div>

            <h3 className="text-2xl font-bold text-[#30283F] mb-2">
              No Document Uploaded
            </h3>

            <p className="text-[#5C4B80]">
              Upload a legal agreement to generate an AI summary.
            </p>

          </div>

        ) : loading ? (

          <div className="bg-white border border-[#DED8EA] rounded-2xl p-12 text-center shadow-sm max-w-2xl mx-auto">

            <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-[#705D99] border-t-transparent mb-4" />

            <p className="text-lg text-[#5C4B80] font-medium">
              Extracting text & generating AI summary...
            </p>

            <p className="text-xs text-[#705D99]/70 mt-2">
              OCR for image processing may take a few seconds.
            </p>

          </div>

        ) : error ? (

          <div className="bg-[#EEEAF4] border border-[#A99DC1] text-[#5C4B80] rounded-2xl p-8 text-center max-w-2xl mx-auto">

            <p className="font-semibold text-lg mb-2">
              ⚠️ Summary Generation Issue
            </p>

            <p className="text-sm mb-6">
              {error}
            </p>

            <button
              onClick={handleReset}
              className="bg-[#705D99] text-white font-medium px-5 py-2.5 rounded-xl hover:bg-[#5C4B80] transition"
            >
              Reset & Upload New File
            </button>

          </div>

        ) : (

          <div className="bg-white border border-[#DED8EA] border-t-4 border-t-[#705D99] rounded-2xl p-6 md:p-8 shadow-sm">

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b border-[#DED8EA] pb-4">

              <h3 className="text-xl sm:text-2xl font-semibold text-[#30283F]">
                📝 AI Summary
              </h3>

              <DownloadButton
                summary={summary}
                docId={docId}
              />

            </div>

            <div className="text-[#5C4B80] whitespace-pre-wrap leading-relaxed text-sm sm:text-base">
              {summary}
            </div>

          </div>

        )}

      </div>

    </section>
  );
}

export default SummaryDashboard;