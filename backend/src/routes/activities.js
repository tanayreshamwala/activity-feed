import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Activity } from "../models/activity.js";
import { badRequest } from "../shared/http-errors.js";
import { activityQueue, isQueueEnabled } from "../shared/activity-queue.js";

export const activitiesRouter = Router();

const CreateActivityBody = z
  .object({
    actorId: z.string().min(1),
    actorName: z.string().min(1),
    type: z.string().min(1),
    entityId: z.string().min(1),
    metadata: z.unknown().optional()
  })
  .strict();

activitiesRouter.post("/", async (req, res, next) => {
  try {
    const body = CreateActivityBody.safeParse(req.body);
    if (!body.success) return next(badRequest("Invalid request body", body.error.flatten()));

    if (!isQueueEnabled) {
      const doc = await Activity.create({
        tenantId: req.tenantId,
        ...body.data
      });

      return res.status(201).json({
        _id: doc._id,
        tenantId: doc.tenantId,
        actorId: doc.actorId,
        actorName: doc.actorName,
        type: doc.type,
        entityId: doc.entityId,
        metadata: doc.metadata,
        createdAt: doc.createdAt,
        queued: false
      });
    }

    const payload = {
      _id: new mongoose.Types.ObjectId().toString(),
      tenantId: req.tenantId,
      ...body.data,
      createdAt: new Date().toISOString()
    };

    const idempotencyKey = req.header("x-idempotency-key");
    await activityQueue.add("activity.create", payload, {
      jobId: idempotencyKey ? `${req.tenantId}:${idempotencyKey}` : undefined
    });

    return res.status(202).json({
      ...payload,
      queued: true
    });
  } catch (err) {
    next(err);
  }
});

activitiesRouter.get("/", async (req, res, next) => {
  try {
    const limitRaw = req.query.limit ?? "20";
    const limit = Number(limitRaw);
    if (!Number.isFinite(limit) || limit <= 0) return next(badRequest("limit must be a positive number"));
    const cappedLimit = Math.min(limit, 100);

    const cursorRaw = req.query.cursor;
    let cursorDate;
    if (typeof cursorRaw === "string" && cursorRaw.length > 0) {
      cursorDate = new Date(cursorRaw);
      if (Number.isNaN(cursorDate.getTime())) {
        return next(badRequest("cursor must be an ISO date string"));
      }
    }

    // Cursor pagination: return items strictly older than cursor.
    const query = cursorDate
      ? { tenantId: req.tenantId, createdAt: { $lt: cursorDate } }
      : { tenantId: req.tenantId };

    const projection = {
      _id: 1,
      tenantId: 1,
      actorId: 1,
      actorName: 1,
      type: 1,
      entityId: 1,
      metadata: 1,
      createdAt: 1
    };

    const items = await Activity.find(query, projection)
      .sort({ createdAt: -1 })
      .limit(cappedLimit)
      .lean();

    const nextCursor = items.length > 0 ? items[items.length - 1].createdAt.toISOString() : null;

    return res.json({
      items,
      nextCursor
    });
  } catch (err) {
    next(err);
  }
});
