function Features() {
  return (
    <section className="bg-[#F7F5FA] py-16">

      <h2 className="text-3xl font-bold text-center text-[#30283F]">
        Features
      </h2>

      <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto mt-10 px-6">

        {/* AI Summary */}
        <div className="bg-[#8670B3] rounded-xl p-7 hover:shadow-lg hover:-translate-y-1 transition">

          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#DED8EA] text-xl">
            📄
          </span>

          <h3 className="text-lg font-semibold mt-4 text-white">
            AI Summary
          </h3>

        </div>

        {/* Chat */}
        <div className="bg-[#8670B3] rounded-xl p-7 hover:shadow-lg hover:-translate-y-1 transition">

          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#DED8EA] text-xl">
            💬
          </span>

          <h3 className="text-lg font-semibold mt-4 text-white">
            Chat With Document
          </h3>

        </div>

        {/* Clauses */}
        <div className="bg-[#8670B3] rounded-xl p-7 hover:shadow-lg hover:-translate-y-1 transition">

          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#DED8EA] text-xl">
            ⚖️
          </span>

          <h3 className="text-lg font-semibold mt-4 text-white">
            Highlight Clauses
          </h3>

        </div>

      </div>

    </section>
  );
}

export default Features;