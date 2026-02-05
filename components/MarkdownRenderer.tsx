import React, { useRef, useEffect } from 'react';
// import ReactMarkdown from 'react-markdown'; // Uncomment and install 'react-markdown' for proper parsing

// Declare global MathJax interface
declare global {
  interface MathJaxObject {
    typesetClear: (elements: HTMLElement[]) => void;
    typesetPromise: (elements: HTMLElement[]) => Promise<void>;
    // Add other MathJax properties/methods if used in the application
  }

  interface Window {
    MathJax?: MathJaxObject; // Make it optional as it might be loaded asynchronously
  }
}

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fix: Access MathJax from window object with type safety
    if (contentRef.current && window.MathJax) {
      // Clear previous MathJax rendering and then typeset the new content
      window.MathJax.typesetClear([contentRef.current]);
      window.MathJax.typesetPromise([contentRef.current])
        .catch(err => console.error("MathJax typesetting error:", err));
    }
  }, [content]);

  // Fallback for demonstration if react-markdown is not installed:
  // This uses dangerouslySetInnerHTML, which is generally not recommended due to XSS risks.
  // For a production app, use a proper markdown parser like `react-markdown` with sanitization.
  // We're assuming the content from Gemini is safe markdown here.
  const renderSimpleMarkdown = (markdown: string) => {
    // Basic conversion for common markdown elements (bold, italics, new lines)
    // These regexes are designed not to interfere with MathJax's $ and $$ delimiters.
    let html = markdown
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
      .replace(/\*(.*?)\*/g, '<em>$1</em>')     // Italics
      .replace(/`(.*?)`/g, '<code>$1</code>') // Inline code
      .replace(/(```[\s\S]*?```)/g, (match) => { // Code blocks
        // Extract content inside ``` and wrap in <pre><code>
        const codeContent = match.slice(3, -3).trim();
        // Use a MathJax ignore class to prevent MathJax from processing code blocks
        return `<pre class="bg-gray-100 p-3 rounded-md overflow-x-auto my-2 text-sm tex2jax_ignore"><code>${codeContent}</code></pre>`;
      })
      .replace(/\n/g, '<br />'); // Newlines
    return html;
  };

  return (
    <div
      ref={contentRef} // Attach ref to the div
      className="prose max-w-none text-gray-800"
      dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(content) }}
    />
  );
};