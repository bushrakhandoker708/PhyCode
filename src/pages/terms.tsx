import Policy from "@/components/Pilot/Policy";

export default function Terms() {
  return (
    <Policy title="Terms of use" lead="The short rules for using the PhyCode public beta.">
      <ul>
        <li>PhyCode is a free public beta for learning. It may change, break or lose data without notice. Keep a copy of anything important.</li>
        <li>The physics is simplified, and each page says how. Do not use it for real engineering, flight or safety decisions.</li>
        <li>AI answers can be wrong. Check them against the simulation, your code&apos;s results and your teacher.</li>
        <li>Do not try to break the site, run code meant to harm others, get around the daily limits, or put other people&apos;s private information into feedback or questions.</li>
        <li>The learning challenge is for adults (18 or over) and is optional. You can stop at any time.</li>
        <li>Your own code and writing remain yours. No licence for PhyCode&apos;s own code has been chosen yet.</li>
      </ul>
    </Policy>
  );
}
