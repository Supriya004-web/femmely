import { useEffect, useRef, useState } from "react";
import {
  Heart,
  Send,
  ArrowLeft,
  Sparkles,
  LoaderCircle,
  Plus,
  Menu,
  X,
  MessageCircle,
  Trash2,
  BookOpen,
  FileText,
  AlertCircle,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const CONVERSATION_API = "http://localhost:5000/api/conversations";
const AI_API = "http://127.0.0.1:8000/api/chat";

const welcomeMessage = {
  role: "assistant",
  text: "Hello! ❤️ Welcome to Femmely. You can share your health concerns with me. Aap Hindi, English ya Hinglish mein baat kar sakti hain.",
};

// Reads a response body as JSON without crashing if it is empty or not JSON
const readJson = async (response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

// Calls the Python AI service and returns { reply, emergency, sources }
async function askAI(message, history, medicalContext) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(AI_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
        message,
        history,
        medical_history: medicalContext?.items || [],
        medical_history_other: medicalContext?.other || "",
      }),
      signal: controller.signal,
    });

    const data = await readJson(response);

    if (!response.ok) {
      const detail =
        typeof data.detail === "string"
          ? data.detail
          : "The AI service returned an error.";
      throw new Error(detail);
    }

    if (!data.reply) {
      throw new Error("The AI service sent an empty reply.");
    }

    return {
      reply: data.reply,
      emergency: data.emergency === true,
      sources: Array.isArray(data.sources) ? data.sources : [],
    };
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The AI service took too long to answer. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new Error(
        "Cannot reach the AI service on port 8000. Please make sure it is running."
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function ChatAssistant({ onBack, conversationId: initialConversationId = null, medicalContext = null }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [activeConversationId, setActiveConversationId] =
    useState(initialConversationId);

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [showSidebar, setShowSidebar] = useState(false);
  const [listError, setListError] = useState("");
  const [saveWarning, setSaveWarning] = useState("");

  // Set to true right after we create a chat on screen, so the
  // "load conversation" effect does not overwrite the messages we already show.
  const skipNextLoad = useRef(false);

  const getToken = () => localStorage.getItem("femmelyToken");

  // Fetch all previous conversations
  const fetchConversations = async () => {
    try {
      const token = getToken();

      const response = await fetch(CONVERSATION_API, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(
          data.message || `Server error ${response.status} while loading your chats`
        );
      }

      setConversations(data.conversations || []);
      setListError("");
    } catch (error) {
      console.error("Chat list error:", error);
      setListError(error.message || "Could not load your chats.");
    }
  };

  // Load conversation list when component opens
  useEffect(() => {
    fetchConversations();
  }, []);

  // Load selected conversation messages
  useEffect(() => {
    if (skipNextLoad.current) {
      skipNextLoad.current = false;
      return;
    }

    let cancelled = false;

    const loadConversation = async () => {
      if (!activeConversationId) {
        setMessages([welcomeMessage]);
        setHistoryLoading(false);
        return;
      }

      try {
        setHistoryLoading(true);
        setSaveWarning("");

        const token = getToken();

        const response = await fetch(
          `${CONVERSATION_API}/${activeConversationId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const data = await readJson(response);

        if (!response.ok) {
          throw new Error(
            data.message || `Server error ${response.status} while loading the chat`
          );
        }

        const conversation = data.conversation || data;

        if (!cancelled) {
          setMessages(
            conversation.messages?.length
              ? conversation.messages
              : [welcomeMessage]
          );
        }
      } catch (error) {
        console.error("Conversation loading error:", error);

        if (!cancelled) {
          setMessages([welcomeMessage]);
          setSaveWarning(`Could not load this conversation: ${error.message}`);
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    };

    loadConversation();

    return () => {
      cancelled = true;
    };
  }, [activeConversationId]);

  // Create new conversation
  const createConversation = async (token) => {
    const response = await fetch(CONVERSATION_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });

    const data = await readJson(response);

    if (!response.ok) {
      throw new Error(
        data.message || `Server error ${response.status} while creating the chat`
      );
    }

    const id = data.conversation?._id || data._id;
    if (!id) throw new Error("The server did not return a chat id.");

    return id;
  };

  // Save one message in MongoDB
  const saveMessage = async (
    id,
    role,
    text,
    token,
    emergency = false,
    sources = []
  ) => {
    const response = await fetch(`${CONVERSATION_API}/${id}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        role,
        text,
        emergency,
        // The database stores page as a number, so drop values like "Unknown"
        sources: (Array.isArray(sources) ? sources : []).map((s) => ({
          source: String(s.source || "Unknown"),
          ...(Number.isFinite(Number(s.page)) ? { page: Number(s.page) } : {}),
        })),
      }),
    });

    const data = await readJson(response);

    if (!response.ok) {
      throw new Error(
        data.message || `Server error ${response.status} while saving the message`
      );
    }

    return data;
  };

  // Start a new chat
  const startNewChat = () => {
    if (loading) return;

    setActiveConversationId(null);
    setMessages([welcomeMessage]);
    setInput("");
    setSaveWarning("");
    setShowSidebar(false);
  };

  // Select an old chat
  const selectChat = (id) => {
    if (loading) return;

    setActiveConversationId(id);
    setInput("");
    setShowSidebar(false);
  };

  // Delete a conversation
  const deleteConversation = async (id) => {
    if (loading) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      const token = getToken();

      const response = await fetch(`${CONVERSATION_API}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(
          data.message || `Server error ${response.status} while deleting the chat`
        );
      }

      setConversations((prev) => prev.filter((chat) => chat._id !== id));

      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([welcomeMessage]);
      }
    } catch (error) {
      alert(error.message);
    }
  };

  // Send message
  const handleSend = async (e) => {
    e.preventDefault();

    const userMessage = input.trim();

    if (!userMessage || loading || historyLoading) return;

    const token = getToken();

    if (!token) {
      alert("Please login again.");
      return;
    }

    // Previous messages for the AI (without the welcome text)
    const history = messages
      .filter(
        (msg) =>
          msg !== welcomeMessage &&
          (msg.role === "user" || msg.role === "assistant") &&
          !msg.error
      )
      .slice(-10)
      .map((msg) => ({ role: msg.role, text: msg.text }));

    setMessages((prev) => [...prev, { role: "user", text: userMessage }]);
    setInput("");
    setSaveWarning("");
    setLoading(true);

    // Step 1: get the answer from the AI service
    let ai;
    try {
      ai = await askAI(userMessage, history, medicalContext);
    } catch (error) {
      console.error("AI error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          error: true,
          text: `Sorry, I could not get a reply right now. ${error.message} ❤️`,
        },
      ]);
      setLoading(false);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text: ai.reply,
        emergency: ai.emergency,
        sources: ai.sources,
      },
    ]);

    // Step 2: save the conversation (a failure here does not block the chat)
    try {
      let currentId = activeConversationId;

      if (!currentId) {
        currentId = await createConversation(token);
        skipNextLoad.current = true;
        setActiveConversationId(currentId);
      }

      await saveMessage(currentId, "user", userMessage, token);
      await saveMessage(
        currentId,
        "assistant",
        ai.reply,
        token,
        ai.emergency,
        ai.sources
      );

      await fetchConversations();
    } catch (error) {
      console.error("Save error:", error);
      setSaveWarning(`This conversation could not be saved: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen h-screen bg-[#fff8f7] flex overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${
          showSidebar ? "flex" : "hidden"
        } md:flex w-72 shrink-0 bg-white border-r border-pink-100 flex-col absolute md:relative z-30 h-full`}
      >
        {/* Sidebar Header */}
        <div className="p-5 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-pink-600">Femmely ❤️</h1>

          <button
            onClick={() => setShowSidebar(false)}
            className="md:hidden text-gray-500"
          >
            <X size={22} />
          </button>
        </div>

        {/* New Chat */}
        <div className="px-4">
          <button
            onClick={startNewChat}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 text-white rounded-xl py-3 font-medium disabled:opacity-50"
          >
            <Plus size={19} />
            New Chat
          </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 mt-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Recent Conversations
          </h2>

          {listError ? (
            <p className="text-sm text-red-500 text-center mt-8">{listError}</p>
          ) : conversations.length === 0 ? (
            <p className="text-sm text-gray-400 text-center mt-8">
              No previous chats yet.
            </p>
          ) : (
            <div className="space-y-2">
              {conversations.map((chat) => (
                <div
                  key={chat._id}
                  className={`flex items-center gap-2 rounded-xl p-3 group ${
                    activeConversationId === chat._id
                      ? "bg-pink-100"
                      : "hover:bg-pink-50"
                  }`}
                >
                  <button
                    onClick={() => selectChat(chat._id)}
                    disabled={loading}
                    className="flex-1 min-w-0 flex items-center gap-2 text-left"
                  >
                    <MessageCircle
                      size={17}
                      className="text-pink-500 shrink-0"
                    />

                    <span className="text-sm text-gray-700 truncate">
                      {chat.title || "New Conversation"}
                    </span>
                  </button>

                  <button
                    onClick={() => deleteConversation(chat._id)}
                    disabled={loading}
                    title="Delete conversation"
                    className="text-gray-400 hover:text-red-500 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-pink-100">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-pink-600 text-sm"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>
        </div>
      </aside>

      {/* Main Chat */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Header */}
        <header className="bg-white border-b border-pink-100 p-4 flex items-center gap-4">
          <button
            onClick={() => setShowSidebar(!showSidebar)}
            className="text-gray-600 hover:text-pink-600"
          >
            <Menu size={23} />
          </button>

          <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center text-pink-600">
            <Heart size={22} />
          </div>

          <div>
            <h1 className="font-bold text-gray-800">Femmely AI Assistant</h1>
            <p className="text-xs text-green-600">
              Your personal wellness companion
            </p>
          </div>
        </header>

        {/* Messages */}
        <main className="flex-1 overflow-y-auto p-5">
          <div className="max-w-3xl mx-auto">
            <div className="text-center my-8">
              <Sparkles className="mx-auto text-pink-500 mb-3" size={30} />

              <h2 className="text-2xl font-bold text-gray-800">
                Your Safe Space ❤️
              </h2>

              <p className="text-gray-500 text-sm mt-2">
                Share what's on your mind. You can communicate in Hindi,
                English or Hinglish.
              </p>
            </div>

            <div className="space-y-5 pb-6">
              {historyLoading ? (
                <div className="flex justify-center py-10 text-pink-600">
                  <LoaderCircle className="animate-spin" size={28} />
                  <span className="ml-2">Loading conversation...</span>
                </div>
              ) : (
                messages.map((msg, index) => (
                  <div
                    key={msg._id || index}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] p-4 rounded-2xl ${
                        msg.role === "user"
                          ? "bg-pink-500 text-white rounded-br-none"
                          : msg.error
                          ? "bg-amber-50 text-amber-800 border border-amber-200 rounded-bl-none"
                          : msg.emergency
                          ? "bg-red-50 text-red-800 border-2 border-red-300 shadow-sm rounded-bl-none"
                          : "bg-white text-gray-700 shadow-sm border border-pink-50 rounded-bl-none"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <div className="whitespace-pre-wrap">{msg.text}</div>
                      ) : (
                        <>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              p: ({ children }) => (
                                <p className="mb-3 last:mb-0 leading-7">
                                  {children}
                                </p>
                              ),
                              strong: ({ children }) => (
                                <strong className="font-bold">{children}</strong>
                              ),
                              ul: ({ children }) => (
                                <ul className="list-disc pl-6 mb-3 space-y-2">
                                  {children}
                                </ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="list-decimal pl-6 mb-3 space-y-2">
                                  {children}
                                </ol>
                              ),
                              li: ({ children }) => (
                                <li className="pl-1">{children}</li>
                              ),
                              h1: ({ children }) => (
                                <h1 className="text-xl font-bold mb-3">
                                  {children}
                                </h1>
                              ),
                              h2: ({ children }) => (
                                <h2 className="text-lg font-bold mb-3">
                                  {children}
                                </h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className="font-bold mb-2">{children}</h3>
                              ),
                            }}
                          >
                            {msg.text}
                          </ReactMarkdown>

                          {msg.sources?.length > 0 && (
                            <div className="mt-4 pt-3 border-t border-pink-100">
                              <div className="flex items-center gap-2 mb-2">
                                <BookOpen size={16} className="text-pink-500" />
                                <span className="text-sm font-semibold text-gray-700">
                                  Sources
                                </span>
                              </div>

                              <div className="space-y-2">
                                {msg.sources.map((source, sourceIndex) => (
                                  <div
                                    key={`${source.source}-${source.page}-${sourceIndex}`}
                                    className="text-xs text-gray-500 flex items-center gap-2"
                                  >
                                    <FileText
                                      size={14}
                                      className="text-pink-400"
                                    />
                                    <span>
                                      {source.source}
                                      {source.page ? ` · Page ${source.page}` : ""}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white text-pink-600 shadow-sm border border-pink-50 p-4 rounded-2xl flex items-center gap-2">
                    <LoaderCircle size={18} className="animate-spin" />
                    <span className="text-sm">Femmely is thinking...</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="bg-white border-t border-pink-100 p-4"
        >
          {saveWarning && (
            <div className="max-w-3xl mx-auto mb-3 flex items-start gap-2 text-xs text-red-600 bg-red-50 rounded-xl p-3">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{saveWarning}</span>
            </div>
          )}

          <div className="max-w-3xl mx-auto flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Share your concern..."
              disabled={loading || historyLoading}
              className="flex-1 min-w-0 bg-pink-50 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-pink-300 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading || historyLoading}
              className="bg-pink-600 text-white p-3 rounded-xl disabled:opacity-50"
            >
              {loading ? (
                <LoaderCircle size={20} className="animate-spin" />
              ) : (
                <Send size={20} />
              )}
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-3">
            AI information is not a substitute for professional medical advice.
          </p>
        </form>
      </div>
    </div>
  );
}

export default ChatAssistant;