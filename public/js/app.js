const documentInput = document.getElementById("documentInput");
const uploadButton = document.getElementById("uploadButton");

const documentCount = document.getElementById("documentCount");

// Summary elements
const summaryDocumentSelect = document.getElementById("summaryDocumentSelect");
const generateSummaryButton = document.getElementById("generateSummaryButton");
const summaryStatus = document.getElementById("summaryStatus");
const summaryResult = document.getElementById("summaryResult");

// Load previously uploaded document count
let totalDocuments = Number(localStorage.getItem("zunoDocumentCount")) || 0;

if (documentCount) {
    documentCount.textContent = totalDocuments;
}

// Restore uploaded document information
let uploadedDocuments = [];

try {
    uploadedDocuments = JSON.parse(
        localStorage.getItem("zunoUploadedDocuments")
    ) || [];
} catch (error) {
    uploadedDocuments = [];
}

// Populate summary dropdown
function populateSummaryDropdown() {
    if (!summaryDocumentSelect) return;

    summaryDocumentSelect.innerHTML = `
        <option value="">Select a document to summarize</option>
    `;

    uploadedDocuments.forEach((uploadedDocument) => {
        const option = window.document.createElement("option");

        option.value = uploadedDocument.filename;
        option.textContent = uploadedDocument.name;

        summaryDocumentSelect.appendChild(option);
    });
}

// Save uploaded document information
function saveUploadedDocuments(documents) {
    documents.forEach((newDocument) => {
        const alreadyExists = uploadedDocuments.some(
            uploadedDocument =>
                uploadedDocument.filename === newDocument.filename
        );

        if (!alreadyExists) {
            uploadedDocuments.push({
                name: newDocument.name,
                filename: newDocument.filename
            });
        }
    });

    localStorage.setItem(
        "zunoUploadedDocuments",
        JSON.stringify(uploadedDocuments)
    );

    populateSummaryDropdown();

    // Automatically select the newly uploaded document
    if (documents.length > 0) {
        summaryDocumentSelect.value =
            documents[documents.length - 1].filename;
    }
}

// Restore dropdown when page loads
populateSummaryDropdown();

// Upload documents
uploadButton.addEventListener("click", async () => {
    const files = documentInput.files;

    if (!files || files.length === 0) {
        alert("Please select at least one PDF or TXT document.");
        return;
    }

    const formData = new FormData();

    for (const file of files) {
        formData.append("documents", file);
    }

    uploadButton.disabled = true;
    uploadButton.textContent = "Uploading...";

    try {
        const response = await fetch("/api/documents/upload", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Upload failed.");
        }

        alert(data.message);

        console.log("Uploaded documents:", data.documents);

        // Update document counter
        const uploadedCount = data.documents.length;

        totalDocuments += uploadedCount;

        localStorage.setItem(
            "zunoDocumentCount",
            totalDocuments
        );

        if (documentCount) {
            documentCount.textContent = totalDocuments;
        }

        // Update summary dropdown
        saveUploadedDocuments(data.documents);

        documentInput.value = "";

    } catch (error) {
        console.error("Upload error:", error);
        alert(error.message);

    } finally {
        uploadButton.disabled = false;
        uploadButton.textContent = "Upload Document";
    }
});

// Generate automatic document summary
generateSummaryButton.addEventListener("click", async () => {
    const filename = summaryDocumentSelect.value;

    if (!filename) {
        alert("Please select a document first.");
        return;
    }

    generateSummaryButton.disabled = true;
    generateSummaryButton.textContent = "Generating...";

    summaryStatus.textContent =
        "Zuno AI is analysing your document. Please wait...";

    summaryResult.innerHTML = "";

    try {
        const response = await fetch("/api/documents/summary", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ filename })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Summary generation failed.");
        }

        summaryStatus.textContent =
            "Summary generated successfully!";

        summaryResult.innerHTML = DOMPurify.sanitize(
            marked.parse(data.summary)
        );

        console.log("Generated document summary:", data);

    } catch (error) {
        console.error("Summary error:", error);

        summaryStatus.textContent = error.message;
        summaryResult.innerHTML = "";

    } finally {
        generateSummaryButton.disabled = false;
        generateSummaryButton.textContent = "Generate Summary";
    }
});