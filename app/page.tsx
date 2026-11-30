import { Feedback, Footer } from "@/components/landing/feedback";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { Nav } from "@/components/landing/nav";
import { Texture } from "@/components/landing/texture";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        {/* one continuous pinstripe runs behind every section below the hero */}
        <div className="relative isolate">
          <Texture kind="hatch" />
          <Features />
          <Feedback />
        </div>
      </main>
      <Footer />
    </>
  );
}
