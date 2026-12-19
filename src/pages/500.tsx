import StatusPanel from "@/components/Feedback/StatusPanel";

export default function ServerError() {
  return (
    <main className="flex min-h-screen items-center bg-charcoalBlack p-4">
      <StatusPanel tone="error" title="PhyCode could not load this page" onRetry={() => window.location.reload()}>
        <p>The problem is on our side. Try again in a moment.</p>
      </StatusPanel>
    </main>
  );
}
