const API_URL = import.meta.env.VITE_API_URL;

export type PromptResponse = {
  response: string;
};

export async function sendPrompt(message: string): Promise<PromptResponse> {
  const res = await fetch(`${API_URL}/api/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });

  if (!res.ok) {
    throw new Error(`Prompt request failed: ${res.status} ${res.statusText}`);
  }

  return res.json();
}
