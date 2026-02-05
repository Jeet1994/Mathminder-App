
import React from 'react';
import { MathSubject } from '../types';

interface SubjectSelectorProps {
  selectedSubjects: MathSubject[];
  onSubjectChange: (subject: MathSubject, isSelected: boolean) => void;
  allSubjects: MathSubject[];
}

export const SubjectSelector: React.FC<SubjectSelectorProps> = ({
  selectedSubjects,
  onSubjectChange,
  allSubjects,
}) => {
  return (
    <div className="mb-8 text-gray-800">
      <h3 className="text-xl md:text-2xl font-bold mb-4 text-indigo-700">Select Topics:</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
        {allSubjects.map((subject) => (
          <label key={subject} className="flex items-center space-x-3 cursor-pointer p-3 bg-indigo-50 hover:bg-indigo-100 rounded-lg shadow-sm transition-colors duration-200">
            <input
              type="checkbox"
              className="form-checkbox h-5 w-5 text-indigo-600 rounded focus:ring-indigo-500"
              checked={selectedSubjects.includes(subject)}
              onChange={(e) => onSubjectChange(subject, e.target.checked)}
              aria-checked={selectedSubjects.includes(subject)}
              aria-label={`Select ${subject}`}
            />
            <span className="text-lg font-medium text-gray-700">{subject}</span>
          </label>
        ))}
      </div>
      {selectedSubjects.length === 0 && (
        <p className="text-red-500 text-sm mt-3" role="alert">Please select at least one subject to start studying.</p>
      )}
    </div>
  );
};
