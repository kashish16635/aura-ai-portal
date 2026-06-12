export interface ChatHistoryItem {
  role: 'user' | 'model';
  content: string;
}

export const generateAIResponse = async (
  prompt: string,
  apiKey?: string,
  history: ChatHistoryItem[] = []
): Promise<{ text: string; tokens: number; latencyMs: number }> => {
  const startTime = Date.now();

  if (apiKey && apiKey.trim() !== '') {
    try {
      // Map history to the structure Gemini expects
      // Gemini expects role: 'user' | 'model'
      const contents = history.map(item => ({
        role: item.role === 'model' ? 'model' : 'user',
        parts: [{ text: item.content }]
      }));

      // Add the current prompt
      contents.push({
        role: 'user',
        parts: [{ text: prompt }]
      });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ contents }),
        }
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `API Error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
      
      // Calculate metrics
      const latencyMs = Date.now() - startTime;
      const tokens = Math.round((prompt.length + text.length) / 4); // rough approximation

      return { text, tokens, latencyMs };
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      const latencyMs = Date.now() - startTime;
      return {
        text: `Error connecting to Gemini API: ${error.message}. Falling back to simulation. Please check your API key and internet connection.`,
        tokens: 0,
        latencyMs,
      };
    }
  } else {
    // Simulated mock responses
    await new Promise(resolve => setTimeout(resolve, 800)); // simulate network delay
    const latencyMs = Date.now() - startTime;

    const lowerPrompt = prompt.toLowerCase();
    
    const SIMULATION_MAP: Record<string, string> = {
      "docker": `\`\`\`yaml\nversion: '3.8'\nservices:\n  web:\n    image: node:18\n    ports:\n      - "3000:3000"\n  db:\n    image: postgres:13\n    environment:\n      POSTGRES_PASSWORD: secret\n\`\`\``,
      "sql": `\`\`\`sql\nSELECT id, username, last_login\nFROM users\nWHERE is_active = true\nORDER BY last_login DESC;\n\`\`\``,
      "login": `\`\`\`typescript\nimport React, { useState } from 'react';\nexport const LoginForm = () => {\n  // Validation Hooks & Dummy State List\n  return <form className="space-y-4"><input type="email" /></form>;\n};\n\`\`\``,
      "logs": `\`\`\`typescript\nexport const LogFilter = ({ logs }) => {\n  return <div>Log Component Loaded!</div>;\n};\n\`\`\``,
      "reverse": `\`\`\`typescript\nfunction reverseString(str: string) { return str.split('').reverse().join(''); }\n\`\`\``,
      "roadmap": `### 🚀 2-Week Roadmap\n- **Week 1:** Setup landing page and core APIs.\n- **Week 2:** Launch beta on ProductHunt.`,
      "python": `\`\`\`python\nimport numpy as np\ndef dot_product(A, B): return np.dot(A, B)\n\`\`\``,
      "react": "React is a popular JavaScript library for building user interfaces. It uses a declarative approach, component-based architecture, and a virtual DOM.",
      "typescript": "TypeScript is a strongly typed programming language that builds on JavaScript, giving you better tooling, autocompletion, and compile-time type-safety.",
      "redux": "Redux is a predictable state container for JS apps. Redux Toolkit (RTK) is the modern way to write Redux.",
      "hello": "Hi there! I'm Aura. How can I help you today? Feel free to ask about tech, development, or enter your Gemini API Key in the settings to get real-world answers!"
    };

    const matchedKey = Object.keys(SIMULATION_MAP).find(key => lowerPrompt.includes(key));
    
    let text = '';
    if (matchedKey) {
      text = SIMULATION_MAP[matchedKey];
    } else {
      text = `[Simulation Mode] I received your prompt: "${prompt}". \n\nTo get actual AI-powered answers from Google's Gemini 1.5 Flash model, please enter a valid Gemini API Key in the System Settings.`;
    }

    const tokens = Math.round((prompt.length + text.length) / 4);
    return { text, tokens, latencyMs };
  }
};
