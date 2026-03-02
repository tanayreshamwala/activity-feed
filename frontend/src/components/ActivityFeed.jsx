import { memo, useCallback, useEffect, useRef, useState } from "react";
import { createActivity, fetchActivities } from "../api/activities.js";

const PAGE_SIZE = 20;
const COMMON_ACTIVITY_TYPES = [
  "post.created",
  "post.updated",
  "comment.created",
  "comment.deleted",
  "task.completed",
  "status.updated"
];

function makeMockActivity(type, actorName) {
  return {
    actorId: `mock_${Date.now()}`,
    actorName,
    type,
    entityId: `entity_${Date.now()}`,
    metadata: {
      source: "realtime-mock"
    }
  };
}

export function ActivityFeed() {
  const [activities, setActivities] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("");
  const [form, setForm] = useState({
    actorId: "",
    actorName: "",
    type: "",
    entityId: "",
    metadata: ""
  });
  const isLoadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const cursorRef = useRef(null);

  const mergeWithoutDuplicates = useCallback((current, incoming) => {
    const seen = new Set(current.map((item) => item._id));
    const appended = incoming.filter((item) => !seen.has(item._id));
    return [...current, ...appended];
  }, []);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  const loadActivities = useCallback(
    async (nextCursor) => {
      if (isLoadingRef.current) return;
      if (!hasMoreRef.current && nextCursor) return;

      isLoadingRef.current = true;
      setIsLoading(true);
      setError("");
      try {
        const data = await fetchActivities({
          cursor: nextCursor,
          limit: PAGE_SIZE
        });

        setActivities((prev) => mergeWithoutDuplicates(prev, data.items ?? []));
        setCursor(data.nextCursor ?? null);
        setHasMore(Boolean(data.nextCursor));
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        isLoadingRef.current = false;
        setIsLoading(false);
      }
    },
    [mergeWithoutDuplicates]
  );

  useEffect(() => {
    loadActivities(null);
  }, [loadActivities]);

  const onScroll = useCallback(() => {
    if (!hasMoreRef.current || isLoadingRef.current) return;
    const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 400;
    if (nearBottom) {
      loadActivities(cursorRef.current);
    }
  }, [loadActivities]);

  useEffect(() => {
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [onScroll]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const mock = makeMockActivity("status.updated", "Live Bot");
      const optimisticItem = {
        _id: `realtime_${Date.now()}`,
        tenantId: "tenant_demo",
        ...mock,
        createdAt: new Date().toISOString()
      };
      setActivities((prev) => [optimisticItem, ...prev]);
    }, 60000);

    return () => window.clearInterval(intervalId);
  }, []);

  const onChangeForm = useCallback((event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }, []);

  const onSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (isCreating) return;

      const trimmedPayload = {
        actorId: form.actorId.trim(),
        actorName: form.actorName.trim(),
        type: form.type.trim(),
        entityId: form.entityId.trim()
      };

      if (!trimmedPayload.actorId || !trimmedPayload.actorName || !trimmedPayload.type || !trimmedPayload.entityId) {
        setError("actorId, actorName, type, and entityId are required");
        return;
      }

      let metadataValue;
      if (form.metadata.trim()) {
        try {
          metadataValue = JSON.parse(form.metadata);
        } catch {
          setError("metadata must be valid JSON");
          return;
        }
      }

      const payload = {
        ...trimmedPayload,
        ...(metadataValue !== undefined ? { metadata: metadataValue } : {})
      };

      const tempId = `temp_${Date.now()}`;
      const optimisticItem = {
        _id: tempId,
        tenantId: "tenant_demo",
        ...payload,
        createdAt: new Date().toISOString(),
        isOptimistic: true
      };

      setError("");
      setIsCreating(true);
      setActivities((prev) => [optimisticItem, ...prev]);

      try {
        const created = await createActivity(payload);
        setActivities((prev) => prev.map((item) => (item._id === tempId ? created : item)));
        setForm({
          actorId: "",
          actorName: "",
          type: "",
          entityId: "",
          metadata: ""
        });
      } catch (createError) {
        setActivities((prev) => prev.filter((item) => item._id !== tempId));
        setError(`Create failed. Rolled back optimistic item. ${createError.message}`);
      } finally {
        setIsCreating(false);
      }
    },
    [form, isCreating]
  );

  const filteredActivities = activities.filter((activity) => {
    const matchesType = typeFilter === "all" || activity.type === typeFilter;
    const actorValue = activity.actorName?.toLowerCase() ?? "";
    const matchesActor = actorFilter.trim() === "" || actorValue.includes(actorFilter.toLowerCase().trim());
    return matchesType && matchesActor;
  });

  const availableTypes = Array.from(new Set(activities.map((item) => item.type))).filter(Boolean);
  const suggestedTypes = Array.from(new Set([...COMMON_ACTIVITY_TYPES, ...availableTypes]));

  return (
    <section className="feed">
      <form className="create-form" onSubmit={onSubmit}>
        <div className="grid">
          <input name="actorId" placeholder="Actor ID" value={form.actorId} onChange={onChangeForm} />
          <input name="actorName" placeholder="Actor Name" value={form.actorName} onChange={onChangeForm} />
          <input
            name="type"
            placeholder="Activity Type"
            value={form.type}
            onChange={onChangeForm}
            list="activity-type-suggestions"
          />
          <input name="entityId" placeholder="Entity ID" value={form.entityId} onChange={onChangeForm} />
        </div>
        <datalist id="activity-type-suggestions">
          {suggestedTypes.map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
        <textarea
          name="metadata"
          placeholder='Metadata JSON (optional), e.g. {"commentId":"c_101"}'
          value={form.metadata}
          onChange={onChangeForm}
          rows={2}
        />
        <button type="submit" disabled={isCreating}>
          {isCreating ? "Creating..." : "Create Activity"}
        </button>
      </form>

      <div className="filters">
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
          <option value="all">All Types</option>
          {availableTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <input
          placeholder="Filter by actor name"
          value={actorFilter}
          onChange={(event) => setActorFilter(event.target.value)}
        />
      </div>

      {error ? <p className="state error">{error}</p> : null}

      {filteredActivities.length === 0 && !isLoading ? <p className="state">No activities found.</p> : null}

      <ul className="list">
        {filteredActivities.map((activity) => (
          <ActivityItem key={activity._id} activity={activity} />
        ))}
      </ul>

      {isLoading ? <p className="state">Loading activities...</p> : null}
      {!hasMore && filteredActivities.length > 0 ? <p className="state">You reached the end.</p> : null}
    </section>
  );
}

const ActivityItem = memo(function ActivityItem({ activity }) {
  return (
    <li className={`item ${activity.isOptimistic ? "optimistic" : ""}`}>
      <div className="row">
        <strong>{activity.actorName}</strong>
        <span>{new Date(activity.createdAt).toLocaleString()}</span>
      </div>
      <p>
        <code>{activity.type}</code> on <code>{activity.entityId}</code>
      </p>
      {activity.metadata ? (
        <pre>{JSON.stringify(activity.metadata, null, 2)}</pre>
      ) : (
        <p className="muted">No metadata</p>
      )}
      {activity.isOptimistic ? <small>Pending sync...</small> : null}
    </li>
  );
});
