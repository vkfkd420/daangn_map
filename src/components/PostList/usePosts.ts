import { useEffect, useState } from 'react';

export type Post = { id: number; title: string };

export function usePosts(limit = 5) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`https://jsonplaceholder.typicode.com/posts?_limit=${limit}`)
      .then((r) => r.json())
      .then((data) => setPosts(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [limit]);

  return { posts, loading, error };
}
