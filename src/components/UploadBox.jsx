import { useState } from "react";
import {
  FiUploadCloud,
  FiFile,
  FiImage,
  FiFileText,
  FiX,
} from "react-icons/fi";

function UploadBox() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const getFileIcon = () => {
    if (!selectedFile) return null;

    if (selectedFile.type.startsWith("image/")) {
      return <FiImage className="text-4xl text-[#705D99]" />;
    }

    if (selectedFile.type === "application/pdf") {
      return <FiFileText className="text-4xl text-[#705D99]" />;
    }

    return <FiFile className="text-4xl text-[#705D99]" />;
  };

  const removeFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setUploadProgress(0);
  };

  const handleFile = (file) => {
    if (!file) return;

    setSelectedFile(file);

    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      setIsUploading(true);
      setUploadProgress(30);

      const response = await fetch(
        "http://127.0.0.1:8000/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      setUploadProgress(80);

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const data = await response.json();

      setUploadProgress(100);

      if (data.doc_id) {
        localStorage.setItem("current_doc_id", data.doc_id);

        setTimeout(() => {
          window.location.reload();
        }, 500);
      }
    } catch (err) {
      console.error("Error uploading file:", err);
      alert(`Upload failed: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section className="bg-[#F7F5FA] py-12 px-6">
      <div className="max-w-3xl mx-auto">

        <div className="bg-white rounded-2xl shadow-md p-8">

          <div
            className={`border-2 border-dashed rounded-xl p-10 text-center transition ${
              isDragging
                ? "border-[#705D99] bg-[#EEEAF4]"
                : "border-[#A99DC1] hover:border-[#705D99]"
            }`}
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDragLeave={() => {
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);

              const file = e.dataTransfer.files[0];
              handleFile(file);
            }}
          >

            <FiUploadCloud className="text-5xl text-[#705D99] mx-auto mb-4" />

            <h2 className="text-2xl font-bold text-[#30283F]">
              Upload Your Document
            </h2>

            <p className="text-[#5C4B80] mt-3">
              Drag & Drop your PDF, DOCX or Image here
            </p>

            <p className="text-sm text-[#705D99]/70 mt-2">
              Supported formats: PDF, DOCX, JPG, PNG
            </p>

            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
              className="hidden"
              id="fileUpload"
              onChange={(e) => {
                handleFile(e.target.files[0]);
              }}
            />

            <label
              htmlFor="fileUpload"
              className="mt-7 inline-block bg-[#705D99] text-white px-6 py-3 rounded-xl cursor-pointer hover:bg-[#5C4B80] transition font-medium"
            >
              Choose File
            </label>

            {selectedFile && (
              <div className="mt-6 p-5 bg-[#F7F5FA] border border-[#DED8EA] rounded-xl">

                <h3 className="font-semibold text-[#30283F]">
                  Selected File
                </h3>

                <div className="flex justify-center my-4">
                  {getFileIcon()}
                </div>

                <p className="text-[#5C4B80]">
                  <span className="font-medium">Name:</span>{" "}
                  {selectedFile.name}
                </p>

                <p className="text-[#5C4B80]">
                  <span className="font-medium">Size:</span>{" "}
                  {(selectedFile.size / 1024).toFixed(2)} KB
                </p>

                {previewUrl &&
                  selectedFile.type.startsWith("image/") && (
                    <img
                      src={previewUrl}
                      alt="preview"
                      className="mt-4 max-h-80 mx-auto rounded-lg"
                    />
                  )}

                {selectedFile.type === "application/pdf" && (
                  <iframe
                    src={URL.createObjectURL(selectedFile)}
                    className="mt-4 w-full h-96 rounded-lg border border-[#DED8EA]"
                    title="PDF Preview"
                  />
                )}

                <div className="flex justify-center gap-4 mt-6">

                  <button
                    onClick={removeFile}
                    className="flex items-center gap-2 bg-[#EEEAF4] text-[#5C4B80] border border-[#A99DC1] px-5 py-2 rounded-lg hover:bg-[#DED8EA] transition"
                  >
                    <FiX />
                    Remove
                  </button>

                  <button
                    onClick={handleUpload}
                    disabled={isUploading}
                    className="flex items-center gap-2 bg-[#705D99] text-white px-5 py-2 rounded-lg hover:bg-[#5C4B80] transition disabled:bg-[#A99DC1]"
                  >
                    {isUploading ? "Uploading..." : "Upload to AI"}
                  </button>

                </div>

                {isUploading && (
                  <div className="mt-6">

                    <div className="w-full bg-[#DED8EA] rounded-full h-3">
                      <div
                        className="bg-[#705D99] h-3 rounded-full transition-all duration-200"
                        style={{
                          width: `${uploadProgress}%`,
                        }}
                      />
                    </div>

                    <p className="text-center text-sm text-[#5C4B80] mt-2">
                      Uploading... {uploadProgress}%
                    </p>

                  </div>
                )}

              </div>
            )}

          </div>

        </div>

      </div>
    </section>
  );
}

export default UploadBox;