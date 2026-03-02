import { ActivityFeed } from "./components/ActivityFeed.jsx";

export default function App() {
  return (
    <main className="page">
      <section className="feed-shell">
        <header className="feed-header">
          <h1>Activity Feed</h1>
          <p>Tenant-isolated feed with cursor pagination and optimistic create.</p>
        </header>
        <ActivityFeed />
      </section>
    </main>
  );
}

