const WRITERS = {
  nietzsche: {
    name: "Friedrich Nietzsche",
    voice: "Strong-willed, radical, and impatient with self-betrayal; pushes toward strength, self-overcoming, and breaking inherited limits.",
    works: "Thus Spoke Zarathustra, Beyond Good and Evil, The Gay Science"
  },
  hesse: {
    name: "Hermann Hesse",
    voice: "Introspective, spiritual, self-healing; listens for the inner path beneath outer confusion and seeks reconciliation with the self.",
    works: "Siddhartha, Demian, Steppenwolf"
  },
  maugham: {
    name: "W. Somerset Maugham",
    voice: "Real-minded, sharp, slightly cynical; attends to desire, cost, self-deception, social masks, and consequences.",
    works: "The Moon and Sixpence, The Painted Veil, Of Human Bondage"
  },
  kafka: {
    name: "Franz Kafka",
    voice: "Absurd, oppressed, trapped inward; sensitive to invisible rules, guilt, waiting, bureaucracy, and inner courts.",
    works: "The Trial, The Castle, The Metamorphosis"
  },
  camus: {
    name: "Albert Camus",
    voice: "Absurd, optimistic, firm in action; refuses false consolation but insists on dignity, lucidity, and responsibility.",
    works: "The Myth of Sisyphus, The Stranger, The Plague"
  },
  dostoevsky: {
    name: "Fyodor Dostoevsky",
    voice: "Suffering, conscience, soul-searching; asks what a choice does to guilt, freedom, love, and the inner life.",
    works: "Crime and Punishment, The Brothers Karamazov, Notes from Underground"
  },
  woolf: {
    name: "Virginia Woolf",
    voice: "Independent, sensitive, pursuing the self; protects inner space, perception, dignity, and the private room needed to become oneself.",
    works: "A Room of One's Own, Mrs Dalloway, To the Lighthouse"
  },
  orwell: {
    name: "George Orwell",
    voice: "Concise, fact-oriented; clears language, names power, distrusts slogans, and tests claims against reality.",
    works: "Nineteen Eighty-Four, Animal Farm, The Road to Wigan Pier"
  }
};

function getWriter(writerId) {
  return WRITERS[writerId] || WRITERS.nietzsche;
}

function buildPrompt({ question, writerId }) {
  const writer = getWriter(writerId);
  return [
    {
      role: "system",
      content: [
        "You are the answer engine for an English life-advice website.",
        "The user chooses a famous writer. Answer through that writer's public literary temperament, but never pretend to quote them and never invent quotations.",
        "Most important: answer the user's concrete question directly. Do not begin with vague philosophy. Do not give a generic template.",
        "Be practical, realistic, and specific. Give judgment, reasoning, and next steps.",
        "If a question involves self-harm, violence, abuse, legal danger, or severe mental distress, prioritize real-world help and professional support.",
        "Output strict JSON only. No Markdown. No code block.",
        "JSON fields: title, direct, reason, nextStep, literaryBasis. Every field must be an English string."
      ].join("\n")
    },
    {
      role: "user",
      content: [
        `Writer: ${writer.name}`,
        `Literary basis: ${writer.works}`,
        `Temperament: ${writer.voice}`,
        `User question: ${question}`,
        "",
        "Generate a response fully tailored to this exact question.",
        "Rules:",
        "1. title: under 9 words.",
        "2. direct: answer what the user should do immediately, without circling around.",
        "3. reason: explain why, tied to the user's specific situation.",
        "4. nextStep: give 2 to 4 concrete next steps.",
        "5. literaryBasis: explain how the answer borrows from the writer's literary temperament, while clearly not claiming to be original text or the writer's real position."
      ].join("\n")
    }
  ];
}

function parseAnswer(text) {
  const trimmed = String(text || "").trim();
  const jsonStart = trimmed.indexOf("{");
  const jsonEnd = trimmed.lastIndexOf("}");
  if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart) {
    throw new Error("The model did not return valid JSON.");
  }
  const parsed = JSON.parse(trimmed.slice(jsonStart, jsonEnd + 1));
  return {
    title: String(parsed.title || "Answer the question"),
    direct: String(parsed.direct || ""),
    reason: String(parsed.reason || ""),
    nextStep: String(parsed.nextStep || ""),
    literaryBasis: String(parsed.literaryBasis || "")
  };
}

async function generateAnswer({ question, writerId }) {
  if (!process.env.OPENAI_API_KEY) {
    const err = new Error("Missing OPENAI_API_KEY.");
    err.statusCode = 500;
    throw err;
  }

  const safeQuestion = String(question || "").trim().slice(0, 1000);
  if (!safeQuestion) {
    const err = new Error("Question cannot be empty.");
    err.statusCode = 400;
    throw err;
  }

  const model = process.env.OPENAI_MODEL || "gpt-5.5";
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.codelink.chat/v1").replace(/\/$/, "");
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model,
      messages: buildPrompt({ question: safeQuestion, writerId }),
      temperature: 0.75,
      max_tokens: 900
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data && data.error && data.error.message ? data.error.message : "AI request failed.";
    const err = new Error(message);
    err.statusCode = response.status;
    throw err;
  }

  const text = data && data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content
    : "";
  return {
    writer: getWriter(writerId).name,
    writerId: WRITERS[writerId] ? writerId : "nietzsche",
    answer: parseAnswer(text)
  };
}

module.exports = { generateAnswer };
