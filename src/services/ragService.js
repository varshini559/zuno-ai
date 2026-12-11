import { getAllDocuments } from "./documentStore.js";

// Divide document text into smaller chunks
function splitIntoChunks(text, chunkSize = 1000, overlap = 200) {
    const chunks = [];

    for (let i = 0; i < text.length; i += chunkSize - overlap) {
        const chunk = text.slice(i, i + chunkSize).trim();

        if (chunk) {
            chunks.push(chunk);
        }
    }

    return chunks;
}

// Remove common words that do not help identify a document
function getQuestionWords(question) {
    const stopWords = new Set([
        "the", "and", "for", "are", "was", "were",
        "you", "your", "this", "that", "with", "from",
        "what", "when", "where", "which", "who",
        "how", "why", "can", "could", "would",
        "should", "have", "has", "had", "does",
        "did", "about", "please", "tell", "me",
        "explain", "describe", "give", "show",
        "document", "file", "pdf", "letter",
        "say", "summarize", "summary", "contents"
    ]);

    return [
        ...new Set(
            question
                .toLowerCase()
                .split(/\W+/)
                .filter(word =>
                    word.length > 2 && !stopWords.has(word)
                )
        )
    ];
}

// Identify general questions about an uploaded document
function isDocumentReference(question) {
    return /\b(this|that|it|document|pdf|file|letter|uploaded|explain|summarize|summary|contents|say)\b/i
        .test(question);
}

// Score documents against the user's question
function scoreDocument(document, questionWords) {
    const text = document.text.toLowerCase();
    const filename = document.name.toLowerCase();

    let score = 0;

    for (const word of questionWords) {
        if (filename.includes(word)) {
            score += 20;
        }

        if (text.includes(word)) {
            score += 10;
        }
    }

    return score;
}

// Retrieve relevant content from one document only
export function retrieveRelevantChunks(question) {
    const documents = getAllDocuments();

    if (documents.length === 0) {
        return [];
    }

    const questionWords = getQuestionWords(question);

    // Identify the best matching document
    const rankedDocuments = documents
        .map((document, index) => ({
            document,
            index,
            score: scoreDocument(document, questionWords)
        }))
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return b.index - a.index;
        });

    let selectedDocument;

    if (rankedDocuments[0].score > 0) {
        selectedDocument = rankedDocuments[0].document;
    } else if (isDocumentReference(question)) {
        selectedDocument = documents[documents.length - 1];
    } else {
        return [];
    }

    // Split only the selected document
    const chunks = splitIntoChunks(selectedDocument.text);

    const results = chunks.map((chunk, index) => {
        const lowerChunk = chunk.toLowerCase();

        let score = 0;

        for (const word of questionWords) {
            if (lowerChunk.includes(word)) {
                score++;
            }
        }

        return {
            documentName: selectedDocument.name,
            chunkIndex: index,
            text: chunk,
            score
        };
    });

    // For broad questions, provide the beginning of the
    // selected document even when no keywords match.
    if (questionWords.length === 0) {
        return results.slice(0, 10);
    }

    const relevantResults = results
        .filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

    // Important fallback:
    // Do not return empty results for general document questions.
    if (relevantResults.length === 0 && isDocumentReference(question)) {
        return results.slice(0, 10);
    }

    return relevantResults;
}