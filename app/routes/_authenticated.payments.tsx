import {
	listInvoicesForUser,
	listTransactionsForUser,
	markInvoicePaid,
} from "@server/payment/functions";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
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

export const Route = createFileRoute("/_authenticated/payments")({
	component: PaymentsPage,
});

type TransactionItem = Awaited<
	ReturnType<typeof listTransactionsForUser>
>["items"][number];
type InvoiceItem = Awaited<ReturnType<typeof listInvoicesForUser>>[number];

const TX_STATUS_VARIANT: Record<string, string> = {
	PENDING: "outline",
	SUCCESS: "success",
	FAILED: "destructive",
	CANCELLED: "destructive",
};

const INVOICE_STATUS_VARIANT: Record<string, string> = {
	DRAFT: "outline",
	ISSUED: "default",
	PAID: "success",
	OVERDUE: "destructive",
	CANCELLED: "destructive",
};

function PaymentsPage() {
	const [transactions, setTransactions] = useState<TransactionItem[]>([]);
	const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [transactionsLoading, setTransactionsLoading] = useState(true);
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [invoicesLoading, setInvoicesLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		setTransactionsLoading(true);
		listTransactionsForUser()
			.then((result) => {
				setTransactions(result.items);
				setTransactionsLoading(false);
			})
			.catch((err) => {
				setError(
					err instanceof Error ? err.message : "Failed to load transactions",
				);
				setTransactionsLoading(false);
			});
	}, []);

	useEffect(() => {
		setInvoicesLoading(true);
		listInvoicesForUser()
			.then((result) => {
				setInvoices(result);
				setInvoicesLoading(false);
			})
			.catch((err) => {
				setError(
					err instanceof Error ? err.message : "Failed to load invoices",
				);
				setInvoicesLoading(false);
			});
	}, []);

	const totalSpent = transactions
		.filter((t) => t.type === "OUTGOING" && t.status === "SUCCESS")
		.reduce((sum, t) => sum + t.amount, 0);
	const totalEarned = transactions
		.filter((t) => t.type === "INCOMING" && t.status === "SUCCESS")
		.reduce((sum, t) => sum + t.amount, 0);
	const pendingAmount = transactions
		.filter((t) => t.status === "PENDING")
		.reduce((sum, t) => sum + t.amount, 0);

	async function handlePayInvoice(invoiceId: string) {
		setError("");
		try {
			await markInvoicePaid(invoiceId);
			const updated = await listInvoicesForUser();
			setInvoices(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to pay invoice");
		}
	}

	return (
		<div className="container mx-auto max-w-5xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Payments</h1>

			<div className="grid gap-4 md:grid-cols-3">
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Total Spent</CardDescription>
						<CardTitle className="text-2xl">
							{"\u09F3"}
							{totalSpent.toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Total Earned</CardDescription>
						<CardTitle className="text-2xl">
							{"\u09F3"}
							{totalEarned.toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Pending</CardDescription>
						<CardTitle className="text-2xl">
							{"\u09F3"}
							{pendingAmount.toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			<Tabs defaultValue="transactions">
				<TabsList variant="line">
					<TabsTrigger value="transactions">Transactions</TabsTrigger>
					<TabsTrigger value="invoices">Invoices</TabsTrigger>
				</TabsList>

				<TabsContent value="transactions">
					{transactionsLoading ? (
						<div className="space-y-4 pt-4">
							{[1, 2, 3].map((i) => (
								<Skeleton key={i} className="h-14 rounded-lg" />
							))}
						</div>
					) : transactions.length === 0 ? (
						<Card className="mt-4">
							<CardContent className="py-8 text-center text-muted-foreground">
								No transactions yet.
							</CardContent>
						</Card>
					) : (
						<Table className="mt-4">
							<TableHeader>
								<TableRow>
									<TableHead>Date</TableHead>
									<TableHead>Description</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{transactions.map((tx) => (
									<TableRow key={tx.id}>
										<TableCell>
											{new Date(tx.createdAt).toLocaleDateString()}
										</TableCell>
										<TableCell>{tx.description ?? "-"}</TableCell>
										<TableCell className="font-medium">
											{"\u09F3"}
											{tx.amount.toLocaleString()}
										</TableCell>
										<TableCell>
											<Badge variant="secondary">{tx.type}</Badge>
										</TableCell>
										<TableCell>
											<Badge
												variant={
													(TX_STATUS_VARIANT[tx.status] as
														| "outline"
														| "destructive"
														| "success"
														| "default") ?? "outline"
												}
											>
												{tx.status}
											</Badge>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</TabsContent>

				<TabsContent value="invoices">
					{invoicesLoading ? (
						<div className="space-y-4 pt-4">
							{[1, 2, 3].map((i) => (
								<Skeleton key={i} className="h-14 rounded-lg" />
							))}
						</div>
					) : invoices.length === 0 ? (
						<Card className="mt-4">
							<CardContent className="py-8 text-center text-muted-foreground">
								No invoices yet.
							</CardContent>
						</Card>
					) : (
						<Table className="mt-4">
							<TableHeader>
								<TableRow>
									<TableHead>Date</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Due Date</TableHead>
									<TableHead className="text-right">Action</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{invoices.map((inv) => (
									<TableRow key={inv.id}>
										<TableCell>
											{new Date(inv.createdAt).toLocaleDateString()}
										</TableCell>
										<TableCell className="font-medium">
											{"\u09F3"}
											{inv.amount.toLocaleString()}
										</TableCell>
										<TableCell>
											<Badge
												variant={
													(INVOICE_STATUS_VARIANT[inv.status] as
														| "outline"
														| "destructive"
														| "success"
														| "default") ?? "outline"
												}
											>
												{inv.status}
											</Badge>
										</TableCell>
										<TableCell>
											{inv.dueAt
												? new Date(inv.dueAt).toLocaleDateString()
												: "-"}
										</TableCell>
										<TableCell className="text-right">
											{(inv.status === "ISSUED" ||
												inv.status === "OVERDUE") && (
												<Button
													size="sm"
													onClick={() => handlePayInvoice(inv.id)}
												>
													Pay
												</Button>
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</TabsContent>
			</Tabs>
		</div>
	);
}
