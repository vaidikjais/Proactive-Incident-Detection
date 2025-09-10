export default function NotificationPreview({ template, onAction = () => {} }) {
  if (!template) return null
  const message = template.variables.join(' • ') // demo-friendly
  return (
    <div className="bg-white p-3 rounded shadow-sm">
      <div className="text-sm mb-2">{message}</div>
      <div className="flex gap-2">
        {(template.buttons || []).map((b, idx) => (
          <button
            key={idx}
            onClick={() => onAction(b.payload)}
            className="px-3 py-1 bg-green-600 text-white rounded"
          >
            {b.title}
          </button>
        ))}
      </div>
    </div>
  )
}
