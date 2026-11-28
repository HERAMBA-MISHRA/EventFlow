import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/layout/Navbar';
import { HeroSection } from '../components/landing/HeroSection';
import { EventTypesSection } from '../components/landing/EventTypesSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { DashboardPreview } from '../components/landing/DashboardPreview';
import { CTASection } from '../components/landing/CTASection';
import { Footer } from '../components/layout/Footer';
import { EventFlowLoader } from '../components/ui/EventFlowLoader';

export function LandingPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial brand reveal: dismiss cleanly without introducing artificial delays
    const timer = setTimeout(() => {
      setLoading(false);
    }, 550);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text selection:bg-[#E64B24]/15 selection:text-brand-accent">
      {/* Branded Ribbon Loader during initial mount */}
      {loading && (
        <EventFlowLoader
          variant="fullScreen"
          className="transition-opacity duration-300"
        />
      )}

      {/* Sticky Navigation Bar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Section A & B: Hero Section */}
        <HeroSection />

        {/* Section C: Event Types */}
        <EventTypesSection />

        {/* Section D: Core Features */}
        <FeaturesSection />

        {/* Section E: How It Works */}
        <HowItWorksSection />

        {/* Section F: Product Showcase / Internal Dashboard Preview */}
        <DashboardPreview />

        {/* Section G: Final Call to Action */}
        <CTASection />
      </main>

      {/* Section H: Footer */}
      <Footer />
    </div>
  );
}

export default LandingPage;
