
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  MessageCircle,
  Trash2,
  LoaderCircle,
} from "lucide-react";

function ChatHistory({ onBack, onSelectConversation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem("femmelyToken");

      const response = await fetch(
        "http://localhost:5000/api/conversations",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load chats");
      }

      setConversations(data.conversations || []);
    } catch (err) {
      console.error("Chat history error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  const deleteConversation = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("femmelyToken");

      const response = await fetch(
        `http://localhost:5000/api/conversations/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete chat");
      }

      setConversations((prev) =>
        prev.filter((chat) => chat._id !== id)
      );
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#fff8f7]">
      <header className="bg-white border-b border-pink-100 p-5 flex items-center gap-4">
        <button onClick={onBack} className="text-gray-600">
          <ArrowLeft size={22} />
        </button>

        <div>
          <h1 className="text-xl font-bold text-gray-800">
            Chat History
          </h1>
          <p className="text-sm text-gray-500">
            Your previous conversations
          </p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-5 md:p-8">
        {loading ? (
          <div className="flex justify-center py-16 text-pink-600">
            <LoaderCircle className="animate-spin" size={30} />
          </div>
        ) : error ? (
          <p className="text-center text-red-500 py-10">
            {error}
          </p>
        ) : conversations.length === 0 ? (
          <div className="text-center bg-white rounded-2xl p-10 border border-pink-100">
            <MessageCircle
              size={40}
              className="mx-auto text-pink-400 mb-4"
            />
            <h2 className="font-bold text-gray-800">
              No conversations yet
            </h2>
            <p className="text-gray-500 text-sm mt-2">
              Your saved conversations will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {conversations.map((chat) => (
              <div
                key={chat._id}
                className="bg-white border border-pink-100 rounded-2xl p-5 flex items-center justify-between gap-3 shadow-sm"
              >
                <button
                  onClick={() => onSelectConversation(chat._id)}
                  className="flex-1 text-left min-w-0"
                >
                  <h3 className="font-semibold text-gray-800 truncate">
                    {chat.title}
                  </h3>

                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(chat.updatedAt).toLocaleString()}
                  </p>
                </button>

                <button
                  onClick={() => deleteConversation(chat._id)}
                  className="text-red-400 hover:text-red-600 p-2"
                  title="Delete conversation"
                >
                  <Trash2 size={19} />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default ChatHistory;
