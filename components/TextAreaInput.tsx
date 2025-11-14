import React from 'react';

interface TextAreaInputProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  id: string;
  label: string;
}

const TextAreaInput: React.FC<TextAreaInputProps> = ({ id, label, className, ...props }) => {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="mb-2 font-semibold text-gray-700">
        {label}
      </label>
      <textarea
        id={id}
        {...props}
        className={className || "w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition duration-150 ease-in-out text-sm text-gray-900 placeholder-gray-500 resize-y"}
      />
    </div>
  );
};

export default TextAreaInput;