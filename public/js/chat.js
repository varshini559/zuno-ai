const sendButton = document.getElementById("sendButton");
const questionInput = document.getElementById("questionInput");
const chatMessages = document.getElementById("chatMessages");

const questionCount = document.getElementById("questionCount");
const analysisCount = document.getElementById("analysisCount");

// Restore saved dashboard counts
let totalQuestions = Number(
    localStorage.getItem("zunoQuestionCount")
) || 0;

let totalAnalyses = Number(
    localStorage.getItem("zunoAnalysisCount")
) || 0;

if (questionCount) {
    questionCount.textContent = totalQuestions;
}

if (analysisCount) {
    analysisCount.textContent = totalAnalyses;
}

async function sendMessage() {
    const question = questionInput.value.trim();

    if (!question || sendButton.disabled) return;

    const userMessage = document.createElement("div");
    userMessage.className = "user-message";
    userMessage.textContent = "You: " + question;
    chatMessages.appendChild(userMessage);

    questionInput.value = "";

    const aiMessage = document.createElement("div");
    aiMessage.className = "ai-message";

    const aiLabel = document.createElement("strong");
    aiLabel.textContent = "Zuno AI:";

    const answerText = document.createElement("div");
    answerText.className = "markdown-answer";

    aiMessage.appendChild(aiLabel);
    aiMessage.appendChild(answerText);
    chatMessages.appendChild(aiMessage);

    sendButton.disabled = true;

    // Count submitted questions
    totalQuestions++;

    localStorage.setItem(
        "zunoQuestionCount",
        totalQuestions
    );

    if (questionCount) {
        questionCount.textContent = totalQuestions;
    }

    let fullAnswer = "";

    try {
        const response = await fetch("/api/ai/ask", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ question })
        });

        if (!response.ok) {
            throw new Error("AI could not generate a response.");
        }

        if (!response.body) {
            throw new Error("Response stream unavailable.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { value, done } = await reader.read();

            if (done) break;

            fullAnswer += decoder.decode(value, {
                stream: true
            });

            answerText.innerHTML = DOMPurify.sanitize(
                marked.parse(fullAnswer)
            );
        }

        fullAnswer += decoder.decode();

        answerText.innerHTML = DOMPurify.sanitize(
            marked.parse(fullAnswer)
        );

        // Count successfully completed AI responses
        totalAnalyses++;

        localStorage.setItem(
            "zunoAnalysisCount",
            totalAnalyses
        );

        if (analysisCount) {
            analysisCount.textContent = totalAnalyses;
        }

    } catch (error) {
        answerText.textContent = "Error: " + error.message;

    } finally {
        sendButton.disabled = false;
        questionInput.focus();
    }

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

sendButton.addEventListener("click", sendMessage);

questionInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});