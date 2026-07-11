const { generateAnswer } = require("./openai-answer");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method Not Allowed" });
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const result = await generateAnswer({
      question: body.question,
      writerId: body.writerId
    });
    return json(200, result);
  } catch (error) {
    return json(error.statusCode || 500, {
      error: error.message || "Generation failed"
    });
  }
};

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8"
    },
    body: JSON.stringify(body)
  };
}
