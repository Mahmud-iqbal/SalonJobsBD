import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/")({ component: LandingPage });

const FEATURES = [
	{
		title: "Verified Professionals",
		description:
			"Barbers, beauticians, and grooming experts with verified identity, background checks, and rated skills.",
	},
	{
		title: "Transparent Hiring",
		description:
			"Recruiters post jobs, review candidate profiles, and shortlist with confidence — no guesswork.",
	},
	{
		title: "Integrated Payments",
		description:
			"Secure payments via bKash, Nagad, and cards with built-in disputes and commission tracking.",
	},
	{
		title: "Local & Regional",
		description:
			"Search across 8 divisions and 64 districts of Bangladesh. English or Bangla, your choice.",
	},
];

const STEPS = [
	{
		step: "1",
		title: "Create your free account",
		text: "Sign up as a professional or a recruiter in under a minute.",
	},
	{
		step: "2",
		title: "Build your profile",
		text: "Professionals list skills and portfolio. Recruiters set up their business.",
	},
	{
		step: "3",
		title: "Connect & hire",
		text: "Apply to jobs, message securely, and close placements with confidence.",
	},
];

export function LandingPage() {
	return (
		<div className="min-h-svh bg-background">
			<header className="border-b">
				<div className="container mx-auto flex h-16 items-center justify-between px-4">
					<span className="text-xl font-bold text-primary">SalonJobsBD</span>
					<nav className="flex items-center gap-2">
						<Button variant="ghost" render={<Link to="/auth/sign-in" />}>
							Sign in
						</Button>
						<Button render={<Link to="/auth/sign-up" />}>Get started</Button>
					</nav>
				</div>
			</header>

			<main>
				<section className="container mx-auto max-w-4xl px-4 py-20 text-center">
					<span className="mx-auto mb-4 inline-flex items-center rounded-full border px-4 py-1 text-sm text-muted-foreground">
						Bangladesh's marketplace for salon & grooming talent
					</span>
					<h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
						Find your next professional — or your next career — in the beauty
						industry
					</h1>
					<p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
						SalonJobsBD connects verified barbers, beauticians, and salon
						professionals with trusted recruiters across Bangladesh.
					</p>
					<div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
						<Button size="lg" render={<Link to="/auth/sign-up" />}>
							Join free as a professional
						</Button>
						<Button
							size="lg"
							variant="outline"
							render={<Link to="/auth/sign-up" />}
						>
							Hire as a recruiter
						</Button>
					</div>
				</section>

				<section className="container mx-auto max-w-6xl px-4 py-12">
					<h2 className="mb-8 text-center text-3xl font-bold">
						Everything you need to hire and get hired
					</h2>
					<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
						{FEATURES.map((f) => (
							<Card key={f.title}>
								<CardContent className="space-y-2 p-6">
									<h3 className="font-semibold">{f.title}</h3>
									<p className="text-sm text-muted-foreground">
										{f.description}
									</p>
								</CardContent>
							</Card>
						))}
					</div>
				</section>

				<section className="container mx-auto max-w-3xl px-4 py-12">
					<h2 className="mb-8 text-center text-3xl font-bold">How it works</h2>
					<div className="space-y-6">
						{STEPS.map((s) => (
							<div key={s.step} className="flex gap-4">
								<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
									{s.step}
								</div>
								<div>
									<h3 className="font-semibold">{s.title}</h3>
									<p className="text-sm text-muted-foreground">{s.text}</p>
								</div>
							</div>
						))}
					</div>
				</section>

				<section className="border-t bg-muted/40">
					<div className="container mx-auto max-w-4xl px-4 py-16 text-center">
						<h2 className="text-3xl font-bold">Ready to get started?</h2>
						<p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
							Join hundreds of professionals and salons across Bangladesh
							growing their careers and businesses.
						</p>
						<Button
							size="lg"
							className="mt-6"
							render={<Link to="/auth/sign-up" />}
						>
							Create your free account
						</Button>
					</div>
				</section>
			</main>

			<footer className="border-t">
				<div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row">
					<span className="text-sm font-semibold text-primary">
						SalonJobsBD
					</span>
					<p className="text-sm text-muted-foreground">
						Made for the beauty &amp; grooming industry of Bangladesh.
					</p>
				</div>
			</footer>
		</div>
	);
}
