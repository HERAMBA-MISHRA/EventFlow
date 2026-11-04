import React from 'react';
import { Navbar } from '../components/layout/Navbar';
import { HeroSection } from '../components/landing/HeroSection';
import { EventTypesSection } from '../components/landing/EventTypesSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { DashboardPreview } from '../components/landing/DashboardPreview';
import { CTASection } from '../components/landing/CTASection';
import { Footer } from '../components/layout/Footer';

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8FF] text-[#11193C] selection:bg-[#0056C4]/15 selection:text-[#0056C4]">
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

