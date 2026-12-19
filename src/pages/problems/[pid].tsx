import type { GetStaticPaths, GetStaticProps } from "next";
import { doc, getDocFromServer } from "firebase/firestore";
import Head from "next/head";
import { useRouter } from "next/router";
import StatusPanel from "@/components/Feedback/StatusPanel";
import Topbar from "@/components/Topbar/Topbar";
import type { Problem } from "@/components/Workspace/Playground";
import Workspace from "@/components/Workspace/Playground/Workspace";
import { firestore } from "@/firebase/firebase";
import { withDeadline } from "@/lib/deadline";

type Props = { problem: Problem } | { problem: null; reason: "not-configured" | "unavailable" };

export default function ProblemPage(props: Props) {
  const router = useRouter();
  if (!props.problem)
    return (
      <div className="min-h-screen bg-charcoalBlack text-softSilver">
        <Head>
          <title>Problem unavailable - PhyCode</title>
        </Head>
        <Topbar />
        <main className="px-4 py-16">
          <StatusPanel tone="error" title="Unable to load this problem" onRetry={() => router.replace(router.asPath)} testId="problem-failure">
            <p>{props.reason === "not-configured" ? "This copy of PhyCode has no working database settings." : "We could not reach the exercise library. Please retry."}</p>
          </StatusPanel>
        </main>
      </div>
    );
  return (
    <div className="flex min-h-screen flex-col bg-charcoalBlack text-softSilver lg:h-screen">
      <Head>
        <title>{`${props.problem.title} - PhyCode`}</title>
      </Head>
      <Topbar problemPage order={props.problem.order} />
      <Workspace key={props.problem.id} problem={props.problem} />
    </div>
  );
}

// Problems are read when first opened, so a build never needs the database.
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: "blocking" });

const word = (value: unknown) => (typeof value === "string" ? value : "");
const words = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
// Text typed into the Firebase console stores line breaks as the two characters "\n".
const breaks = (value: unknown) => word(value).replace(/\\n/g, "\n").trim();

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const pid = String(params?.pid ?? "");
  if (!firestore) return { props: { problem: null, reason: "not-configured" }, revalidate: 5 };
  let data;
  try {
    data = (await withDeadline(getDocFromServer(doc(firestore, "problems", pid)), 9000)).data();
  } catch (error) {
    console.error(`Problem load failed: ${String((error as { code?: unknown })?.code ?? "unknown")}`);
    return { props: { problem: null, reason: "unavailable" }, revalidate: 5 };
  }
  if (!data) return { notFound: true, revalidate: 60 };

  const examples = (Array.isArray(data.examples) ? data.examples : [])
    .filter((item) => item && typeof item === "object")
    .map((item, index) => ({
      id: String(item.id ?? `ex-${index + 1}`),
      inputText: breaks(item.inputText),
      outputText: breaks(item.outputText),
      explanation: breaks(item.explanation),
      img: word(item.img),
    }));
  return {
    props: {
      problem: {
        id: pid,
        title: word(data.title) || "Untitled problem",
        difficulty: word(data.difficulty) || "Unknown",
        category: word(data.category) || "Other",
        // One rule per line. A comma inside brackets or a number, such as "1,000", is not a break.
        constraints: breaks(data.constraints).replace(/,\s+(?![^([]*[)\]])/g, "\n"),
        likes: Number(data.likes) || 0,
        dislikes: Number(data.dislikes) || 0,
        order: Number(data.order) || 0,
        examples,
        problemStatement: breaks(data.problemStatement),
        // "\n" inside a C++ string must survive, so only a program stored on one line is changed.
        starterCode: word(data.starterCode).includes("\n") ? word(data.starterCode) : breaks(data.starterCode),
        dsaTag: words(data.dsaTag),
        phyTag: words(data.phyTag),
      },
    },
    revalidate: 60,
  };
};
