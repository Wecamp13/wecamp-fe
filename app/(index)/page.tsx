import {
  FeaturedClinicsSection,
  WhyChoosePetCareSection,
  HowItWorksSection,
  CTASection,
  HeroSection,
} from "@/features/landing";

export default function LandingPage() {
  return (
    <main className="min-h-screen px-2 md:w-full">
      <HeroSection />

      <FeaturedClinicsSection />

      <WhyChoosePetCareSection />

      <HowItWorksSection />

      <CTASection />
    </main>
  );
}
