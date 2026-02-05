
import { GoogleGenAI, Type } from "@google/genai";
import { MathProblem, MathSubject } from '../types'; // Renamed and imported MathSubject

const MODEL_NAME = 'gemini-3-flash-preview'; // Changed to flash for broader math problems, generally faster
const MAX_RETRIES = 3; // Maximum number of retries for API calls
const INITIAL_RETRY_DELAY_MS = 1000; // Initial delay for exponential backoff (1 second)

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function fetchMathProblem(selectedSubjects: MathSubject[]): Promise<MathProblem> {
  const subjectsString = selectedSubjects.length > 0
    ? selectedSubjects.map(s => `"${s}"`).join(', ')
    : 'a general mathematical topic';

  const systemInstruction = `You are an expert mathematics tutor. Your task is to provide a challenging problem and then break down its solution into clear, distinct steps that can be followed by a student. Ensure mathematical notation is correctly formatted using LaTeX with standard delimiters ($ for inline math, $$ for display math) within markdown. The problem should be suitable for a high-school level. The output MUST be a JSON object with 'question' and 'solutionSteps' fields. All string values within the JSON must be properly escaped for JSON syntax, converting characters like literal newlines or unescaped quotes into their JSON equivalents (e.g., \\n, \\").`;

  const userPrompt = `Generate a random problem from the following topics: ${subjectsString} with a detailed step-by-step solution.`;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: userPrompt,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: 'The mathematical question, formatted in markdown.',
              },
              solutionSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  description: 'An individual step of the solution, formatted in markdown.',
                },
                description: 'An array of step-by-step solutions to the question.',
              },
            },
            required: ['question', 'solutionSteps'],
            propertyOrdering: ['question', 'solutionSteps'],
          },
          temperature: 0.7,
          maxOutputTokens: 2048,
          thinkingConfig: { thinkingBudget: 1024 },
        },
      });

      console.log(`Full AI response object (Attempt ${attempt + 1}):`, response);

      let jsonStr = response.text?.trim();

      if (!jsonStr) {
        if (response.candidates && response.candidates.length > 0) {
          console.warn(`AI response has candidates but 'response.text' is empty or undefined. Attempt ${attempt + 1}.`);
          throw new Error("Received an AI response with no readable text content.");
        }
        console.warn(`Received empty response from the AI model (response.text was empty or undefined). Attempt ${attempt + 1}.`);
        throw new Error("Received empty response from the AI model.");
      }
      
      console.log(`Raw AI response text (Attempt ${attempt + 1}):`, jsonStr);

      const jsonMatch = jsonStr.match(/```json\n([\s\S]*?)\n```/);
      if (jsonMatch && jsonMatch[1]) {
        jsonStr = jsonMatch[1];
      } else {
        // Fallback: if no markdown block, try to clean leading/trailing text that isn't JSON.
        const firstCurly = jsonStr.indexOf('{');
        const lastCurly = jsonStr.lastIndexOf('}');
        if (firstCurly !== -1 && lastCurly !== -1 && lastCurly > firstCurly) {
          jsonStr = jsonStr.substring(firstCurly, lastCurly + 1);
        } else {
          // If neither markdown block nor a clear JSON object is found after basic trimming,
          // it's likely malformed beyond simple extraction.
          console.warn(`AI response does not contain clearly identifiable JSON structure after heuristics. Attempt ${attempt + 1}. Raw string: ${jsonStr}`);
          throw new Error("AI response does not contain a valid JSON structure.");
        }
      }

      let problem: MathProblem;
      try {
        problem = JSON.parse(jsonStr);
      } catch (parseError: any) {
        console.error(`JSON parsing error (Attempt ${attempt + 1}):`, parseError);
        console.error("Attempting to parse this string:", jsonStr);
        throw new Error(`Failed to parse AI response as JSON: ${parseError.message}. Raw string (first 200 chars): ${jsonStr.substring(0, 200)}...`);
      }

      if (!problem.question || !Array.isArray(problem.solutionSteps) || problem.solutionSteps.length === 0) {
        throw new Error("Invalid problem structure received from AI. Missing question or solution steps.");
      }

      return problem;

    } catch (error: any) {
      console.error(`Gemini API error during fetchMathProblem (Attempt ${attempt + 1}):`, error);
      if (attempt < MAX_RETRIES) {
        const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt); // Exponential backoff
        console.log(`Retrying in ${delay}ms... (Attempt ${attempt + 1} of ${MAX_RETRIES + 1})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        // If it's the last attempt, throw a specific user-friendly error
        let userMessage = `Failed to fetch a problem after ${MAX_RETRIES + 1} attempts.`;
        if (error.status === 400) {
          userMessage = "Bad request to AI. This might be a prompt issue or an invalid model configuration.";
        } else if (error.status === 403) {
          userMessage = "Access denied to AI. Please ensure your API key is correct and has the necessary permissions.";
        } else if (error.status === 500) {
          userMessage = "AI service temporarily unavailable. Please try again later.";
        } else if (error.message.includes("Received empty response from the AI model")) {
            userMessage = "Received an empty response from the AI model. Please try again.";
        } else if (error.message.includes("Failed to parse AI response as JSON") || error.message.includes("AI response does not contain a valid JSON structure")) {
            userMessage = "Received an unparseable response from the AI. Please try again.";
        } else {
            userMessage = `Failed to fetch problem: ${error.message || 'Unknown error'}.`;
        }
        throw new Error(userMessage);
      }
    }
  }
  // This line should technically be unreachable if MAX_RETRIES is handled correctly by the loop.
  throw new Error("An unexpected error occurred: Max retries exhausted without returning a problem.");
}