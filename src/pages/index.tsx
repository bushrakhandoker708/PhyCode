import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/components/Auth/AuthProvider";
import VerifyEmailNotice from "@/components/Auth/VerifyEmailNotice";
import StatusPanel, { secondaryAction } from "@/components/Feedback/StatusPanel";
import ProblemsTable from "@/components/ProblemsTable/ProblemsTable";
import Topbar from "@/components/Topbar/Topbar";

export default function Home() {
	const router = useRouter();
	const { user, loading } = useAuth();
	const [stuck, setStuck] = useState(false);

	useEffect(() => {
		// replace, not push: Back must not return to this page and be sent away again.
		if (!loading && !user) router.replace("/auth");
	}, [user, loading, router]);

	useEffect(() => {
		if (user) return;
		const timer = setTimeout(() => setStuck(true), 10000);
		return () => clearTimeout(timer);
	}, [user]);

	if (!user) {
		return (
			<main className='flex min-h-screen items-center justify-center bg-charcoalBlack p-4 text-softSilver'>
				{stuck ? (
					<StatusPanel title='This is taking longer than usual' home={false} onRetry={() => router.replace("/auth")}>
						<p>Retry opens the welcome page.</p>
					</StatusPanel>
				) : (
					<div role='status' className='text-center'>
						<p className='text-3xl font-bold text-goldenAmber'>PhyCode</p>
						<p className='mt-3 text-muted'>{loading ? "Checking your session…" : "Opening the welcome page…"}</p>
					</div>
				)}
			</main>
		);
	}

	return (
		<div className='min-h-screen bg-charcoalBlack text-softSilver'>
			<Topbar />
			<main className='mx-auto max-w-[1200px] px-4 pb-10 sm:px-6'>
				<VerifyEmailNotice />
				<h1 className='mt-10 text-center font-heading text-2xl uppercase'>&ldquo;Quality over quantity&rdquo;</h1>
				<div className='mb-8 mt-5 flex flex-wrap justify-center gap-3'>
					<Link className={secondaryAction} href="/dsa">
						DSA roadmap
					</Link>
					<a className={secondaryAction} href='/gravity.html'>
						Gravity Lab
					</a>
				</div>
				<ProblemsTable />
			</main>
		</div>
	);
}
