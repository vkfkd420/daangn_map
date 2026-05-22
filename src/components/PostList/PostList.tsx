import { usePosts } from './usePosts';

export default function PostList() {
  const { posts, loading, error } = usePosts();

  if (loading) return <p>Loading posts…</p>;
  if (error) return <p style={{ color: 'red' }}>Error: {error}</p>;

  return (
    <section id="posts" style={{ marginTop: '2rem' }}>
      <h2>Sample Posts</h2>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>{p.title}</li>
        ))}
      </ul>
    </section>
  );
}
