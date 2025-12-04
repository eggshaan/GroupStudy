"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  FaComments,
  FaCalculator,
  FaFlask,
  FaCode,
  FaBookOpen,
} from "react-icons/fa";
import { FiSend, FiArrowLeft, FiTrash2 } from "react-icons/fi";

type UserLevel = "highschool" | "college";

type ApiChatMessage = {
  id: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    username: string;
  };
};

type ApiGroup = {
  id: string;
  name: string;
  description: string | null;
  subject: string;
  days: string | null;
  time: string | null;
  location: string | null;
  creator: {
    id: string;
    username: string;
    schoolName: string | null;
  };
  members: {
    id: string;
    userId: string;
    groupId: string;
    username?: string | null;
    firstName?: string | null;
  }[];
};

type GroupIconType = "math" | "science" | "cs" | "general";

type GroupListItem = {
  id: string;
  name: string;
  isCreator: boolean;
  isJoined: boolean;
  icon: GroupIconType;
};

// Simple URL matcher for http/https links
const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

function isUrl(segment: string) {
  return /^https?:\/\/[^\s]+$/.test(segment);
}

function renderMessageContent(text: string) {
  const parts = text.split(URL_PATTERN);

  return parts.map((part, idx) => {
    if (isUrl(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 break-words text-orange-200 hover:text-orange-100 dark:text-orange-300 dark:hover:text-orange-200"
        >
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function GroupIcon({ type }: { type: GroupIconType }) {
  const base = "text-orange-500 dark:text-orange-300";
  switch (type) {
    case "math":
      return <FaCalculator className={base} />;
    case "science":
      return <FaFlask className={base} />;
    case "cs":
      return <FaCode className={base} />;
    default:
      return <FaBookOpen className={base} />;
  }
}

function inferSubjectIcon(subject: string | null | undefined): GroupIconType {
  const s = (subject || "").toLowerCase();
  if (s.includes("calc") || s.includes("math") || s.includes("algebra")) {
    return "math";
  }
  if (s.includes("phys") || s.includes("chem") || s.includes("bio")) {
    return "science";
  }
  if (s.includes("cs") || s.includes("comp") || s.includes("prog")) {
    return "cs";
  }
  return "general";
}

function formatTimeLabel(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [userLevel, setUserLevel] = useState<UserLevel>("college");
  const [userName, setUserName] = useState<string>("Student");
  const [collegeName, setCollegeName] = useState<string | null>(null);

  const [groups, setGroups] = useState<GroupListItem[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedGroupName, setSelectedGroupName] = useState<string>("");

  const [messages, setMessages] = useState<ApiChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Load user info from localStorage and joined groups
  useEffect(() => {
    const storedLevel = localStorage.getItem("userLevel") as UserLevel | null;
    const storedName = localStorage.getItem("userName");
    const storedCollege = localStorage.getItem("collegeName");

    if (storedLevel === "highschool" || storedLevel === "college") {
      setUserLevel(storedLevel);
    }
    if (storedName && storedName.trim()) {
      setUserName(storedName);
    }
    if (storedCollege && storedCollege.trim()) {
      setCollegeName(storedCollege);
    }

    async function loadJoinedGroups() {
      try {
        const params = new URLSearchParams();
        if (storedName) params.set("username", storedName);
        if (storedLevel) params.set("userLevel", storedLevel);
        if (storedCollege) params.set("schoolName", storedCollege);

        const res = await fetch(`/api/groups?${params.toString()}`, {
          cache: "no-store",
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          console.error(
            "Failed to load groups for chat. Status:",
            res.status,
            "Body:",
            text
          );
          return;
        }

        const data = await res.json();
        const joinedRaw = (data.joinedGroups as ApiGroup[]) ?? [];

        const list: GroupListItem[] = joinedRaw.map((g) => ({
          id: g.id,
          name: g.name,
          isCreator: g.creator?.username === storedName,
          isJoined: true,
          icon: inferSubjectIcon(g.subject),
        }));

        setGroups(list);

        // If we came from dashboard with a groupId in query, select it
        const fromQuery = searchParams.get("groupId");
        if (fromQuery && list.some((g) => g.id === fromQuery)) {
          setSelectedGroupId(fromQuery);
          const g = list.find((gg) => gg.id === fromQuery);
          if (g) setSelectedGroupName(g.name);
        } else if (list.length > 0) {
          setSelectedGroupId(list[0].id);
          setSelectedGroupName(list[0].name);
        }
      } catch (err) {
        console.error("Failed to load joined groups for chat:", err);
      }
    }

    loadJoinedGroups();
  }, [searchParams]);

  // Fetch messages whenever selected group changes
  useEffect(() => {
    if (!selectedGroupId) return;

    async function loadMessages() {
      setLoadingMessages(true);
      try {
        const res = await fetch(
          `/api/chat/messages?groupId=${selectedGroupId}`,
          {
            cache: "no-store",
          }
        );

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          console.error(
            "Failed to load messages. Status:",
            res.status,
            "Body:",
            text
          );
          return;
        }

        const data = await res.json();
        const msgs = (data.messages as ApiChatMessage[]) ?? [];
        setMessages(msgs);
      } catch (err) {
        console.error("Error loading messages:", err);
      } finally {
        setLoadingMessages(false);
      }
    }

    loadMessages();
  }, [selectedGroupId]);

  const canSend = useMemo(
    () => !!selectedGroupId && !!newMessage.trim() && !sending,
    [selectedGroupId, newMessage, sending]
  );

  const isTyping = !!newMessage.trim() && !sending && !!selectedGroupId;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend || !selectedGroupId) return;

    setSending(true);
    try {
      const payload = {
        groupId: selectedGroupId,
        content: newMessage.trim(),
        username: userName,
        userLevel,
        schoolName: collegeName,
      };

      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.error(
          "Failed to send message. Status:",
          res.status,
          "Body:",
          text
        );
        return;
      }

      const data = await res.json();
      const created = data.message as ApiChatMessage | undefined;
      if (created) {
        setMessages((prev) => [...prev, created]);
        setNewMessage("");
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    if (!messageId) return;
    try {
      const res = await fetch("/api/chat/messages", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageId,
          username: userName,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.error(
          "Failed to delete message. Status:",
          res.status,
          "Body:",
          text
        );
        return;
      }

      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch (err) {
      console.error("Error deleting message:", err);
    }
  }

  function handleSelectGroup(group: GroupListItem) {
    setSelectedGroupId(group.id);
    setSelectedGroupName(group.name);
    setMessages([]);
  }

  const subtitle =
    userLevel === "college"
      ? collegeName || "College student"
      : "High school student";

  const currentGroup = selectedGroupId
    ? groups.find((g) => g.id === selectedGroupId)
    : null;
  const currentUserIsHost = !!currentGroup?.isCreator;

  return (
    <main className="min-h-[calc(100vh-4rem)] px-4 py-6 flex items-center justify-center overflow-x-hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 md:flex-row">
        {/* LEFT: chat navigator */}
        <aside className="w-full md:w-72 md:h-[75vh] flex flex-col rounded-2xl bg-white/85 dark:bg-slate-900/75 shadow-sm p-4 overflow-y-auto">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FaComments className="text-orange-500" />
              <div>
                <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Your chats
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {subtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-orange-500 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <FiArrowLeft size={14} />
              <span>Back to dashboard</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 text-sm">
            {groups.length === 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You haven&apos;t joined any groups yet. Join one from the
                dashboard to start chatting.
              </p>
            )}

            {groups.map((g) => {
              const active = g.id === selectedGroupId;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleSelectGroup(g)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition ${
                    active
                      ? "border-orange-400 bg-orange-50 text-orange-800 dark:border-orange-400 dark:bg-orange-500/10 dark:text-orange-100"
                      : "border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-orange-400 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50/80 dark:bg-slate-800">
                      <GroupIcon type={g.icon} />
                    </div>
                    <p className="font-display font-semibold truncate text-xs">
                      {g.name}
                    </p>
                  </div>
                  {g.isCreator && (
                    <p className="text-[10px] text-orange-600 dark:text-orange-300">
                      You&apos;re the host
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT: main chat area */}
        <section className="flex-1 md:h-[75vh] flex flex-col rounded-2xl bg-white/85 dark:bg-slate-900/75 shadow-sm p-4 md:p-5">
          {/* Header */}
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Group chat
              </p>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                {selectedGroupName || "Select a group to start chatting"}
              </h1>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden rounded-lg bg-slate-50/80 p-3 text-sm dark:bg-slate-950/40">
            {!selectedGroupId && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Choose a group on the left to open its chat.
              </p>
            )}

            {selectedGroupId && loadingMessages && messages.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Loading messages…
              </p>
            )}

            {selectedGroupId && !loadingMessages && messages.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No messages yet. Say hi and start the conversation!
              </p>
            )}

            <div className="space-y-2">
              {messages.map((m, idx) => {
                const isSelf = m.sender.username === userName;
                const canDelete = isSelf || currentUserIsHost;

                const timeLabel = formatTimeLabel(m.createdAt);
                const prev = idx > 0 ? messages[idx - 1] : null;
                const next = idx < messages.length - 1 ? messages[idx + 1] : null;

                const showUsername =
                  !isSelf &&
                  (idx === 0 ||
                    !prev ||
                    prev.sender.username !== m.sender.username);

                // show time only for bottom message in a streak
                const showTime =
                  !next || next.sender.username !== m.sender.username;

                return (
                  <div
                    key={m.id}
                    className={`group relative flex w-full ${
                      isSelf ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`flex max-w-[70%] flex-col ${
                        isSelf ? "items-end" : "items-start"
                      }`}
                    >
                      {showUsername && (
                        <p className="mb-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {m.sender.username}
                        </p>
                      )}

                      {/* Bubble row with internal padding for trash icon */}
                      <div
                        className={`relative flex items-center ${
                          isSelf ? "pr-6" : "pl-6"
                        }`}
                      >
                        <div
                          className={`rounded-lg px-3 py-2 text-sm shadow-sm ${
                            isSelf
                              ? "bg-orange-500 text-white rounded-br-sm"
                              : "bg-white text-slate-800 rounded-bl-sm dark:bg-slate-900 dark:text-slate-100"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {renderMessageContent(m.content)}
                          </p>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(m.id)}
                            className={`pointer-events-auto absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-transform transition-opacity rounded-full border border-slate-400/90 bg-white/80 p-1.5 text-slate-500 shadow-sm hover:border-orange-500 hover:text-orange-600 dark:border-slate-500 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-orange-400 dark:hover:text-orange-300 ${
                              isSelf ? "right-0" : "left-0"
                            }`}
                            aria-label="Delete message"
                          >
                            <FiTrash2 size={12} />
                          </button>
                        )}
                      </div>

                      {showTime && timeLabel && (
                        <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                          {timeLabel}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div ref={messagesEndRef} />
          </div>

          {/* Typing indicator bar at bottom of chat box */}
          {isTyping && selectedGroupId && (
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white/90 px-3 py-1 text-[11px] text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300">
              <span className="font-medium">{userName}</span>
              <span>is typing</span>
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" />
                <span
                  className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce"
                  style={{ animationDelay: "0.15s" }}
                />
                <span
                  className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce"
                  style={{ animationDelay: "0.3s" }}
                />
              </div>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950/60"
          >
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={
                selectedGroupId
                  ? "Type a message..."
                  : "Select a group to start chatting"
              }
              disabled={!selectedGroupId}
              className="flex-1 bg-transparent px-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
            />

            <button
              type="submit"
              disabled={!canSend}
              className="group inline-flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 disabled:cursor-not-allowed disabled:bg-orange-300"
              aria-label="Send message"
            >
              {sending ? (
                <FiSend size={14} className="animate-pulse" />
              ) : (
                <FiSend
                  size={14}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
