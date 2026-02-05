
import React, { useState, useEffect, useCallback } from 'react';
import { Button } from './components/Button';
import { LoadingSpinner } from './components/LoadingSpinner';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { MathProblem, MathSubject } from './types';
import { fetchMathProblem } from './services/geminiService'; // Renamed service function
import { SubjectSelector } from './components/SubjectSelector';

const allMathSubjects = Object.values(MathSubject);

const App: React.FC = () => {
  const [currentProblem, setCurrentProblem] = useState<MathProblem | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1); // -1 for question, 0+ for solution steps
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSolutionComplete, setIsSolutionComplete] = useState<boolean>(false);
  const [selectedSubjects, setSelectedSubjects] = useState<MathSubject[]>(allMathSubjects); // All selected by default

  const handleSubjectChange = useCallback((subject: MathSubject, isSelected: boolean) => {
    setSelectedSubjects(prev =>
      isSelected
        ? [...prev, subject]
        : prev.filter(s => s !== subject)
    );
  }, []);

  const loadNewProblem = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setCurrentProblem(null);
    setCurrentStepIndex(-1);
    setIsSolutionComplete(false);
    try {
      const problem = await fetchMathProblem(selectedSubjects); // Pass selected subjects
      setCurrentProblem(problem);
    } catch (err: any) {
      console.error("Failed to fetch math problem:", err);
      setError(err.message || "Failed to load problem. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedSubjects]);

  const handleNextStep = useCallback(() => {
    if (!currentProblem) return;

    if (currentStepIndex < currentProblem.solutionSteps.length - 1) {
      setCurrentStepIndex(prevIndex => prevIndex + 1);
    } else {
      setIsSolutionComplete(true);
    }
  }, [currentProblem, currentStepIndex]);

  const handleStartStudy = useCallback(() => {
    if (selectedSubjects.length === 0) {
      setError("Please select at least one subject to start studying.");
      return;
    }
    loadNewProblem();
  }, [loadNewProblem, selectedSubjects]);

  const handleNewQuestion = useCallback(() => {
    loadNewProblem();
  }, [loadNewProblem]);

  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 md:p-10 max-w-4xl w-full text-center text-gray-900 border border-purple-300">
      <h1 className="text-4xl md:text-5xl font-extrabold mb-8 text-indigo-700">
        Daily Math Problem
      </h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md mb-6" role="alert">
          <p className="font-bold">Error:</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {isLoading && (
        <div className="flex flex-col items-center justify-center p-8">
          <LoadingSpinner />
          <p className="mt-4 text-lg text-gray-700 animate-pulse">
            Generating a challenging problem...
          </p>
        </div>
      )}

      {!isLoading && !currentProblem && !error && (
        <div className="p-8">
          <p className="text-xl md:text-2xl mb-8 text-gray-700">Choose your topics and get ready for a daily mathematical challenge!</p>
          <SubjectSelector
            selectedSubjects={selectedSubjects}
            onSubjectChange={handleSubjectChange}
            allSubjects={allMathSubjects}
          />
          <Button onClick={handleStartStudy} disabled={selectedSubjects.length === 0} aria-label="Start Study">Ready to Study!</Button>
        </div>
      )}

      {!isLoading && currentProblem && (
        <div className="text-left">
          <h2 className="text-2xl md:text-3xl font-bold mb-4 text-purple-800">The Problem:</h2>
          <div className="bg-gray-50 p-4 rounded-lg shadow-inner mb-6 prose max-w-none">
            <MarkdownRenderer content={currentProblem.question} />
          </div>

          <h2 className="text-2xl md:text-3xl font-bold mb-4 text-purple-800 mt-8">Solution:</h2>
          <div className="bg-gray-50 p-4 rounded-lg shadow-inner prose max-w-none">
            {currentStepIndex >= 0 ? (
              currentProblem.solutionSteps.slice(0, currentStepIndex + 1).map((step, index) => (
                <div key={index} className="mb-4 pb-4 border-b border-gray-200 last:border-b-0">
                  <h3 className="text-xl font-semibold text-indigo-600 mb-2">Step {index + 1}</h3>
                  <MarkdownRenderer content={step} />
                </div>
              ))
            ) : (
              <p className="text-gray-600 italic">Click "Show Next Step" to reveal the solution.</p>
            )}
          </div>

          <div className="flex justify-center mt-8">
            {isSolutionComplete ? (
              <Button onClick={handleNewQuestion} aria-label="Get New Question">New Question</Button>
            ) : (
              <Button onClick={handleNextStep} aria-label="Show Next Solution Step">Show Next Step</Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
