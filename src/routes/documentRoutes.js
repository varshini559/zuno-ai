import express from "express";
import multer from "multer";
import path from "path";
import { extractDocumentText } from "../services/pdfService.js";
import {
    addDocument,
    getAllDocuments
} from "../services/documentStore.js";
import { generateAnswer } from "../services/aiService.js";

const router = express.Router();

// Save uploaded files
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" +
            file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");

        cb(null, uniqueName);
    }
});

// Accept PDF and TXT files only
const fileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (extension === ".pdf" || extension === ".txt") {
        cb(null, true);
    } else {
        cb(new Error("Only PDF and TXT files are allowed."));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

// Upload and process multiple documents
router.post(
    "/upload",
    upload.array("documents", 10),
    async (req, res) => {
        try {
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please select at least one document."
                });
            }

            const documents = await Promise.all(
                req.files.map(async (file) => {
                    const extractedText =
                        await extractDocumentText(file.path);

                    if (!extractedText.trim()) {
                        throw new Error(
                            `${file.originalname} contains no extractable text.`
                        );
                    }

                    const document = {
                        name: file.originalname,
                        filename: file.filename,
                        text: extractedText
                    };

                    addDocument(document);

                    return {
                        name: file.originalname,
                        filename: file.filename,
                        size: file.size,
                        textLength: extractedText.length,
                        preview: extractedText.slice(0, 200)
                    };
                })
            );

            res.json({
                success: true,
                message: "Documents uploaded and processed successfully!",
                documents
            });

        } catch (error) {
            console.error("Document Processing Error:", error.message);

            res.status(500).json({
                success: false,
                message: error.message ||
                    "Document processing failed."
            });
        }
    }
);

// Generate an automatic summary for one uploaded document
router.post("/summary", async (req, res) => {
    try {
        const { filename } = req.body;

        if (!filename) {
            return res.status(400).json({
                success: false,
                message: "Please select a document to summarize."
            });
        }

        const documents = getAllDocuments();

        const document = documents.find(
            item => item.filename === filename
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found. Please upload it again."
            });
        }

        const documentText = document.text.slice(0, 20000);

        const prompt = `
You are Zuno AI, an intelligent document research assistant.

Create a clear and well-organized summary of the uploaded document.

DOCUMENT NAME:
${document.name}

DOCUMENT CONTENT:
${documentText}

Organize your summary using these sections:

## 1. Document Overview
Explain what the document is about.

## 2. Key Findings
List the most important points using bullet points.

## 3. Important Information
Highlight important names, dates, numbers, amounts and facts.
Use a table when appropriate.

## 4. Action Items
List important tasks, requirements or next steps mentioned
in the document. Do not invent tasks.

## 5. Key Takeaway
Explain the main message of the document in simple language.

IMPORTANT RULES:
- Use only information supported by the document.
- Do not invent facts, figures or dates.
- Use clear headings and bullet points.
- Highlight important information using bold text.
- Use simple, understandable language.
- If information is missing, say so clearly.
- Do not write one long essay.
`;

        let summary = "";

        await generateAnswer(prompt, (token) => {
            summary += token;
        });

        if (!summary.trim()) {
            throw new Error("The AI returned an empty summary.");
        }

        res.json({
            success: true,
            documentName: document.name,
            summary
        });

    } catch (error) {
        console.error("Summary Generation Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not generate the document summary."
        });
    }
});

export default router;