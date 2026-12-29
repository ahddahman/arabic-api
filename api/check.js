export default async function handler(req, res) {
  // السماح بالوصول فقط من موقعك على GitHub Pages
  res.setHeader("Access-Control-Allow-Origin", "https://ahddahman.github.io");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { imageBase64, mimeType, targetWord } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ correct: false, feedback: "Server configuration missing API key." });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: `You are an Arabic teacher. Check if the handwritten Arabic word in this image correctly matches "${targetWord}". Reply in JSON ONLY: {"correct": true/false, "feedback": "short English feedback"}.`
              },
              {
                inline_data: { mime_type: mimeType || "image/jpeg", data: imageBase64 }
              }
            ]
          }]
        })
      }
    );

    const data = await geminiRes.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleanJson = rawText.replace(/```json|```/g, "").trim();

    return res.status(200).json(JSON.parse(cleanJson));
  } catch (err) {
    return res.status(500).json({ correct: false, feedback: "Server error while reviewing image." });
  }
}
