import { useState } from "react";

function ChatBox() {
    const [messages, setMessages] = useState([
        {
            sender: "ai",
            text: "Hello! I can help you understand your uploaded document. Ask me anything about it."
        }
    ]);

    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    const handleSend = async () => {
        if (input.trim() === "") return;

        const docId = localStorage.getItem("current_doc_id");
        if (!docId) {
            alert("No document found! Please upload a document first.");
            return;
        }

        const userQuestion = input.trim();
        const userMessage = {
            sender: "user",
            text: userQuestion
        };

        setMessages((prevMessages) => [...prevMessages, userMessage]);
        setInput("");
        setIsTyping(true);

        try {
            const response = await fetch(`http://127.0.0.1:8000/chat?doc_id=${docId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    question: userQuestion
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || "Failed to get AI response");
            }

            const data = await response.json();

            const aiMessage = {
                sender: "ai",
                text: data.answer
            };

            setMessages((prevMessages) => [...prevMessages, aiMessage]);
        } catch (error) {
            console.error("Chat API error:", error);
            const errorMessage = {
                sender: "ai",
                text: `⚠️ Error: ${error.message}`
            };
            setMessages((prevMessages) => [...prevMessages, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };

    return (
        <section className="py-24">
            <div className="max-w-7xl mx-auto">
                <div className="w-full bg-white rounded-2xl shadow-lg border border-gray-200 p-8">

                    <h2 className="text-3xl font-bold text-gray-800 mb-6">
                        💬 Chat With Document
                    </h2>

                    {/* Chat Area */}
                    <div className="h-[450px] overflow-y-auto space-y-4 mb-6 pr-2">

                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={
                                    message.sender === "user"
                                        ? "bg-blue-600 text-white p-4 rounded-xl max-w-[80%] ml-auto"
                                        : "bg-gray-100 text-gray-700 p-4 rounded-xl max-w-[80%]"
                                }
                            >
                                <p className="whitespace-pre-wrap">{message.text}</p>
                            </div>
                        ))}

                        {isTyping && (
                            <div className="bg-gray-100 text-gray-700 p-4 rounded-xl max-w-[80%]">
                                <p>🤖 AI is thinking...</p>
                            </div>
                        )}

                    </div>

                    {/* Input Area */}
                    <div className="flex flex-col sm:flex-row gap-3">

                        <input
                            type="text"
                            placeholder="Ask something about your document..."
                            value={input}
                            disabled={isTyping}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !isTyping) {
                                    handleSend();
                                }
                            }}
                            className="flex-1 border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                        />

                        <button
                            onClick={handleSend}
                            disabled={isTyping}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl transition duration-300 disabled:bg-gray-400"
                        >
                            {isTyping ? "Sending..." : "Send"}
                        </button>

                    </div>

                </div>
            </div>
        </section>
    );
}

export default ChatBox;