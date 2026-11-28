export default function Sidebar({ chats, activeId, onSelect, onNew, onDelete }) {
  // Newest chat on top
  const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <aside className="sidebar">
      <button className="new-chat" onClick={onNew}>+ New chat</button>
      <ul>
        {sorted.map((c) => (
          <li key={c.id} className={c.id === activeId ? "active" : ""}>
            <button className="chat-link" onClick={() => onSelect(c.id)} title={c.title}>
              {c.title}
            </button>
            <button
              className="delete"
              onClick={() => onDelete(c.id)}
              aria-label={`Delete chat ${c.title}`}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {chats.length === 0 && <p className="sidebar-empty">No saved chats yet</p>}
    </aside>
  );
}
