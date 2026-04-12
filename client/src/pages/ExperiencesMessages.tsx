import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";

import api from "@/lib/api";
import { GlassmorphicCard } from "../components/GlassmorphicCard";
import {
  AuthPrompt,
  ExperienceShell,
  ProfileAvatar,
  getErrorMessage,
} from "../components/experiences/ExperienceShell";
import { useAuth } from "@/contexts/AuthContext";
import type { CommunityConversation, CommunityProfile } from "@/lib/community";

type BannerState = { type: "error" | "success"; message: string } | null;

function readRecipientFromLocation(location: string) {
  const query = location.split("?")[1] || "";
  return new URLSearchParams(query).get("recipient") || "";
}

export default function ExperiencesMessages() {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const queryRecipient = useMemo(() => readRecipientFromLocation(location), [location]);
  const [conversations, setConversations] = useState<CommunityConversation[]>([]);
  const [people, setPeople] = useState<CommunityProfile[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [messageForm, setMessageForm] = useState({
    recipientUserId: "",
    content: "",
  });
  const [loading, setLoading] = useState(true);
  const [messageBusy, setMessageBusy] = useState(false);
  const [banner, setBanner] = useState<BannerState>(null);
  const loginHref = `/login?redirect=${encodeURIComponent(location || "/experiences/messages")}`;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      setConversations([]);
      setPeople([]);
      return;
    }

    let mounted = true;
    setLoading(true);

    void Promise.all([
      api.get<{ conversations: CommunityConversation[] }>("/community/threads/messages", {
        params: { limit: 12 },
      }),
      api.get<{ people: CommunityProfile[] }>("/community/threads/people", {
        params: { limit: 12 },
      }),
    ])
      .then(([messagesRes, peopleRes]) => {
        if (!mounted) {
          return;
        }

        const nextConversations = messagesRes.data.conversations || [];
        const nextPeople = peopleRes.data.people || [];
        setConversations(nextConversations);
        setPeople(nextPeople);

        const firstRecipient =
          queryRecipient ||
          nextConversations[0]?.participant.userId ||
          nextPeople[0]?.userId ||
          "";
        setSelectedConversationId(firstRecipient);
        setMessageForm(current => ({
          ...current,
          recipientUserId: current.recipientUserId || firstRecipient,
        }));
      })
      .catch(error => {
        if (mounted) {
          setBanner({
            type: "error",
            message: getErrorMessage(error, "Failed to load messages."),
          });
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [isAuthenticated, queryRecipient]);

  useEffect(() => {
    if (!queryRecipient) {
      return;
    }

    setSelectedConversationId(queryRecipient);
    setMessageForm(current => ({ ...current, recipientUserId: queryRecipient }));
  }, [queryRecipient]);

  const allProfiles = useMemo(() => {
    const map = new Map<string, CommunityProfile>();

    for (const conversation of conversations) {
      map.set(conversation.participant.userId, conversation.participant);
    }
    for (const profile of people) {
      map.set(profile.userId, profile);
    }

    return Array.from(map.values());
  }, [conversations, people]);

  const selectedConversation = conversations.find(
    conversation => conversation.participant.userId === selectedConversationId
  );
  const selectedRecipient =
    selectedConversation?.participant ||
    allProfiles.find(profile => profile.userId === messageForm.recipientUserId) ||
    null;

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!messageForm.recipientUserId || !messageForm.content.trim()) {
      setBanner({
        type: "error",
        message: "Choose someone and write a message before sending it.",
      });
      return;
    }

    setMessageBusy(true);
    try {
      await api.post("/community/threads/messages", {
        recipientUserId: messageForm.recipientUserId,
        content: messageForm.content.trim(),
      });
      const { data } = await api.get<{ conversations: CommunityConversation[] }>(
        "/community/threads/messages",
        {
          params: { limit: 12 },
        }
      );
      setConversations(data.conversations || []);
      setSelectedConversationId(messageForm.recipientUserId);
      setMessageForm(current => ({ ...current, content: "" }));
      setBanner({ type: "success", message: "Message sent." });
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not send the message."),
      });
    } finally {
      setMessageBusy(false);
    }
  };

  return (
    <ExperienceShell
      active="messages"
      eyebrow="Direct messages"
      title="Private conversations now have their own page."
      description="Keep coaching chats and one-to-one conversations away from the public feed while still making them easy to open from people and profile pages."
    >
      {banner && (
        <div
          className={`rounded-[24px] border px-5 py-4 text-sm ${
            banner.type === "success"
              ? "border-[#CCFF00]/20 bg-[#CCFF00]/10 text-[#ECFF99]"
              : "border-rose-400/20 bg-rose-400/10 text-rose-100"
          }`}
        >
          {banner.message}
        </div>
      )}

      {!isAuthenticated && (
        <AuthPrompt
          title="Messages are available after sign-in."
          description="Open a direct conversation, choose a recipient, and keep private chats separate from the main feed."
          loginHref={loginHref}
        />
      )}

      {isAuthenticated && (
        <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
          <GlassmorphicCard variant="subtle" className="rounded-[30px] p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
              Conversations
            </p>
            <div className="mt-5 space-y-3">
              {loading &&
                Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="glass-card h-20 animate-pulse rounded-2xl" />
                ))}

              {!loading &&
                conversations.map(conversation => (
                  <button
                    key={conversation.participant.userId}
                    type="button"
                    onClick={() => {
                      setSelectedConversationId(conversation.participant.userId);
                      setMessageForm(current => ({
                        ...current,
                        recipientUserId: conversation.participant.userId,
                      }));
                    }}
                    className={`w-full rounded-2xl border px-4 py-4 text-left ${
                      selectedConversationId === conversation.participant.userId
                        ? "border-[#CCFF00]/20 bg-[#CCFF00]/10"
                        : "border-white/8 bg-black/20"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <ProfileAvatar profile={conversation.participant} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">
                          {conversation.participant.displayName}
                        </p>
                        <p className="mt-1 truncate text-sm text-white/50">
                          {conversation.lastMessage?.content || "Open conversation"}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          </GlassmorphicCard>

          <GlassmorphicCard variant="subtle" className="rounded-[30px] p-5 md:p-6">
            <form onSubmit={sendMessage} className="space-y-5">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
                  Compose message
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
                  <select
                    value={messageForm.recipientUserId}
                    onChange={event => {
                      setSelectedConversationId(event.target.value);
                      setMessageForm(current => ({
                        ...current,
                        recipientUserId: event.target.value,
                      }));
                    }}
                    className="glass-input w-full px-4 py-3 text-sm text-white"
                  >
                    <option value="">Choose a recipient</option>
                    {allProfiles.map(profile => (
                      <option key={profile.userId} value={profile.userId}>
                        {profile.displayName} (@{profile.username})
                      </option>
                    ))}
                  </select>
                  {selectedRecipient && (
                    <Link
                      href={`/experiences/profile/${selectedRecipient.username}`}
                      className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                    >
                      View profile
                    </Link>
                  )}
                </div>
              </div>

              <div className="rounded-[26px] border border-white/8 bg-black/20 p-4">
                <div className="flex items-center gap-3">
                  {selectedRecipient ? (
                    <>
                      <ProfileAvatar profile={selectedRecipient} />
                      <div>
                        <p className="font-semibold text-white">
                          {selectedRecipient.displayName}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                          @{selectedRecipient.username}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-white/45">
                      Choose a person to start a conversation.
                    </p>
                  )}
                </div>

                <div className="mt-5 max-h-[22rem] space-y-3 overflow-y-auto">
                  {(selectedConversation?.messages || []).map(message => (
                    <div
                      key={message._id}
                      className={`rounded-2xl px-4 py-3 text-sm ${
                        message.isOwn
                          ? "ml-8 border border-[#CCFF00]/20 bg-[#CCFF00]/10 text-white"
                          : "mr-8 border border-white/8 bg-white/[0.04] text-white/70"
                      }`}
                    >
                      {message.content}
                    </div>
                  ))}
                  {selectedRecipient && !selectedConversation?.messages.length && (
                    <p className="text-sm text-white/45">
                      No messages yet. Start the conversation here.
                    </p>
                  )}
                </div>
              </div>

              <textarea
                value={messageForm.content}
                onChange={event =>
                  setMessageForm(current => ({
                    ...current,
                    content: event.target.value,
                  }))
                }
                placeholder="Write a direct message..."
                className="glass-input min-h-[120px] w-full px-4 py-3 text-sm text-white placeholder-white/25"
              />

              <button
                type="submit"
                disabled={messageBusy}
                className="btn-primary w-full disabled:opacity-60"
              >
                {messageBusy ? "Sending..." : "Send message"}
              </button>
            </form>
          </GlassmorphicCard>
        </div>
      )}
    </ExperienceShell>
  );
}
