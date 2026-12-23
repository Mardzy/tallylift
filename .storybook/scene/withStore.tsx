import type { WritableStore } from '../../lib/store/fs-store';
import { useStore, useStoreContext } from '../../src/app/storeContext';
import { DataProvider } from '../../src/data/hooks';

/**
 * Hands the open data folder's store to a screen story's render, inside the data provider the screens read from (as
 * the app's `ScreenOutlet` does). A screen takes `store` as a prop, and a story in `src/features` may not import
 * `src/app`. Use it inside `withScreen`: `render: () => <WithStore>{store => ...}</WithStore>`.
 */
export function WithStore({ children }: { children: (store: WritableStore) => React.ReactNode }) {
  const store = useStore();
  const source = useStoreContext(s => s.source);
  if (!source) throw new Error('no data folder is open');
  return <DataProvider source={source}>{children(store)}</DataProvider>;
}
