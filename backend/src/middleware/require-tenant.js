import { badRequest } from "../shared/http-errors.js";

export function requireTenant(req, _res, next) {
  const tenantId = req.header("x-tenant-id");
  if (!tenantId) return next(badRequest("Missing required header: x-tenant-id"));
  req.tenantId = tenantId;
  next();
}

