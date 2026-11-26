import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API || process.env.GROQ_API_KEY || "gsk_dummy_placeholder_key_for_offline_mode";
const groq = new Groq({
  apiKey,
});

export default groq;
