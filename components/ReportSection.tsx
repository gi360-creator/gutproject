
import React from 'react';

interface ReportSectionProps {
  title: string;
  children: React.ReactNode;
}

const ReportSection: React.FC<ReportSectionProps> = ({ title, children }) => {
  return (
    <div className="bg-white p-4 rounded-lg break-before-page">
      <h3 className="text-2xl font-bold text-indigo-900 mb-4 pb-2 border-b-2 border-yellow-400">{title}</h3>
      <div className="text-gray-700 text-base">
        {children}
      </div>
    </div>
  );
};

export default ReportSection;
