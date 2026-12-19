import Link from "next/link";

export default function Conditionals() {
  return (
    <main className="min-h-screen bg-charcoalBlack text-softSilver p-8">
      <article className="max-w-2xl mx-auto space-y-6">
        <Link className="underline" href="/dsa/dsaHome">← All topics</Link>
        <h1 className="text-3xl text-goldenAmber">If and else in Python</h1>
        <p>A condition chooses which block of code runs. Here, a probe at twice the starting distance crosses a threshold.</p>
        <pre className="overflow-auto p-4 bg-slateBlack"><code>{`distance = 2
if distance >= 2:
    print("Far")
else:
    print("Near")`}</code></pre>
        <details><summary>What happens exactly at 2?</summary>
          <p>The output is Far because the condition includes equality. Change the operator to &gt; and the output becomes Near.</p>
        </details>
        <a className="inline-block underline" href="/gravity.html">Explore distance in the gravity lab →</a>
      </article>
    </main>
  );
}
