import { supabase } from "../config/supabase.js"
import { getChanges } from "../utils/getChanges.js"

export async function createActivityLog({
  adminId,
  adminName,
  action,
  entityType,
  entityId = null,
  entityLabel = null,
  oldData = null,
  newData = null,
}) {
  const changes = oldData && newData ? getChanges(oldData, newData) : null

  const { error } = await supabase.from("activity_logs").insert({
    admin_id: adminId || null,
    admin_name: adminName || "Unknown admin",
    action,
    entity_type: entityType,
    entity_id: entityId,
    entity_label: entityLabel,
    old_data: oldData,
    new_data: newData,
    changes,
  })

  if (error) {
    console.error("Activity log error:", error.message)
  }
}
