import AboutSection from "@/components/home/AboutSection";
import HeroSection from "@/components/home/HeroSection";
import HomeMotion from "@/components/home/HomeMotion";
import Footer from "@/components/shared/footer/Footer";

export default function Home() {
  return (
    <HomeMotion>
      <main className="flex-1">
        <HeroSection />
        <AboutSection />
      </main>
      <Footer />
    </HomeMotion>
  );
}
