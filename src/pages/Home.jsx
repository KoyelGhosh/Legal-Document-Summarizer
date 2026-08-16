import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Features from "../components/Features";
import UploadBox from "../components/UploadBox";
import SummaryDashboard from "../components/SummaryDashboard";
import ChatBox from "../components/ChatBox";
import Footer from "../components/Footer";

function Home() {
  return (
    <div className="min-h-screen bg-[#F7F5FA]">
      <Navbar />
      <Hero />
      <Features />
      <UploadBox />
      <SummaryDashboard />
      <ChatBox />
      <Footer />
    </div>
  );
}

export default Home;