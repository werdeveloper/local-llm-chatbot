import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Message({ role, content, typing }) {
  let body;
  if (typing) {
    body = <span className="typing">●●●</span>;
  } else if (role === "assistant") {
    // react-markdown turns Markdown into React elements (not innerHTML),
    // so raw <script> from the model is NOT executed -> safe from XSS.
    // remark-gfm adds GitHub extras: tables, ~~strike~~, task lists.
    body = (
      <div className="markdown">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: (props) => <a {...props} target="_blank" rel="noreferrer" />,
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  } else {
    body = content; // user text stays plain
  }

  return (
    <div className={`msg ${role}`}>
      <div className="bubble">{body}</div>
    </div>
  );
}
