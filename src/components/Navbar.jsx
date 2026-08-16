import { FaBalanceScale } from "react-icons/fa";

function Navbar() {
  return (
    <nav className="bg-[#F7F5FA] border-t-4 border-[#30283F]">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <FaBalanceScale className="text-2xl text-[#8670B3]" />

          <h1 className="text-xl font-bold text-[#30283F]">
            AI Legal Summarizer
          </h1>
        </div>

        {/* Navigation */}
        <ul className="hidden md:flex gap-8 text-sm font-medium text-[#5C4B80]">
          <li className="cursor-pointer hover:text-[#8670B3] transition">
            Home
          </li>

          <li className="cursor-pointer hover:text-[#8670B3] transition">
            Features
          </li>

          <li className="cursor-pointer hover:text-[#8670B3] transition">
            About
          </li>

          <li className="cursor-pointer hover:text-[#8670B3] transition">
            Contact
          </li>
        </ul>

        {/* Button */}
        <button className="bg-[#8670B3] text-white px-5 py-2.5 rounded-lg hover:bg-[#705D99] transition">
          Get Started
        </button>

      </div>
    </nav>
  );
}

export default Navbar;