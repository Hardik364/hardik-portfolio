import { Preloader } from "@/components/chrome";
import { Hero } from "@/components/hero";
import { Work } from "@/components/projects";
import { About, Contact, Experience, Marquee, Services, Skills } from "@/components/sections";
import { TransitionReady } from "@/components/transition";
import { getGitHubPulse } from "@/lib/github";

// The GitHub panel refreshes hourly; everything else on the page is static.
export const revalidate = 3600;

export default async function Home() {
  const github = await getGitHubPulse();
  return (
    <>
      <TransitionReady />
      <Preloader />
      <main className="overflow-x-clip">
        {/* Only whether a key is set reaches the browser, never the key. */}
        <Hero ai={!!process.env.GEMINI_API_KEY?.trim()} />
        <About />
        <Marquee />
        <Work github={github} />
        <Experience />
        <Services />
        <Skills />
        <Contact />
      </main>
    </>
  );
}
