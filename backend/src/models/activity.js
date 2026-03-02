import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, index: true },
    actorId: { type: String, required: true },
    actorName: { type: String, required: true },
    type: { type: String, required: true },
    entityId: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, required: false }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

ActivitySchema.index({ tenantId: 1, createdAt: -1 });

export const Activity = mongoose.model("Activity", ActivitySchema);

