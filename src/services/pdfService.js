import { createRequire } from "module";
import { readFile } from "fs/promises";
import path from "path";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

// Extract complete document information
export async function extractDocumentData(filePath) {
    try {
        const extension = path.extname(filePath).toLowerCase();

        // Extract PDF content page by page
        if (extension === ".pdf") {
            const fileBuffer = await readFile(filePath);

            const pages = [];

            const options = {
                pagerender: async (pageData) => {
                    const textContent = await pageData.getTextContent();

                    const pageText = textContent.items
                        .map(item => item.str)
                        .join(" ");

                    pages.push({
                        pageNumber: pages.length + 1,
                        text: pageText
                    });

                    return pageText;
                }
            };

            const pdfData = await pdfParse(fileBuffer, options);

            return {
                text: pdfData.text,
                pageCount: pdfData.numpages,
                pages
            };
        }

        // Extract TXT content
        if (extension === ".txt") {
            const text = await readFile(filePath, "utf-8");

            return {
                text,
                pageCount: null,
                pages: []
            };
        }

        throw new Error("Unsupported document format.");

    } catch (error) {
        console.error("Document Extraction Error:", error.message);
        throw error;
    }
}

// Keep the existing text extraction function available
export async function extractDocumentText(filePath) {
    const documentData = await extractDocumentData(filePath);
    return documentData.text;
}