'use client';

import PinnedIntro from '@/components/PinnedIntro';
import DataShowcase from '@/components/DataShowcase';
import Footer from '@/components/Footer';

export default function Home() {
  return (
    <main className="bg-ink-black">
      {/* Intro stage: a tall container with sticky viewport; inner scene handles its own parallax */}
      <section className="relative h-[260vh]">
        <div className="sticky top-0 h-screen">
          <PinnedIntro />
        </div>
      </section>

      {/* Transition release into normal scroll */}
      <section className="relative z-10">
        <DataShowcase />
        <Footer />
      </section>
    </main>
  );
}
