import Link from "next/link";
import Policy from "@/components/Pilot/Policy";
import { TEXT_LINK } from "@/components/Learn/LearnFrame";

export default function Privacy() {
  return (
    <Policy title="Privacy" lead="What PhyCode stores, where, and how to remove it.">
      <h2>Without an account</h2>
      <ul>
        <li>Your mission progress, code and notes stay in this browser (local storage). We do not receive them.</li>
        <li>If an AI model is switched on, a small cookie lets the server count how many AI answers a guest has used today. The server keeps only a scrambled form of it, never your address in plain form.</li>
      </ul>
      <h2>Videos</h2>
      <p>Videos come from YouTube. Nothing is loaded from there until you press &quot;Load the video&quot; or open the link. Then YouTube (Google) receives your address and follows its own privacy rules. Which videos you opened is kept only in this browser.</p>
      <h2>With an account</h2>
      <ul>
        <li>Firebase (Google) stores your email address, your display name, and the problems you solved, liked or starred. Only you can read your profile; nobody can list students.</li>
        <li>Your password is handled by Firebase Authentication. PhyCode never sees it.</li>
      </ul>
      <h2>When you ask Phi</h2>
      <p>If an AI model is switched on, your question and the part of the page it is about (for example your code and its results) are sent to the AI provider named on the screen to write the answer. Your name, email and unrelated notes are not sent. If the model runs on the same computer as PhyCode, nothing leaves that computer. Phi shows under each answer whether a model wrote it.</p>
      <h2>The learning challenge and feedback</h2>
      <ul>
        <li>Only if you say yes. Each use has its own choice, and every choice starts switched off.</li>
        <li>We store a random id made in your browser, your chosen answers, whether you solved the last problem, and how long it took. Never your name, email, school, code or conversation with Phi.</li>
        <li>A problem report holds its category, your words and the page address.</li>
        <li>Only the PhyCode owner can read these. Nobody can change them after they are sent.</li>
        <li>Written feedback is used for research, model training or quotes only if you said yes to each of those.</li>
      </ul>
      <h2>Removing your information</h2>
      <ul>
        <li>Browser data: clear this site's data in your browser, or use &quot;Start the mission again&quot;.</li>
        <li>The challenge: &quot;Leave the challenge&quot; on the <Link href="/pilot" className={TEXT_LINK}>challenge page</Link> gives you a new random id, so answers already sent can no longer be linked to you.</li>
        <li>An account, or anything already sent: open an issue on the project&apos;s GitHub page with the date and page, and we will remove it. Do not post private details there.</li>
      </ul>
      <h2>What we do not do</h2>
      <p>No advertising, no selling of data, no tracking across other sites, and no guesses about your intelligence, personality or health from what you do here.</p>
    </Policy>
  );
}
