import About from "@/components/About";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import HowToUse from "@/components/HowToUse";
import ThreeScene from "@/components/ThreeScene";
import UploadArea from "@/components/UploadArea";

export default function Home() {
  return (
    <div className="w-[80vw] flex justify-center items-center flex-col">
      <Header />
      <About />
      <UploadArea />
      <HowToUse />
      {/* <ThreeScene/> */}
      <Footer />
    </div>
  );
}
