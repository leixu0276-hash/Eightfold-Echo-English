exports.handler = async () => {
  const key = process.env.OPENAI_API_KEY || "";
  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8"
    },
    body: JSON.stringify({
      hasApiKey: Boolean(key && !key.includes("replace") && !key.includes("paste")),
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      baseUrl: process.env.OPENAI_BASE_URL || "https://api.codelink.chat/v1",
      keyPreview: key ? `${key.slice(0, 3)}...${key.slice(-4)}` : ""
    })
  };
};
