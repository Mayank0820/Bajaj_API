require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(cors());
app.use(express.json());

const OFFICIAL_EMAIL = process.env.OFFICIAL_EMAIL || "your_email@chitkara.edu.in";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
function fibonacci(n) {
    if (n <= 0) return [];
    const seq = [0];
    if (n === 1) return seq;
    seq.push(1);
    for (let i = 2; i < n; i++) {
        seq.push(seq[i - 1] + seq[i - 2]);
    }
    return seq;
}

function isPrime(num) {
    if (num < 2) return false;
    if (num === 2) return true;
    if (num % 2 === 0) return false;
    for (let i = 3; i <= Math.sqrt(num); i += 2) {
        if (num % i === 0) return false;
    }
    return true;
}

function filterPrimes(arr) {
    return arr.filter(isPrime);
}

function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
        [a, b] = [b, a % b];
    }
    return a;
}

function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
}

function computeHCF(arr) {
    return arr.reduce((acc, val) => gcd(acc, val));
}

function computeLCM(arr) {
    return arr.reduce((acc, val) => lcm(acc, val));
}

async function askAI(question) {
    if (!GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is not configured");
    }
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const models = ["gemini-2.5-flash", "gemini-2.0-flash-lite", "gemini-2.0-flash"];
    const prompt = `Answer the following question in exactly ONE word. Do not add any punctuation, explanation, or extra text. Just the single word answer.\n\nQuestion: ${question}`;

    let lastError;
    for (const modelName of models) {
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text().trim().split(/\s+/)[0].replace(/[^a-zA-Z0-9]/g, "");
            return text;
        } catch (err) {
            lastError = err;
            console.log(`Model ${modelName} failed, trying next...`);
        }
    }
    throw lastError;
}

app.get("/health", (_req, res) => {
    return res.json({
        is_success: true,
        official_email: OFFICIAL_EMAIL,
    });
});

app.post("/bfhl", async (req, res) => {
    try {
        const body = req.body;
        const keys = ["fibonacci", "prime", "lcm", "hcf", "AI"];
        const presentKeys = keys.filter((k) => body[k] !== undefined);

        if (presentKeys.length !== 1) {
            return res.status(400).json({
                is_success: false,
                official_email: OFFICIAL_EMAIL,
                error: "Request must contain exactly one of: fibonacci, prime, lcm, hcf, AI",
            });
        }

        const key = presentKeys[0];
        let data;

        switch (key) {
            case "fibonacci": {
                const n = body.fibonacci;
                if (!Number.isInteger(n) || n < 0) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: "fibonacci value must be a non-negative integer",
                    });
                }
                data = fibonacci(n);
                break;
            }

            case "prime": {
                const arr = body.prime;
                if (!Array.isArray(arr) || !arr.every(Number.isInteger)) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: "prime value must be an array of integers",
                    });
                }
                data = filterPrimes(arr);
                break;
            }

            case "lcm": {
                const arr = body.lcm;
                if (!Array.isArray(arr) || arr.length === 0 || !arr.every(Number.isInteger)) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: "lcm value must be a non-empty array of integers",
                    });
                }
                data = computeLCM(arr);
                break;
            }

            case "hcf": {
                const arr = body.hcf;
                if (!Array.isArray(arr) || arr.length === 0 || !arr.every(Number.isInteger)) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: "hcf value must be a non-empty array of integers",
                    });
                }
                data = computeHCF(arr);
                break;
            }

            case "AI": {
                const question = body.AI;
                if (typeof question !== "string" || question.trim().length === 0) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: "AI value must be a non-empty string question",
                    });
                }
                data = await askAI(question);
                break;
            }
        }

        return res.json({
            is_success: true,
            official_email: OFFICIAL_EMAIL,
            data,
        });
    } catch (err) {
        console.error("Error processing /bfhl:", err.message);
        return res.status(500).json({
            is_success: false,
            official_email: OFFICIAL_EMAIL,
            error: err.message || "Internal server error",
        });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`BFHL API running on http://localhost:${PORT}`);
});

module.exports = app;
