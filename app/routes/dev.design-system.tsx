import { createFileRoute } from "@tanstack/react-router";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Pagination,
	PaginationContent,
	PaginationItem,
	PaginationLink,
	PaginationNext,
	PaginationPrevious,
} from "@/components/ui/pagination";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";

export const Route = createFileRoute("/dev/design-system")({
	component: DesignSystemPage,
});

function Section({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section className="space-y-3">
			<h2 className="text-lg font-semibold border-b pb-2">{title}</h2>
			{children}
		</section>
	);
}

function DesignSystemPage() {
	return (
		<div className="container mx-auto max-w-5xl space-y-10 p-6 pb-20">
			<header className="space-y-1">
				<h1 className="text-2xl font-bold">Design System</h1>
				<p className="text-muted-foreground text-sm">
					Internal visual QA — all components and status variants.
				</p>
			</header>

			<Section title="Buttons">
				<div className="flex flex-wrap gap-2">
					<Button>Default</Button>
					<Button variant="secondary">Secondary</Button>
					<Button variant="destructive">Destructive</Button>
					<Button variant="outline">Outline</Button>
					<Button variant="ghost">Ghost</Button>
					<Button variant="link">Link</Button>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button size="sm">Small</Button>
					<Button size="default">Default</Button>
					<Button size="lg">Large</Button>
					<Button size="icon">A</Button>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button disabled>Disabled</Button>
				</div>
			</Section>

			<Section title="Badges — Status Variants">
				<div className="flex flex-wrap gap-2">
					<Badge>Default</Badge>
					<Badge variant="secondary">Secondary</Badge>
					<Badge variant="destructive">Destructive</Badge>
					<Badge variant="outline">Outline</Badge>
					<Badge variant="success">Success</Badge>
					<Badge variant="warning">Warning</Badge>
					<Badge variant="danger">Danger</Badge>
					<Badge variant="info">Info</Badge>
				</div>
				<div className="text-muted-foreground text-xs">
					Status badges map 1:1 to domain states (job, application,
					verification, dispute, payment).
				</div>
			</Section>

			<Section title="Form Inputs">
				<div className="grid max-w-md gap-4">
					<div className="space-y-1.5">
						<Label htmlFor="demo-name">Full Name</Label>
						<Input id="demo-name" placeholder="e.g. Rahim Uddin" />
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="demo-email">Email</Label>
						<Input
							id="demo-email"
							type="email"
							placeholder="rahim@example.com"
						/>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="demo-bio">Bio</Label>
						<Textarea id="demo-bio" placeholder="Tell us about yourself..." />
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="demo-disabled">Disabled</Label>
						<Input id="demo-disabled" disabled placeholder="Cannot edit" />
					</div>
				</div>
			</Section>

			<Section title="Cards">
				<div className="grid gap-4 md:grid-cols-2">
					<Card>
						<CardHeader>
							<CardTitle>Professional Profile</CardTitle>
							<CardDescription>
								Create a credible, portable profile.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<p className="text-sm text-muted-foreground">
								Add your skills, portfolio, and work history.
							</p>
						</CardContent>
						<CardFooter>
							<Button size="sm">Complete Profile</Button>
						</CardFooter>
					</Card>
					<Card>
						<CardHeader>
							<CardTitle>Vacancy Posted</CardTitle>
							<CardDescription>Barber — Midtown Salon</CardDescription>
						</CardHeader>
						<CardContent className="flex gap-2">
							<Badge variant="success">Published</Badge>
							<Badge variant="info">3 Applications</Badge>
						</CardContent>
						<CardFooter>
							<Button size="sm" variant="outline">
								View Applications
							</Button>
						</CardFooter>
					</Card>
				</div>
			</Section>

			<Section title="Alerts">
				<div className="space-y-3 max-w-lg">
					<Alert>
						<AlertTitle>Profile Incomplete</AlertTitle>
						<AlertDescription>
							Add a profile photo and bio to improve your visibility.
						</AlertDescription>
					</Alert>
					<Alert variant="destructive">
						<AlertTitle>Verification Failed</AlertTitle>
						<AlertDescription>
							Your identity verification was not approved. Please try again.
						</AlertDescription>
					</Alert>
				</div>
			</Section>

			<Section title="Table">
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Role</TableHead>
								<TableHead>Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<TableRow>
								<TableCell>Rahim Uddin</TableCell>
								<TableCell>Professional</TableCell>
								<TableCell>
									<Badge variant="success">Verified</Badge>
								</TableCell>
							</TableRow>
							<TableRow>
								<TableCell>StyleHub Salon</TableCell>
								<TableCell>Recruiter</TableCell>
								<TableCell>
									<Badge variant="info">Pending</Badge>
								</TableCell>
							</TableRow>
							<TableRow>
								<TableCell>Fatima Akter</TableCell>
								<TableCell>Professional</TableCell>
								<TableCell>
									<Badge variant="warning">Tier: Basic</Badge>
								</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				</div>
			</Section>

			<Section title="Tabs">
				<Tabs defaultValue="overview">
					<TabsList>
						<TabsTrigger value="overview">Overview</TabsTrigger>
						<TabsTrigger value="skills">Skills</TabsTrigger>
						<TabsTrigger value="reviews">Reviews</TabsTrigger>
					</TabsList>
					<TabsContent value="overview">
						<Card>
							<CardContent className="pt-4 text-sm text-muted-foreground">
								Overview content goes here.
							</CardContent>
						</Card>
					</TabsContent>
					<TabsContent value="skills">
						<Card>
							<CardContent className="pt-4 text-sm text-muted-foreground">
								Skills content goes here.
							</CardContent>
						</Card>
					</TabsContent>
					<TabsContent value="reviews">
						<Card>
							<CardContent className="pt-4 text-sm text-muted-foreground">
								Reviews content goes here.
							</CardContent>
						</Card>
					</TabsContent>
				</Tabs>
			</Section>

			<Section title="Avatar">
				<div className="flex gap-4 items-center">
					<Avatar className="h-10 w-10">
						<AvatarImage src="" alt="User" />
						<AvatarFallback>RU</AvatarFallback>
					</Avatar>
					<Avatar className="h-14 w-14">
						<AvatarImage src="" alt="User" />
						<AvatarFallback>FA</AvatarFallback>
					</Avatar>
					<Avatar className="h-20 w-20">
						<AvatarImage src="" alt="User" />
						<AvatarFallback>SH</AvatarFallback>
					</Avatar>
				</div>
			</Section>

			<Section title="Progress">
				<div className="max-w-md space-y-2">
					<div className="flex justify-between text-xs text-muted-foreground">
						<span>Profile Completion</span>
						<span>65%</span>
					</div>
					<Progress value={65} />
					<div className="flex justify-between text-xs text-muted-foreground">
						<span>Verification</span>
						<span>100%</span>
					</div>
					<Progress value={100} />
				</div>
			</Section>

			<Section title="Skeleton Loading">
				<div className="flex items-center gap-4">
					<Skeleton className="h-12 w-12 rounded-full" />
					<div className="space-y-2">
						<Skeleton className="h-4 w-[250px]" />
						<Skeleton className="h-4 w-[200px]" />
					</div>
				</div>
			</Section>

			<Section title="Separator">
				<p className="text-sm text-muted-foreground">Content above</p>
				<Separator />
				<p className="text-sm text-muted-foreground">Content below</p>
			</Section>

			<Section title="Tooltip">
				<TooltipProvider>
					<Tooltip>
						<TooltipTrigger render={<Button variant="outline" />}>
							Hover me
						</TooltipTrigger>
						<TooltipContent>
							This is a tooltip with helpful context.
						</TooltipContent>
					</Tooltip>
				</TooltipProvider>
			</Section>

			<Section title="Pagination">
				<Pagination>
					<PaginationContent>
						<PaginationItem>
							<PaginationPrevious href="#" />
						</PaginationItem>
						<PaginationItem>
							<PaginationLink href="#" isActive>
								1
							</PaginationLink>
						</PaginationItem>
						<PaginationItem>
							<PaginationLink href="#">2</PaginationLink>
						</PaginationItem>
						<PaginationItem>
							<PaginationLink href="#">3</PaginationLink>
						</PaginationItem>
						<PaginationItem>
							<PaginationNext href="#" />
						</PaginationItem>
					</PaginationContent>
				</Pagination>
			</Section>

			<Section title="Dialog">
				<Dialog>
					<DialogTrigger render={<Button variant="outline" />}>
						Open Dialog
					</DialogTrigger>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Confirm Action</DialogTitle>
							<DialogDescription>
								This action requires your confirmation before proceeding.
							</DialogDescription>
						</DialogHeader>
						<DialogFooter>
							<DialogClose render={<Button variant="outline" />}>
								Cancel
							</DialogClose>
							<DialogClose render={<Button />}>Confirm</DialogClose>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</Section>

			<Section title="Sheet">
				<Sheet>
					<SheetTrigger render={<Button variant="outline" />}>
						Open Sheet
					</SheetTrigger>
					<SheetContent>
						<SheetHeader>
							<SheetTitle>Side Panel</SheetTitle>
						</SheetHeader>
						<div className="p-4 text-sm text-muted-foreground">
							Sheet content goes here.
						</div>
					</SheetContent>
				</Sheet>
			</Section>

			<Section title="Status Color Reference">
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Color</TableHead>
								<TableHead>Badge</TableHead>
								<TableHead>Use Case</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<TableRow>
								<TableCell className="font-medium">Success</TableCell>
								<TableCell>
									<Badge variant="success">Published</Badge>
								</TableCell>
								<TableCell>
									Published jobs, verified identity, accepted applications
								</TableCell>
							</TableRow>
							<TableRow>
								<TableCell className="font-medium">Warning</TableCell>
								<TableCell>
									<Badge variant="warning">Paused</Badge>
								</TableCell>
								<TableCell>
									Paused jobs, pending review, expiring verification
								</TableCell>
							</TableRow>
							<TableRow>
								<TableCell className="font-medium">Danger</TableCell>
								<TableCell>
									<Badge variant="danger">Rejected</Badge>
								</TableCell>
								<TableCell>
									Rejected applications, failed verification, cancelled jobs
								</TableCell>
							</TableRow>
							<TableRow>
								<TableCell className="font-medium">Info</TableCell>
								<TableCell>
									<Badge variant="info">Draft</Badge>
								</TableCell>
								<TableCell>
									Draft jobs, submitted applications, neutral status
								</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				</div>
			</Section>
		</div>
	);
}
