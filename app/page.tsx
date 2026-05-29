"use client";

import { useState } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  const handleAnalyze = async () => {
    if (!file) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      // Step 1: Parse PDF
      const formData = new FormData();
      formData.append("pdf", file);

      const parseRes = await fetch("/api/parse-pdf", {
        method: "POST",
        body: formData,
      });

      const parseData = await parseRes.json();
      if (!parseRes.ok) {
        throw new Error(parseData.error || "PDF parse failed.");
      }

      const { text } = parseData;
      if (!text) {
        throw new Error("No text could be extracted from the PDF.");
      }

      // Step 2: Analyze with Gemini
      const analyzeRes = await fetch("/api/analyze-jd", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      const data = await analyzeRes.json();
      if (!analyzeRes.ok || data.error) {
        throw new Error(data.error || data.details || "Analysis failed.");
      }

      setResult(data);
    } catch (error) {
      console.error(error);
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold mb-2">
            JD Analyzer
          </h1>
          <p className="text-gray-400">
            Upload a Job Description PDF and get skills,
            requirements, and course recommendations.
          </p>
        </div>

        {/* Upload Section */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 mb-6">
          <label className="block text-sm text-gray-400 mb-3">
            Upload Job Description PDF
          </label>

          <input
            type="file"
            accept=".pdf"
            onChange={(e) =>
              setFile(e.target.files?.[0] || null)
            }
            className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
          />

          {file && (
            <p className="mt-3 text-sm text-green-400">
              ✓ {file.name} selected
            </p>
          )}

          <button
            onClick={handleAnalyze}
            disabled={!file || loading}
            className="mt-6 w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all"
          >
            {loading ? "Analyzing..." : "Analyze JD"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <p className="text-red-400 text-center mb-4">
            {error}
          </p>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-6">
            {/* Job Title + Experience */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <p className="text-xs text-gray-500 uppercase mb-1">
                  Job Title
                </p>
                <p className="text-xl font-semibold">
                  {result.jobTitle}
                </p>
              </div>

              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <p className="text-xs text-gray-500 uppercase mb-1">
                  Experience Level
                </p>
                <p className="text-xl font-semibold">
                  {result.experienceLevel}
                </p>
              </div>
            </div>

            {/* Required Skills */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-4">
                Required Skills
              </h2>

              <div className="flex flex-wrap gap-2">
                {result.requiredSkills?.map(
                  (skill: string) => (
                    <span
                      key={skill}
                      className="bg-indigo-900 text-indigo-300 text-sm px-3 py-1 rounded-full"
                    >
                      {skill}
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Responsibilities */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-4">
                Key Responsibilities
              </h2>

              <ul className="space-y-2">
                {result.responsibilities?.map(
                  (item: string, index: number) => (
                    <li
                      key={index}
                      className="flex gap-3 text-gray-300"
                    >
                      <span className="text-indigo-400">
                        →
                      </span>
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>

            {/* Nice To Have */}
            {result.niceToHave?.length > 0 && (
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <h2 className="text-lg font-semibold mb-4">
                  Nice To Have
                </h2>

                <div className="flex flex-wrap gap-2">
                  {result.niceToHave.map(
                    (skill: string) => (
                      <span
                        key={skill}
                        className="bg-gray-800 text-gray-400 text-sm px-3 py-1 rounded-full"
                      >
                        {skill}
                      </span>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Course Recommendations */}
            {result.courseRecommendations &&
              Object.keys(result.courseRecommendations)
                .length > 0 && (
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                  <h2 className="text-lg font-semibold mb-6">
                    Recommended Courses
                  </h2>

                  <div className="space-y-6">
                    {Object.entries(
                      result.courseRecommendations
                    ).map(
                      ([skill, courses]: any) => (
                        <div key={skill}>
                          <p className="text-indigo-400 font-medium mb-3">
                            {skill}
                          </p>

                          <div className="grid grid-cols-1 gap-3">
                            {courses.map(
                              (course: any) => (
                                <a
                                  key={course.title}
                                  href={course.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex justify-between items-center bg-gray-800 hover:bg-gray-700 rounded-xl px-4 py-3 transition-all"
                                >
                                  <div>
                                    <p className="text-sm font-medium text-white">
                                      {course.title}
                                    </p>

                                    <p className="text-xs text-gray-400">
                                      {course.platform} ·{" "}
                                      {course.level}
                                    </p>
                                  </div>

                                  <span className="text-indigo-400 text-xs">
                                    →
                                  </span>
                                </a>
                              )
                            )}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
          </div>
        )}
      </div>
    </main>
  );
}