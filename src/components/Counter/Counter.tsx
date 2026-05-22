import './Counter.css';
import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div className="counter-wrapper">
      <button
        type="button"
        className="counter"
        onClick={() => setCount(c => c + 1)}
      >
        Count is {count}
      </button>
      <button
        type="button"
        className="reset"
        style={{ marginLeft: '1rem' }}
        onClick={() => setCount(0)}
      >
        Reset
      </button>
    </div>
  );
}
