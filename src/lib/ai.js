// src/lib/ai.js
import { GoogleGenerativeAI } from "@google/generative-ai";
import { supabase } from "./supabaseClient";

// ✅ Initialize Gemini client
const ai = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

// Helper to calculate average
const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

/**
 * studentsAnalyzer(subjectId)
 * - Fetch students and their grades from Supabase
 * - Send to Gemini for analysis
 * - Return JSON { analysis, passedStudents, failedStudents }
 */
export async function studentsAnalyzer(subjectId) {
  try {
    const { data, error } = await supabase
      .from("grades")
      .select(`
        id,
        subject_id,
        prelim,
        midterm,
        semifinal,
        final,
        students (id, first_name, last_name)
      `)
      .eq("subject_id", subjectId);

    if (error) throw error;

    if (!data || data.length === 0) {
      return {
        analysis: "No grade records found for the selected subject.",
        passedStudents: [],
        failedStudents: [],
      };
    }

    const processed = data.map((r) => {
      const name = r.students
        ? `${r.students.first_name} ${r.students.last_name}`.trim()
        : "Unknown";
      const nums = [
        Number(r.prelim || 0),
        Number(r.midterm || 0),
        Number(r.semifinal || 0),
        Number(r.final || 0),
      ];
      const average = nums.reduce((a, b) => a + b, 0) / 4;
      return {
        name,
        prelim: nums[0],
        midterm: nums[1],
        semifinal: nums[2],
        final: nums[3],
        average: Number(average.toFixed(2)),
      };
    });

    const prompt = `
Analyze the following student grade records. 
Provide an analysis and separate lists for passed and failed students.

Rules:
- A student passes if average >= 75
- Return valid JSON only (no markdown)
- Output structure:
{
  "analysis": "short summary of overall performance",
  "passedStudents": ["Full Name", "..."],
  "failedStudents": ["Full Name", "..."]
}

Here are the records:
${JSON.stringify(processed, null, 2)}
`;

    // ✅ Correct Gemini SDK usage
    const model = ai.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent(prompt);

    // ✅ Extract the text output
    const text = result.response.text();

    try {
      return JSON.parse(text);
    } catch (e) {
      console.warn("⚠️ AI response not JSON, fallback used.");
      const passed = processed.filter((p) => p.average >= 75).map((p) => p.name);
      const failed = processed.filter((p) => p.average < 75).map((p) => p.name);
      return {
        analysis: text || "Unable to parse AI output, generated fallback summary.",
        passedStudents: passed,
        failedStudents: failed,
      };
    }
  } catch (err) {
    console.error("studentsAnalyzer error:", err);
    return {
      analysis: "Error analyzing data.",
      passedStudents: [],
      failedStudents: [],
    };
  }
}
