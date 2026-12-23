import Policy from "@/components/Pilot/Policy";

export default function AiLimitations() {
  return (
    <Policy title="What Phi's AI can and cannot do" lead="Phi helps you think. It does not decide whether your code is right.">
      <ul>
        <li>Whether your code is right is decided by running it on test cases. A language model never marks your work.</li>
        <li>When a model is connected, Phi first picks a teaching step from a short fixed list using what your code did, then the model writes the words. A rule check removes replies that give away the answer or contradict the run. The page shows which part came from the model.</li>
        <li>Without a model, or when the daily limit is reached, Phi uses written guidance and says so. It is never shown as live AI.</li>
        <li>The model was tested on written cases, not on real students. The results, failures included, are in the project&apos;s evidence folder on GitHub.</li>
        <li>Phi cannot submit work, delete notes, change your account or spend money for you.</li>
        <li>On the problem you solve alone, Phi stays quiet on purpose.</li>
      </ul>
    </Policy>
  );
}
