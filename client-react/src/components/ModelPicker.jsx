export default function ModelPicker({ models, value, onChange, disabled }) {
  if (models.length === 0) return <span className="model-missing">No models found</span>;

  return (
    <label className="model-picker">
      Model
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
        {/* keep an old chat's model visible even if it was removed from Ollama */}
        {value && !models.includes(value) && <option value={value}>{value} (missing)</option>}
        {models.map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
      </select>
    </label>
  );
}
