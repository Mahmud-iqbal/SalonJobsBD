import { getSession } from "@server/auth/functions";
import {
	createFileRoute,
	Link,
	Outlet,
	redirect,
	useLocation,
} from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated")({
	beforeLoad: async ({ location }) => {
		const session = await getSession();

		if (!session) {
			throw redirect({
				to: "/auth/sign-in",
				search: { redirect: location.href },
			});
		}

		const user = session.user as Record<string, unknown>;
		const role = user.role as string | undefined;

		if (!role && location.pathname !== "/onboarding") {
			throw redirect({ to: "/onboarding" });
		}

		if (role && location.pathname.startsWith("/onboarding")) {
			throw redirect({ to: "/dashboard" });
		}

		return { user: session.user, session: session.session };
	},
	component: AuthenticatedLayout,
});

const COMMON_NAV = [
	{ to: "/dashboard", label: "Dashboard" },
	{ to: "/notifications", label: "Notifications" },
	{ to: "/messages", label: "Messages" },
	{ to: "/settings", label: "Settings" },
];

const PROFESSIONAL_NAV = [
	{ to: "/profile", label: "My Profile" },
	{ to: "/job-board", label: "Job Board" },
	{ to: "/skills", label: "Skills" },
	{ to: "/training", label: "Training" },
	{ to: "/verification", label: "Verification" },
	{ to: "/cv", label: "CV Builder" },
	{ to: "/payments", label: "Payments" },
	{ to: "/analytics", label: "Analytics" },
];

const RECRUITER_NAV = [
	{ to: "/recruiter-profile", label: "Business Profile" },
	{ to: "/jobs", label: "My Jobs" },
	{ to: "/placements", label: "Placements" },
	{ to: "/training", label: "Training" },
	{ to: "/verification", label: "Verification" },
	{ to: "/promotions", label: "Promotions" },
	{ to: "/payments", label: "Payments" },
	{ to: "/analytics", label: "Analytics" },
	{ to: "/disputes", label: "Disputes" },
];

const ADMIN_NAV = [{ to: "/admin", label: "Admin Console" }];

function AuthenticatedLayout() {
	const { user } = Route.useRouteContext();
	const u = user as Record<string, unknown>;
	const role = (u.role as string) ?? "";
	const location = useLocation();
	const [sidebarOpen, setSidebarOpen] = useState(false);

	const navItems = [
		...COMMON_NAV,
		...(role === "PROFESSIONAL" ? PROFESSIONAL_NAV : []),
		...(role === "RECRUITER" ? RECRUITER_NAV : []),
		...(role === "ADMIN" ? ADMIN_NAV : []),
	];

	return (
		<div className="flex min-h-svh">
			{/* Mobile overlay */}
			{sidebarOpen && (
				<button
					type="button"
					aria-label="Close sidebar"
					className="fixed inset-0 z-40 bg-black/50 lg:hidden"
					onClick={() => setSidebarOpen(false)}
					onKeyDown={(e) => e.key === "Escape" && setSidebarOpen(false)}
				/>
			)}

			{/* Sidebar */}
			<aside
				className={`fixed inset-y-0 left-0 z-50 w-64 border-r bg-card transition-transform lg:static lg:translate-x-0 ${
					sidebarOpen ? "translate-x-0" : "-translate-x-full"
				}`}
			>
				<div className="flex h-full flex-col">
					<div className="flex h-14 items-center border-b px-4">
						<Link to="/dashboard" className="font-semibold text-primary">
							SalonJobsBD
						</Link>
					</div>
					<nav className="flex-1 overflow-y-auto p-3">
						<ul className="space-y-1">
							{navItems.map((item) => {
								const isActive = location.pathname === item.to;
								return (
									<li key={item.to}>
										<Link
											to={item.to}
											onClick={() => setSidebarOpen(false)}
											className={`block rounded-md px-3 py-2 text-sm transition-colors ${
												isActive
													? "bg-primary/10 font-medium text-primary"
													: "text-muted-foreground hover:bg-muted hover:text-foreground"
											}`}
										>
											{item.label}
										</Link>
									</li>
								);
							})}
						</ul>
					</nav>
					<div className="border-t p-3">
						<div className="mb-2 flex items-center gap-2 px-3">
							<div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
								{(
									(u.name as string)?.[0] ??
									(u.email as string)?.[0] ??
									"?"
								).toUpperCase()}
							</div>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-medium">
									{u.name as string}
								</p>
								<p className="truncate text-xs text-muted-foreground">
									{u.email as string}
								</p>
							</div>
						</div>
						<form method="post" action="/auth/sign-out">
							<button
								type="submit"
								className="w-full rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
							>
								Sign out
							</button>
						</form>
					</div>
				</div>
			</aside>

			{/* Main content */}
			<div className="flex min-w-0 flex-1 flex-col">
				{/* Mobile header */}
				<header className="flex h-14 items-center border-b px-4 lg:hidden">
					<button
						type="button"
						onClick={() => setSidebarOpen(true)}
						className="mr-3 text-muted-foreground hover:text-foreground"
					>
						<svg
							className="h-5 w-5"
							fill="none"
							viewBox="0 0 24 24"
							stroke="currentColor"
							role="img"
							aria-label="Menu"
						>
							<title>Menu</title>
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								strokeWidth={2}
								d="M4 6h16M4 12h16M4 18h16"
							/>
						</svg>
					</button>
					<span className="font-semibold text-primary">SalonJobsBD</span>
				</header>
				<main className="flex-1">
					<Outlet />
				</main>
			</div>
		</div>
	);
}
