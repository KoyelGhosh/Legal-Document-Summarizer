function Hero() {
  return (
    <section className="bg-gradient-to-b from-[#F7F5FA] via-[#EEEAF4] to-[#DED8EA] py-20">

      <div className="max-w-6xl mx-auto px-6 text-center">

        <p className="text-[#5C4B80] font-medium mb-5 tracking-wide uppercase text-sm">
          AI Powered Legal Assistant
        </p>

        <h1 className="text-5xl md:text-6xl font-extrabold text-[#30283F] leading-tight">
          Understand Legal Documents
          <br />

          <span className="text-[#8670B3]">
            in Seconds
          </span>
        </h1>

        <p className="mt-8 text-base md:text-lg text-[#5C4B80] max-w-3xl mx-auto leading-relaxed">
          Upload PDFs, DOCX files or Images and let AI summarize,
          explain difficult legal language, highlight important clauses,
          and answer your questions instantly.
        </p>

        <div className="mt-10 flex justify-center gap-4">

          <button className="bg-[#8670B3] text-white px-7 py-4 rounded-xl hover:bg-[#705D99] transition font-semibold">
            Upload Document
          </button>

          <button className="border-2 border-[#A99DC1] text-[#5C4B80] px-7 py-4 rounded-xl hover:border-[#8670B3] hover:bg-[#EEEAF4] transition font-medium">
            Learn More
          </button>

        </div>

      </div>

    </section>
  );
}

export default Hero;