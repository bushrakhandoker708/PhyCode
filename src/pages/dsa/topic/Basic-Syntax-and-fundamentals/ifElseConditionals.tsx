import { secondaryAction } from "@/components/Feedback/StatusPanel";
import LessonPage from "@/components/LessonPage";

export default function Conditionals() {
  return (
    <LessonPage title="If and else in Python">
      <div className="space-y-6 text-lg">
        <p>A condition chooses which block of code runs. Here, a probe at twice the starting distance crosses a threshold.</p>
        <pre className="overflow-auto rounded-2xl border border-line bg-surface p-5 text-base"><code>{`distance = 2
if distance >= 2:
    print("Far")
else:
    print("Near")`}</code></pre>
        <details><summary>What happens exactly at 2?</summary>
          <p>The output is Far because the condition includes equality. Change the operator to &gt; and the output becomes Near.</p>
        </details>
        <a className={secondaryAction} href="/gravity.html">Explore distance in the Gravity Lab</a>
      </div>
    </LessonPage>
  );
}
