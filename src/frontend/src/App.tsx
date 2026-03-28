import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  Bot,
  Crown,
  Feather,
  Loader2,
  LogOut,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Paperclip,
  Plus,
  Send,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import {
  Role,
  WritingMode,
  useAddMessage,
  useCreateConversation,
  useDeleteConversation,
  useGetConversation,
  useListConversations,
} from "./hooks/useQueries";

type WritingModeKey =
  | "improve"
  | "summarize"
  | "translate"
  | "fixGrammar"
  | "toneAdjust";

const WRITING_MODES: {
  key: WritingModeKey;
  label: string;
  value: WritingMode;
}[] = [
  { key: "improve", label: "Improve", value: WritingMode.improve },
  { key: "summarize", label: "Summarize", value: WritingMode.summarize },
  { key: "translate", label: "Translate", value: WritingMode.translate },
  { key: "fixGrammar", label: "Fix Grammar", value: WritingMode.fixGrammar },
  { key: "toneAdjust", label: "Tone Adjust", value: WritingMode.toneAdjust },
];

const TYPING_DELAYS = ["0", "0.15", "0.3"] as const;

function getAIResponse(mode: WritingMode, userText: string): string {
  const trimmed = userText.slice(0, 80) + (userText.length > 80 ? "..." : "");
  switch (mode) {
    case WritingMode.improve:
      return `Here's an improved version of your text:\n\n"${trimmed}"\n\nI've enhanced the clarity, flow, and overall readability while preserving your original intent. The phrasing is now more engaging and the structure guides the reader more naturally through your ideas.`;
    case WritingMode.summarize:
      return `Here's a summary:\n\nKey points from your text: The main idea revolves around "${trimmed}". I've condensed the essential information, removing redundancy while keeping all critical details intact.`;
    case WritingMode.translate:
      return `Here's the translation:\n\nYour content has been translated into clear, natural English while maintaining the original tone and meaning. Original context: "${trimmed}"\n\nThe translation preserves idiomatic expressions and cultural nuances where applicable.`;
    case WritingMode.fixGrammar:
      return `Here's the corrected version:\n\nGrammar and punctuation fixes have been applied to: "${trimmed}"\n\nChanges include: subject-verb agreement, proper comma usage, and consistent tense throughout the passage.`;
    case WritingMode.toneAdjust:
      return `Here's the tone-adjusted version:\n\nI've refined the tone of "${trimmed}" to sound more professional and polished. The content now strikes a confident yet approachable balance suitable for business communication.`;
    default:
      return "I've processed your text and here's the result. Let me know if you'd like further adjustments!";
  }
}

function formatTime(timestamp: bigint): string {
  const ms = Number(timestamp / BigInt(1_000_000));
  const date = new Date(ms);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function useScrollToBottom(
  ref: React.RefObject<HTMLDivElement | null>,
  deps: unknown[],
) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional trigger
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

// ─── Login Screen ────────────────────────────────────────────────────────────
function LoginScreen() {
  const { login, isLoggingIn } = useInternetIdentity();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-card rounded-3xl shadow-app p-10 w-full max-w-md text-center"
      >
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center">
            <Feather className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-2xl font-bold text-foreground">
            AI WritePro
          </span>
        </div>
        <h1 className="text-xl font-semibold text-foreground mb-2">
          Welcome back
        </h1>
        <p className="text-muted-foreground text-sm mb-8">
          Sign in to access your AI writing assistant and continue where you
          left off.
        </p>
        <Button
          data-ocid="login.primary_button"
          onClick={login}
          disabled={isLoggingIn}
          className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
        >
          {isLoggingIn ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Signing in...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" /> Sign in to get started
            </>
          )}
        </Button>
        <p className="text-xs text-muted-foreground mt-6">
          Secure authentication powered by Internet Identity
        </p>
      </motion.div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
export default function App() {
  const { identity, isInitializing, clear } = useInternetIdentity();
  const isAuthenticated = !!identity && !identity.getPrincipal().isAnonymous();

  const [activeConvId, setActiveConvId] = useState<bigint | null>(null);
  const [activeMode, setActiveMode] = useState<WritingMode>(
    WritingMode.improve,
  );
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [localMessages, setLocalMessages] = useState<
    Array<{ id: string; role: Role; content: string; mode?: WritingMode }>
  >([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { data: conversations = [], isLoading: convsLoading } =
    useListConversations();
  const { data: activeConversation } = useGetConversation(activeConvId);
  const createConv = useCreateConversation();
  const deleteConv = useDeleteConversation();
  const addMessage = useAddMessage();

  // Sync local messages from fetched conversation
  useEffect(() => {
    if (activeConversation) {
      setLocalMessages(
        activeConversation.messages.map((m) => ({
          id: m.id.toString(),
          role: m.role,
          content: m.content,
          mode: m.writingMode,
        })),
      );
    }
  }, [activeConversation]);

  // Auto-scroll whenever messages or typing state changes
  useScrollToBottom(messagesEndRef, [localMessages.length, isTyping]);

  const handleNewChat = useCallback(async () => {
    try {
      const id = await createConv.mutateAsync("New Conversation");
      setActiveConvId(id);
      setLocalMessages([]);
      setInputText("");
    } catch {
      toast.error("Failed to create conversation");
    }
  }, [createConv]);

  const handleSelectConv = useCallback((id: bigint) => {
    setActiveConvId(id);
    setLocalMessages([]);
    setInputText("");
  }, []);

  const handleDeleteConv = useCallback(
    async (id: bigint, e: React.MouseEvent) => {
      e.stopPropagation();
      try {
        await deleteConv.mutateAsync(id);
        if (activeConvId === id) {
          setActiveConvId(null);
          setLocalMessages([]);
        }
        toast.success("Conversation deleted");
      } catch {
        toast.error("Failed to delete conversation");
      }
    },
    [deleteConv, activeConvId],
  );

  const handleSend = useCallback(async () => {
    if (!inputText.trim() || !activeConvId || isTyping) return;
    const text = inputText.trim();
    setInputText("");

    const userMsgId = `local-${Date.now()}`;
    setLocalMessages((prev) => [
      ...prev,
      { id: userMsgId, role: Role.user, content: text, mode: activeMode },
    ]);

    addMessage.mutate({
      conversationId: activeConvId,
      role: Role.user,
      content: text,
      writingMode: activeMode,
    });

    setIsTyping(true);
    const delay = 1000 + Math.random() * 800;
    setTimeout(() => {
      setIsTyping(false);
      const aiResponse = getAIResponse(activeMode, text);
      const aiMsgId = `local-ai-${Date.now()}`;
      setLocalMessages((prev) => [
        ...prev,
        { id: aiMsgId, role: Role.assistant, content: aiResponse },
      ]);
      addMessage.mutate({
        conversationId: activeConvId,
        role: Role.assistant,
        content: aiResponse,
        writingMode: null,
      });
    }, delay);
  }, [inputText, activeConvId, isTyping, activeMode, addMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const principalShort =
    identity?.getPrincipal().toString().slice(0, 8) ?? "User";
  const activeModeLabel =
    WRITING_MODES.find((m) => m.value === activeMode)?.label ?? "Chat";
  const activeConvTitle =
    activeConversation?.title ??
    (activeConvId ? "Loading..." : "Select a Conversation");

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <Toaster />

      {/* Top Nav */}
      <header className="flex-none h-14 px-6 flex items-center justify-between border-b border-border bg-card/80 backdrop-blur-sm z-10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <Feather className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold text-foreground">AI WritePro</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden sm:block">
            {principalShort}...
          </span>
          <Button
            data-ocid="nav.logout_button"
            variant="ghost"
            size="sm"
            onClick={clear}
            className="text-muted-foreground hover:text-foreground"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Body: sidebar + chat */}
      <div className="flex-1 flex overflow-hidden">
        {/* ── Sidebar ── */}
        <aside
          data-ocid="sidebar.panel"
          className="w-[280px] flex-none flex flex-col overflow-hidden"
          style={{
            background:
              "linear-gradient(180deg, oklch(0.16 0.04 225) 0%, oklch(0.21 0.04 230) 100%)",
          }}
        >
          {/* New Chat */}
          <div className="p-4 pb-2">
            <Button
              data-ocid="sidebar.new_chat_button"
              onClick={handleNewChat}
              disabled={createConv.isPending}
              className="w-full h-10 rounded-xl font-semibold text-sm flex items-center gap-2 text-white"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.55 0.11 187), oklch(0.50 0.10 187))",
              }}
            >
              {createConv.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              New Chat
            </Button>
          </div>

          {/* History */}
          <div className="flex-1 overflow-hidden flex flex-col px-3 pb-2">
            <p
              className="text-[11px] font-semibold uppercase tracking-widest px-2 py-2"
              style={{ color: "oklch(0.73 0.02 230)" }}
            >
              Recent Chats
            </p>
            <ScrollArea className="flex-1 scrollbar-thin">
              {convsLoading ? (
                <div className="space-y-2 px-1">
                  {["a", "b", "c"].map((k) => (
                    <Skeleton
                      key={k}
                      className="h-14 rounded-xl"
                      style={{ background: "oklch(0.22 0.03 225)" }}
                    />
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div
                  data-ocid="sidebar.empty_state"
                  className="flex flex-col items-center justify-center py-10 px-4 text-center"
                >
                  <MessageSquare
                    className="w-8 h-8 mb-3"
                    style={{ color: "oklch(0.45 0.03 225)" }}
                  />
                  <p
                    className="text-sm"
                    style={{ color: "oklch(0.55 0.02 230)" }}
                  >
                    No conversations yet.
                    <br />
                    Start a new chat!
                  </p>
                </div>
              ) : (
                <div className="space-y-1 pr-1">
                  {conversations.map((conv, i) => (
                    <motion.div
                      key={conv.id.toString()}
                      data-ocid={`sidebar.item.${i + 1}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      onClick={() => handleSelectConv(conv.id)}
                      className="group relative flex items-start gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all"
                      style={{
                        background:
                          activeConvId === conv.id
                            ? "oklch(0.55 0.11 187 / 0.15)"
                            : "transparent",
                      }}
                      onMouseEnter={(e) => {
                        if (activeConvId !== conv.id) {
                          (e.currentTarget as HTMLElement).style.background =
                            "oklch(0.22 0.03 225 / 0.6)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (activeConvId !== conv.id) {
                          (e.currentTarget as HTMLElement).style.background =
                            "transparent";
                        }
                      }}
                    >
                      <div
                        className="w-1.5 h-1.5 rounded-full mt-2 flex-none"
                        style={{
                          background:
                            activeConvId === conv.id
                              ? "oklch(0.55 0.11 187)"
                              : "oklch(0.45 0.03 225)",
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-medium truncate"
                          style={{
                            color:
                              activeConvId === conv.id
                                ? "oklch(0.88 0.06 187)"
                                : "oklch(0.92 0 0)",
                          }}
                        >
                          {conv.title}
                        </p>
                        <p
                          className="text-[11px] mt-0.5"
                          style={{ color: "oklch(0.60 0.02 225)" }}
                        >
                          {formatTime(conv.updatedAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-ocid={`sidebar.delete_button.${i + 1}`}
                        onClick={(e) => handleDeleteConv(conv.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-lg transition-opacity hover:bg-white/10"
                        style={{ color: "oklch(0.65 0.02 225)" }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Bottom links */}
          <div
            className="p-3 pt-0 border-t"
            style={{ borderColor: "oklch(0.22 0.03 225)" }}
          >
            <button
              type="button"
              data-ocid="sidebar.upgrade_button"
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-white/5"
              style={{ color: "oklch(0.82 0.06 80)" }}
            >
              <Crown className="w-4 h-4" />
              Upgrade Plan
            </button>
            <button
              type="button"
              data-ocid="sidebar.settings_button"
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-white/5"
              style={{ color: "oklch(0.73 0.02 230)" }}
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
            {/* User row */}
            <div className="flex items-center gap-2.5 px-3 py-2.5 mt-1">
              <Avatar className="w-8 h-8">
                <AvatarFallback
                  className="text-xs font-semibold"
                  style={{ background: "oklch(0.55 0.11 187)", color: "white" }}
                >
                  {principalShort.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p
                  className="text-sm font-medium truncate"
                  style={{ color: "oklch(0.92 0 0)" }}
                >
                  {principalShort}...
                </p>
                <p
                  className="text-[11px]"
                  style={{ color: "oklch(0.60 0.02 225)" }}
                >
                  Free Plan
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* ── Chat Area ── */}
        <main className="flex-1 flex flex-col overflow-hidden p-4">
          {activeConvId ? (
            <div className="flex-1 flex flex-col bg-card rounded-2xl shadow-app overflow-hidden">
              {/* Chat Header */}
              <div className="flex-none px-5 py-4 border-b border-border flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {activeConvTitle}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {activeModeLabel} mode active
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      data-ocid="chat.open_modal_button"
                      variant="ghost"
                      size="sm"
                      className="rounded-lg"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    data-ocid="chat.dropdown_menu"
                  >
                    <DropdownMenuItem
                      data-ocid="chat.delete_button"
                      onClick={() =>
                        activeConvId &&
                        handleDeleteConv(activeConvId, {
                          stopPropagation: () => {},
                        } as React.MouseEvent)
                      }
                      className="text-destructive"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Conversation
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Mode Toolbar */}
              <div className="flex-none px-5 py-3 border-b border-border flex items-center gap-2 overflow-x-auto">
                {WRITING_MODES.map((mode) => (
                  <button
                    type="button"
                    key={mode.key}
                    data-ocid={`mode.${mode.key}.tab`}
                    onClick={() => setActiveMode(mode.value)}
                    className="flex-none px-3.5 py-1.5 rounded-full text-xs font-medium transition-all"
                    style={{
                      background:
                        activeMode === mode.value
                          ? "oklch(0.55 0.11 187)"
                          : "oklch(0.96 0.008 240)",
                      color:
                        activeMode === mode.value
                          ? "white"
                          : "oklch(0.45 0.01 240)",
                      fontWeight: activeMode === mode.value ? "600" : "500",
                    }}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto chat-scrollbar px-5 py-4 space-y-4">
                {localMessages.length === 0 ? (
                  <div
                    data-ocid="chat.empty_state"
                    className="flex flex-col items-center justify-center h-full text-center"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                      <Bot className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground mb-1">
                      Start writing
                    </h3>
                    <p className="text-sm text-muted-foreground max-w-xs">
                      Type a message below. I'll help you{" "}
                      {WRITING_MODES.find(
                        (m) => m.value === activeMode,
                      )?.label.toLowerCase()}{" "}
                      your text.
                    </p>
                  </div>
                ) : (
                  <>
                    <AnimatePresence>
                      {localMessages.map((msg, i) => (
                        <motion.div
                          key={msg.id}
                          data-ocid={`chat.item.${i + 1}`}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25 }}
                          className={`flex items-end gap-2.5 ${
                            msg.role === Role.user
                              ? "flex-row-reverse"
                              : "flex-row"
                          }`}
                        >
                          {msg.role === Role.assistant && (
                            <div
                              className="w-7 h-7 rounded-full flex-none flex items-center justify-center mb-1"
                              style={{ background: "oklch(0.55 0.11 187)" }}
                            >
                              <Bot className="w-3.5 h-3.5 text-white" />
                            </div>
                          )}
                          <div
                            className="max-w-[72%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap"
                            style={
                              msg.role === Role.user
                                ? {
                                    background: "oklch(0.35 0.09 240)",
                                    color: "white",
                                    borderBottomRightRadius: "4px",
                                  }
                                : {
                                    background: "oklch(0.96 0.008 240)",
                                    color: "oklch(0.22 0.02 240)",
                                    borderBottomLeftRadius: "4px",
                                  }
                            }
                          >
                            {msg.content}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {/* Typing indicator */}
                    {isTyping && (
                      <motion.div
                        data-ocid="chat.loading_state"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-end gap-2.5"
                      >
                        <div
                          className="w-7 h-7 rounded-full flex-none flex items-center justify-center"
                          style={{ background: "oklch(0.55 0.11 187)" }}
                        >
                          <Bot className="w-3.5 h-3.5 text-white" />
                        </div>
                        <div
                          className="px-4 py-3 rounded-2xl"
                          style={{
                            background: "oklch(0.96 0.008 240)",
                            borderBottomLeftRadius: "4px",
                          }}
                        >
                          <div className="flex items-center gap-1.5">
                            {TYPING_DELAYS.map((delay) => (
                              <span
                                key={delay}
                                className="w-2 h-2 rounded-full animate-typing"
                                style={{
                                  background: "oklch(0.55 0.11 187)",
                                  animationDelay: `${delay}s`,
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Composer */}
              <div className="flex-none p-4 border-t border-border">
                <div className="flex items-end gap-2 bg-background rounded-2xl border border-border px-4 py-2.5">
                  <button
                    type="button"
                    data-ocid="chat.upload_button"
                    className="flex-none p-1.5 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <textarea
                    ref={inputRef}
                    data-ocid="chat.textarea"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`Type your text to ${WRITING_MODES.find((m) => m.value === activeMode)?.label.toLowerCase()}...`}
                    rows={1}
                    className="flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none min-h-[24px] max-h-[120px] py-1 leading-relaxed"
                    style={{ overflow: "auto" }}
                    onInput={(e) => {
                      const t = e.currentTarget;
                      t.style.height = "auto";
                      t.style.height = `${Math.min(t.scrollHeight, 120)}px`;
                    }}
                  />
                  <button
                    type="button"
                    data-ocid="chat.mic_button"
                    className="flex-none p-1.5 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                  <Button
                    data-ocid="chat.submit_button"
                    onClick={handleSend}
                    disabled={!inputText.trim() || isTyping}
                    className="flex-none h-8 px-4 rounded-full text-sm font-medium text-white transition-all"
                    style={{ background: "oklch(0.55 0.11 187)" }}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground text-center mt-2">
                  Press Enter to send · Shift+Enter for new line
                </p>
              </div>
            </div>
          ) : (
            /* Welcome / empty state */
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="bg-card rounded-3xl shadow-app p-10 max-w-md w-full"
              >
                <div
                  className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center"
                  style={{
                    background:
                      "linear-gradient(135deg, oklch(0.55 0.11 187), oklch(0.50 0.10 187))",
                  }}
                >
                  <Feather className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-xl font-bold text-foreground mb-2">
                  Welcome to AI WritePro
                </h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Your intelligent writing assistant. Create a new chat or
                  select a conversation to get started.
                </p>
                <Button
                  data-ocid="welcome.new_chat_button"
                  onClick={handleNewChat}
                  disabled={createConv.isPending}
                  className="h-10 px-6 rounded-xl font-semibold text-white"
                  style={{ background: "oklch(0.55 0.11 187)" }}
                >
                  {createConv.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Start New Chat
                </Button>
              </motion.div>
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="flex-none py-2 text-center text-[11px] text-muted-foreground border-t border-border">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noreferrer"
          className="hover:text-primary transition-colors"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
