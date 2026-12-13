import AboutSection from "@/components/home/AboutSection";
import FeaturedPizzasSection from "@/components/home/FeaturedPizzasSection";
import HeroSection from "@/components/home/HeroSection";
import HomeMotion from "@/components/home/HomeMotion";

export default function Home() {
  return (
    <HomeMotion>
      <main className="flex-1">
        <HeroSection />
        <FeaturedPizzasSection />
        <AboutSection />
      </main>
    </HomeMotion>
  );
}
