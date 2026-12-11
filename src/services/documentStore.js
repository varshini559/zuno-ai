const documents = [];

export function addDocument(document) {
    documents.push({
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        name: document.name,
        filename: document.filename,
        text: document.text,
        uploadedAt: new Date().toISOString()
    });
}

export function getAllDocuments() {
    return documents;
}

export function clearDocuments() {
    documents.length = 0;
}