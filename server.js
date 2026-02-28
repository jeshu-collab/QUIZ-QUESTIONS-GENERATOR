require('dotenv').config()

const express = require('express')
const multer = require('multer')
const pdfParse = require('pdf-parse')
const cors = require('cors')
const axios = require('axios')

const app = express()
const upload = multer()

app.use(cors())
app.use(express.json())
app.use(express.static('public'))

app.post('/generate', upload.single('file'), async (req, res) => {
    try {
        let text = req.body.text || ''
        const num = parseInt(req.body.numQuestions) || 20

        if (req.file) {
            const data = await pdfParse(req.file.buffer)
            text = data.text

            console.log("Extracted PDF text length:", text.length)
        }

        if (!text || text.trim().length === 0) {
            return res.status(400).json({
                error: "Unable to extract text from PDF. It may be image-based. Please paste notes manually."
            })
        }

        if (text.length < 200) {
            return res.status(400).json({
                error: "PDF content too small or image-based. Please upload a text-based academic PDF."
            })
        }

        const trimmedText = text.slice(0, 6000)

        const prompt = `
Generate ${num} high-quality multiple choice questions from the academic notes below.

Return ONLY valid JSON.
No explanations.
No markdown.

Format:

{
  "tags": ["tag1", "tag2"],
  "questions": [
    {
      "id": 1,
      "type": "mcq",
      "difficulty": "Easy",
      "prompt": "Question",
      "options": ["A","B","C","D"]
    }
  ],
  "answerKey": {
    "1": {
      "answer": "Correct answer",
      "difficulty": "Easy"
    }
  }
}

NOTES:
${trimmedText}
`

        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
                contents: [{ parts: [{ text: prompt }] }]
            },
            {
                timeout: 120000
            }
        )

        const rawText = response.data.candidates[0].content.parts[0].text

        const cleaned = rawText
            .replace(/```json/g, '')
            .replace(/```/g, '')
            .trim()

        const parsed = JSON.parse(cleaned)

        res.json(parsed)

    } catch (error) {
        console.error("===== GEMINI ERROR =====")
        console.error(JSON.stringify(error.response?.data || error.message, null, 2))

        res.status(500).json({
            error: "Gemini generation failed — check terminal"
        })
    }
})

app.listen(3000, () => {
    console.log("🚀 Gemini 2.5 Server running at http://localhost:3000")
})