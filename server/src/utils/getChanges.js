export function getChanges(oldData = {}, newData = {}) {
  const changes = {}

  for (const key of Object.keys(newData)) {
    if (
      key === "updated_at" ||
      key === "edited_at" ||
      key === "password_hash"
    ) {
      continue
    }

    const oldValue = oldData?.[key]
    const newValue = newData?.[key]

    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changes[key] = {
        from: oldValue,
        to: newValue,
      }
    }
  }

  return changes
}
