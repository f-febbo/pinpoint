import { Feedback, Footer } from "@/components/landing/feedback";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { Nav } from "@/components/landing/nav";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Features />
        <Feedback />
      </main>
      <Footer />
    </>
  );
}
