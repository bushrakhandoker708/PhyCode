import Link from "next/link";
import Policy from "@/components/Pilot/Policy";
import { TEXT_LINK } from "@/components/Learn/LearnFrame";

export default function About() {
  return (
    <Policy title="About PhyCode" lead="Learn algorithms through physics: write code, run experiments and see why your solution works.">
      <p>PhyCode connects two subjects that are usually taught apart. In a mission you first meet a physical problem, such as the slowest launch that escapes a planet. You find the pattern by experiment, then teach it to your code. Your Python runs in your own browser, and the simulation shows what each line did.</p>
      <h2>Who makes it</h2>
      <p>PhyCode is built by one developer, with help from AI coding tools, which the <Link href="https://github.com/bushrakhandoker708/PhyCode/blob/forgehacks-dec-2026/docs/HACKATHON_CHANGELOG.md" className={TEXT_LINK}>changelog</Link> describes. It is a public beta: things may break, and your reports help.</p>
      <h2>What is checked, and how</h2>
      <ul>
        <li>The physics in each mission is computed by fixed formulas and tested against a separate step-by-step simulation.</li>
        <li>Your code is judged by running it on several cases, not by a language model.</li>
        <li>Phi, the guide, chooses a teaching step from what your code actually did. Where an AI model writes the words, the page says so. Without a model, Phi uses written guidance and says that too.</li>
      </ul>
      <h2>What we do not claim yet</h2>
      <p>No real students have used the missions in a study yet, so we make no claim that PhyCode improves learning. The <Link href="/pilot" className={TEXT_LINK}>learning challenge</Link> is how we hope to find out.</p>
      <p>
        <Link href="/privacy" className={TEXT_LINK}>Privacy</Link> · <Link href="/terms" className={TEXT_LINK}>Terms</Link> · <Link href="/ai-limitations" className={TEXT_LINK}>What the AI can and cannot do</Link> · <Link href="/ai-evidence" className={TEXT_LINK}>How well the AI works</Link>
      </p>
      <h2 id="credits">Pictures and models</h2>
      <p>
        Earth&apos;s day, night and cloud maps and the star field are by{" "}
        <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>, under{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. The cloud map was made greyscale and smaller. The rocket is NASA&apos;s{" "}
        <a href="https://science.nasa.gov/3d-resources/explorer-jupiter-c-rocket/">Explorer Jupiter-C model</a> by Michael D. Carbajal, saved again without compression. It is an illustration: the mission&apos;s physics does not model that rocket&apos;s real performance. NASA does not endorse PhyCode. 3D drawing uses{" "}
        <a href="https://threejs.org/">three.js</a> (MIT licence).
      </p>
    </Policy>
  );
}
