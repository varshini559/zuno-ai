import { generateAnswer } from "../services/aiService.js";
import { retrieveRelevantChunks } from "../services/ragService.js";
import { getAllDocuments } from "../services/documentStore.js";

// Identify whether the user is asking about an uploaded document
function isDocumentQuestion(question) {
    return /\b(document|pdf|file|letter|uploaded|this|that|it|explain|summarize|according to|in the)\b/i
        .test(question);
}

export async function askAI(req, res) {
    try {
        const { question } = req.body;

        if (!question || !question.trim()) {
            return res.status(400).json({
                error: "Please enter a question."
            });
        }

        const documents = getAllDocuments();

        const relevantChunks = retrieveRelevantChunks(question);

        let enhancedQuestion;

        if (relevantChunks.length > 0) {
            // All retrieved chunks belong to ONE document
            const selectedDocumentName = relevantChunks[0].documentName;

            const documentContext = relevantChunks
                .map((chunk, index) => {
                    return `
Source ${index + 1}:
Document: ${chunk.documentName}

Content:
${chunk.text}
`;
                })
                .join("\n\n");

            enhancedQuestion = `
You are Zuno AI, an intelligent document research assistant.

The user has uploaded multiple documents.

IMPORTANT:
You have been provided information from ONLY ONE selected document.

SELECTED DOCUMENT:
${selectedDocumentName}

DOCUMENT CONTEXT:
${documentContext}

USER QUESTION:
${question}

STRICT INSTRUCTIONS:

1. Answer using the selected document's information.
2. Never mix information from another uploaded document.
3. Never use information from unrelated documents.
4. Do not invent facts, dates, amounts, names or conditions.
5. If the retrieved content does not contain the answer,
   clearly say that the information was not found in the
   retrieved sections.
6. Mention the selected document's filename when appropriate.
7. If the user asks about the whole document, explain that
   your answer is based on the retrieved sections.
8. For detailed answers, use headings, bullet points and tables.
9. Highlight important information using bold text.
10. Explain complicated terms in simple language.

Your answer must remain relevant to the selected document.
`;

        } else if (isDocumentQuestion(question)) {

            const availableDocuments = documents
                .map(document => document.name)
                .join(", ");

            enhancedQuestion = `
You are Zuno AI, an intelligent document research assistant.

The user is asking about an uploaded document, but no
relevant document information was retrieved.

Available uploaded documents:
${availableDocuments || "No documents uploaded."}

USER QUESTION:
${question}

IMPORTANT INSTRUCTIONS:

- Do not guess the contents of any document.
- Do not use information from unrelated documents.
- Do not invent facts or details.
- If no documents are uploaded, ask the user to upload one.
- If multiple documents are available and the intended
  document is unclear, ask the user which document they mean.
- Explain that the required information could not be
  retrieved reliably.

Respond politely and naturally.
`;

        } else {

            enhancedQuestion = `
You are Zuno AI, a friendly and intelligent conversational AI assistant.

USER MESSAGE:
${question}

Instructions:

- Respond naturally and conversationally.
- Greet the user warmly when appropriate.
- Respond politely to thanks.
- Answer general questions using your knowledge.
- Do not force every conversation to be about uploaded documents.
- Never pretend that general knowledge came from an uploaded document.
- Use headings, bullet points and tables when useful.
- Keep simple replies concise.
`;
        }

        // Stream the AI response to the frontend
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.setHeader("Transfer-Encoding", "chunked");
        res.setHeader("Cache-Control", "no-cache");

        await generateAnswer(enhancedQuestion, (token) => {
            res.write(token);
        });

        res.end();

    } catch (error) {
        console.error("AI Controller Error:", error.message);

        if (!res.headersSent) {
            res.status(500).json({
                error: "AI could not generate an answer."
            });
        } else {
            res.end();
        }
    }
}