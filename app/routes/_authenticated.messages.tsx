import {
	listConversations,
	listMessages,
	sendMessage,
} from "@server/messaging/functions";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

export const Route = createFileRoute("/_authenticated/messages")({
	loader: async () => {
		const conversations = await listConversations();
		return { conversations };
	},
	component: MessagesPage,
});

type ConversationItem = {
	conversation: {
		id: string;
		updatedAt: Date | string;
		participants: {
			userId: string;
			user: { id: string; name: string | null; image: string | null };
		}[];
		messages: {
			content: string;
			createdAt: Date | string;
		}[];
	};
	unreadCount: number;
};

type MessageItem = {
	id: string;
	senderId: string;
	content: string;
	createdAt: Date | string;
	sender: { id: string; name: string | null; image: string | null };
};

function MessagesPage() {
	const { conversations: initialConversations } = Route.useLoaderData();

	const [conversations, setConversations] = useState<ConversationItem[]>(
		initialConversations as ConversationItem[],
	);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [messages, setMessages] = useState<MessageItem[]>([]);
	const [loadingMessages, setLoadingMessages] = useState(false);
	const [sending, setSending] = useState(false);
	const [newMessage, setNewMessage] = useState("");
	const [error, setError] = useState("");

	const messagesEndRef = useRef<HTMLDivElement>(null);
	const user = (Route.useRouteContext().user as Record<string, unknown>) ?? {};
	const currentUserId = user.id as string;

	const scrollToBottom = useCallback(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, []);

	// biome-ignore lint/correctness/useExhaustiveDependencies: scroll to bottom on every message change is intentional
	useEffect(() => {
		scrollToBottom();
	}, [messages, scrollToBottom]);

	const selectedConversation = conversations.find(
		(c) => c.conversation.id === selectedId,
	);

	function getOtherParticipant(
		participants: ConversationItem["conversation"]["participants"],
	) {
		return participants.find((p) => p.userId !== currentUserId);
	}

	function formatTime(dateInput: Date | string) {
		const date = new Date(dateInput);
		const now = new Date();
		const diffMs = now.getTime() - date.getTime();
		const diffMin = Math.floor(diffMs / 60000);
		if (diffMin < 1) return "Just now";
		if (diffMin < 60) return `${diffMin}m ago`;
		const diffHr = Math.floor(diffMin / 60);
		if (diffHr < 24) return `${diffHr}h ago`;
		return date.toLocaleDateString("en-BD", { month: "short", day: "numeric" });
	}

	function formatMessageTime(dateInput: Date | string) {
		return new Date(dateInput).toLocaleTimeString("en-BD", {
			hour: "2-digit",
			minute: "2-digit",
		});
	}

	function getInitials(name: string | null) {
		if (!name) return "?";
		return name
			.split(" ")
			.map((w) => w[0])
			.join("")
			.toUpperCase()
			.slice(0, 2);
	}

	async function handleSelectConversation(conversationId: string) {
		setSelectedId(conversationId);
		setMessages([]);
		setLoadingMessages(true);
		setError("");
		try {
			const result = await listMessages(conversationId);
			setMessages(result as MessageItem[]);

			setConversations((prev) =>
				prev.map((c) =>
					c.conversation.id === conversationId ? { ...c, unreadCount: 0 } : c,
				),
			);
		} catch {
			setError("Failed to load messages");
		}
		setLoadingMessages(false);
	}

	async function handleSendMessage() {
		if (!selectedId || !newMessage.trim()) return;
		setSending(true);
		try {
			const result = await sendMessage(selectedId, newMessage.trim());
			if (result.blocked) {
				toast.add({
					title: "Message blocked",
					description:
						"Your message was blocked for containing prohibited content.",
					type: "warning",
				});
				setNewMessage("");
				setSending(false);
				return;
			}

			setMessages((prev) => [
				...prev,
				{
					id: result.message.id,
					senderId: result.message.senderId,
					content: result.message.content,
					createdAt: result.message.createdAt,
					sender: {
						id: currentUserId,
						name: user.name as string | null,
						image: null,
					},
				},
			]);
			setNewMessage("");

			setConversations((prev) =>
				prev.map((c) =>
					c.conversation.id === selectedId
						? {
								...c,
								conversation: {
									...c.conversation,
									updatedAt: new Date().toISOString(),
									messages: [
										{
											content: result.message.content,
											createdAt: result.message.createdAt,
										},
									],
								},
							}
						: c,
				),
			);
		} catch (err) {
			toast.add({
				title: err instanceof Error ? err.message : "Failed to send message",
				type: "error",
			});
		}
		setSending(false);
	}

	function handleKeyDown(e: React.KeyboardEvent) {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSendMessage();
		}
	}

	return (
		<div className="flex h-[calc(100vh-3.5rem)]">
			<div className="w-80 shrink-0 border-r bg-background">
				<div className="flex h-full flex-col">
					<div className="border-b p-4">
						<h2 className="font-semibold">Messages</h2>
					</div>
					<div className="flex-1 overflow-y-auto">
						{conversations.length === 0 ? (
							<div className="p-8 text-center text-sm text-muted-foreground">
								No conversations yet.
							</div>
						) : (
							conversations.map((conv) => {
								const other = getOtherParticipant(
									conv.conversation.participants,
								);
								const lastMessage = conv.conversation.messages[0];
								const isSelected = conv.conversation.id === selectedId;

								return (
									<button
										key={conv.conversation.id}
										type="button"
										onClick={() =>
											handleSelectConversation(conv.conversation.id)
										}
										className={`flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors hover:bg-muted ${
											isSelected ? "bg-muted" : ""
										}`}
									>
										<Avatar className="size-9">
											<AvatarFallback>
												{getInitials(other?.user.name ?? null)}
											</AvatarFallback>
										</Avatar>
										<div className="min-w-0 flex-1">
											<div className="flex items-center justify-between">
												<span className="text-sm font-medium truncate">
													{other?.user.name ?? "Unknown"}
												</span>
												{lastMessage && (
													<span className="text-xs text-muted-foreground">
														{formatTime(lastMessage.createdAt)}
													</span>
												)}
											</div>
											<div className="flex items-center justify-between">
												<p className="text-xs text-muted-foreground truncate">
													{lastMessage?.content ?? "No messages yet"}
												</p>
												{conv.unreadCount > 0 && (
													<Badge
														variant="default"
														className="ml-1 size-5 shrink-0 justify-center rounded-full text-xs"
													>
														{conv.unreadCount}
													</Badge>
												)}
											</div>
										</div>
									</button>
								);
							})
						)}
					</div>
				</div>
			</div>

			<div className="flex flex-1 flex-col">
				{!selectedId ? (
					<div className="flex flex-1 items-center justify-center text-muted-foreground">
						<p>Select a conversation to start messaging.</p>
					</div>
				) : (
					<>
						<div className="flex items-center gap-3 border-b px-4 py-3">
							{selectedConversation && (
								<>
									<Avatar className="size-8">
										<AvatarFallback>
											{getInitials(
												getOtherParticipant(
													selectedConversation.conversation.participants,
												)?.user.name ?? null,
											)}
										</AvatarFallback>
									</Avatar>
									<span className="font-medium">
										{getOtherParticipant(
											selectedConversation.conversation.participants,
										)?.user.name ?? "Unknown"}
									</span>
								</>
							)}
						</div>

						<div className="flex-1 overflow-y-auto px-4 py-4">
							{loadingMessages ? (
								<div className="space-y-3">
									{[1, 2, 3].map((i) => (
										<Skeleton key={i} className="h-10 w-48" />
									))}
								</div>
							) : error ? (
								<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
									{error}
								</div>
							) : messages.length === 0 ? (
								<div className="py-12 text-center text-sm text-muted-foreground">
									No messages yet. Say hello!
								</div>
							) : (
								<div className="space-y-3">
									{messages.map((msg) => {
										const isMine = msg.senderId === currentUserId;
										return (
											<div
												key={msg.id}
												className={`flex ${isMine ? "justify-end" : "justify-start"}`}
											>
												<div
													className={`max-w-[70%] rounded-lg px-3 py-2 ${
														isMine
															? "bg-primary text-primary-foreground"
															: "bg-muted"
													}`}
												>
													<p className="text-sm whitespace-pre-wrap break-words">
														{msg.content}
													</p>
													<p
														className={`mt-1 text-xs ${
															isMine
																? "text-primary-foreground/70"
																: "text-muted-foreground"
														}`}
													>
														{formatMessageTime(msg.createdAt)}
													</p>
												</div>
											</div>
										);
									})}
									<div ref={messagesEndRef} />
								</div>
							)}
						</div>

						<Separator />

						<div className="flex items-center gap-2 p-4">
							<Input
								value={newMessage}
								onChange={(e) => setNewMessage(e.target.value)}
								onKeyDown={handleKeyDown}
								placeholder="Type a message..."
								disabled={sending}
								className="flex-1"
							/>
							<Button
								onClick={handleSendMessage}
								disabled={sending || !newMessage.trim()}
							>
								{sending ? "Sending..." : "Send"}
							</Button>
						</div>
					</>
				)}
			</div>
		</div>
	);
}
