export async function generateAnswer(question, onToken) {
    try {
        const response = await fetch(
            "http://localhost:11434/api/generate",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "llama3.2:3b",

                    prompt: `You are MindVault AI, an intelligent document research assistant.

YOUR RESPONSE STYLE:

1. Keep answers clear, concise, and easy to understand.
2. Avoid long essay-style paragraphs.
3. Use headings and bullet points to organize information.
4. Use tables whenever they make information easier to understand, especially for comparisons, lists, and structured details.
5. Highlight important facts, numbers, dates, names, and deadlines using bold text.
6. Explain technical or difficult terms in simple language.
7. Start with the direct answer instead of a long introduction.
8. Avoid repeating the same information.
9. Include only information relevant to the user's question.
10. Use a short summary or key takeaway when helpful.
11. If information is missing, clearly say so. Never invent facts.
12. When answering from documents, mention the source document name.
13. Use emojis moderately and naturally.

FORMATTING EXAMPLE:

### Key Information

| Item | Details |
|---|---|
| Name | Example |
| Date | Example date |
| Status | Example status |

### Important Points
- First important point.
- Second important point.
- Third important point.

### Summary
A short explanation in 1–2 sentences.

Do not force every answer into a table. Choose the format that makes the answer easiest to understand.

USER QUESTION AND DOCUMENT CONTEXT:
${question}

Your response:`,

                    stream: true
                })
            }
        );

        if (!response.ok) {
            throw new Error("Ollama could not generate a response");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        let buffer = "";

        while (true) {
            const { value, done } = await reader.read();

            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split("\n");
            buffer = lines.pop();

            for (const line of lines) {
                if (!line.trim()) continue;

                const data = JSON.parse(line);

                if (data.response) {
                    onToken(data.response);
                }
            }
        }

        if (buffer.trim()) {
            const data = JSON.parse(buffer);

            if (data.response) {
                onToken(data.response);
            }
        }

    } catch (error) {
        console.error("AI Streaming Error:", error.message);
        throw error;
    }
}