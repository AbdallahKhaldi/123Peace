import React, { useState, useRef, useEffect } from "react";
import { Paperclip, Send, X, MessageCircle, Minimize2, File } from "lucide-react";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! How can I help you today?", timestamp: new Date() },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState([]);
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const newFiles = files.map((file) => ({
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    }));
    setAttachedFiles((prev) => [...prev, ...newFiles]);
  };

  const removeFile = (index) => {
    setAttachedFiles((prev) => {
      const updated = [...prev];
      if (updated[index].preview) {
        URL.revokeObjectURL(updated[index].preview);
      }
      updated.splice(index, 1);
      return updated;
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  async function sendMessage() {
    if (!input.trim() && attachedFiles.length === 0) return;

    const newMsg = {
      role: "user",
      content: input,
      files: attachedFiles.map((f) => ({ name: f.name, size: f.size, type: f.type })),
      timestamp: new Date(),
    };
    const newMessages = [...messages, newMsg];
    setMessages(newMessages);
    setInput("");
    setIsSending(true);

    try {
      // Prepare FormData for file upload
      const formData = new FormData();
      formData.append("messages", JSON.stringify(newMessages));
      attachedFiles.forEach((fileObj) => {
        formData.append("files", fileObj.file);
      });

      const res = await fetch("http://localhost:5001/api/chat", {
        method: "POST",
        body: formData,
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to send message");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullReply = "";

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "", timestamp: new Date() },
      ]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        fullReply += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: "assistant",
            content: fullReply,
            timestamp: new Date(),
          };
          return copy;
        });
      }

      // Clear attached files after sending
      attachedFiles.forEach((f) => {
        if (f.preview) URL.revokeObjectURL(f.preview);
      });
      setAttachedFiles([]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (!open) {
    return (
      <div
        style={{
          position: "fixed",
          bottom: "80px",
          left: "20px",
          zIndex: 9999,
        }}
      >
        <button
          onClick={() => setOpen(true)}
          style={{
            width: 60,
            height: 60,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            border: "none",
            boxShadow: "0 4px 20px rgba(102, 126, 234, 0.4)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "all 0.3s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "scale(1.1)";
            e.currentTarget.style.boxShadow = "0 6px 24px rgba(102, 126, 234, 0.5)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
            e.currentTarget.style.boxShadow = "0 4px 20px rgba(102, 126, 234, 0.4)";
          }}
        >
          <MessageCircle size={28} />
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: "80px",
        left: "20px",
        zIndex: 9999,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div
        style={{
          width: 380,
          height: minimized ? "auto" : 550,
          background: "#ffffff",
          borderRadius: 16,
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          transition: "all 0.3s ease",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: "rgba(255, 255, 255, 0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
              }}
            >
              🤖
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>AI Assistant</div>
              <div style={{ fontSize: 12, opacity: 0.9 }}>Online</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setMinimized(!minimized)}
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                border: "none",
                borderRadius: 6,
                width: 32,
                height: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "white",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.3)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)")}
            >
              <Minimize2 size={16} />
            </button>
            <button
              onClick={() => setOpen(false)}
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                border: "none",
                borderRadius: 6,
                width: 32,
                height: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "white",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.3)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)")}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {!minimized && (
          <>
            {/* Messages */}
            <div
              style={{
                flex: 1,
                padding: "20px",
                overflowY: "auto",
                background: "#f8f9fa",
              }}
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: m.role === "user" ? "flex-end" : "flex-start",
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      maxWidth: "75%",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <div
                      style={{
                        padding: "12px 16px",
                        borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                        background: m.role === "user"
                          ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                          : "white",
                        color: m.role === "user" ? "white" : "#2d3748",
                        fontSize: 14,
                        lineHeight: 1.5,
                        wordWrap: "break-word",
                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
                      }}
                    >
                      {m.content}
                      {m.files && m.files.length > 0 && (
                        <div style={{ marginTop: 8, fontSize: 12, opacity: 0.9 }}>
                          {m.files.map((file, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                marginTop: 4,
                              }}
                            >
                              <File size={14} />
                              {file.name} ({formatFileSize(file.size)})
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "#718096",
                        textAlign: m.role === "user" ? "right" : "left",
                        paddingLeft: m.role === "user" ? 0 : 8,
                        paddingRight: m.role === "user" ? 8 : 0,
                      }}
                    >
                      {formatTime(m.timestamp)}
                    </div>
                  </div>
                </div>
              ))}
              {isSending && (
                <div style={{ display: "flex", gap: 4, padding: "12px 16px" }}>
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#cbd5e0",
                      animation: "bounce 1.4s infinite ease-in-out both",
                      animationDelay: "-0.32s",
                    }}
                  />
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#cbd5e0",
                      animation: "bounce 1.4s infinite ease-in-out both",
                      animationDelay: "-0.16s",
                    }}
                  />
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#cbd5e0",
                      animation: "bounce 1.4s infinite ease-in-out both",
                    }}
                  />
                </div>
              )}
              <div ref={chatEndRef}></div>
            </div>

            {/* File Attachments Preview */}
            {attachedFiles.length > 0 && (
              <div
                style={{
                  padding: "12px 20px",
                  background: "white",
                  borderTop: "1px solid #e2e8f0",
                  maxHeight: 120,
                  overflowY: "auto",
                }}
              >
                {attachedFiles.map((fileObj, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "8px 12px",
                      background: "#f7fafc",
                      borderRadius: 8,
                      marginBottom: 8,
                    }}
                  >
                    {fileObj.preview ? (
                      <img
                        src={fileObj.preview}
                        alt={fileObj.name}
                        style={{
                          width: 40,
                          height: 40,
                          objectFit: "cover",
                          borderRadius: 6,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          background: "#e2e8f0",
                          borderRadius: 6,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <File size={20} color="#718096" />
                      </div>
                    )}
                    <div style={{ flex: 1, fontSize: 13 }}>
                      <div
                        style={{
                          color: "#2d3748",
                          fontWeight: 500,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {fileObj.name}
                      </div>
                      <div style={{ color: "#718096", fontSize: 12 }}>
                        {formatFileSize(fileObj.size)}
                      </div>
                    </div>
                    <button
                      onClick={() => removeFile(idx)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 4,
                        color: "#718096",
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input Area */}
            <div
              style={{
                padding: "16px 20px",
                background: "white",
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "flex-end",
                }}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  multiple
                  style={{ display: "none" }}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSending}
                  style={{
                    background: "#f7fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    width: 40,
                    height: 40,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: isSending ? "not-allowed" : "pointer",
                    color: "#4a5568",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSending) {
                      e.currentTarget.style.background = "#edf2f7";
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#f7fafc";
                  }}
                >
                  <Paperclip size={18} />
                </button>
                <div
                  style={{
                    flex: 1,
                    background: "#f7fafc",
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <input
                    style={{
                      flex: 1,
                      border: "none",
                      background: "transparent",
                      padding: "10px 14px",
                      outline: "none",
                      fontSize: 14,
                      color: "#2d3748",
                    }}
                    type="text"
                    placeholder="Type a message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    disabled={isSending}
                  />
                </div>
                <button
                  onClick={sendMessage}
                  disabled={isSending || (!input.trim() && attachedFiles.length === 0)}
                  style={{
                    background: isSending || (!input.trim() && attachedFiles.length === 0)
                      ? "#cbd5e0"
                      : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    color: "white",
                    border: "none",
                    borderRadius: 10,
                    width: 40,
                    height: 40,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: isSending || (!input.trim() && attachedFiles.length === 0)
                      ? "not-allowed"
                      : "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% {
            transform: scale(0);
          }
          40% {
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
}
