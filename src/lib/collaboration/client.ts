
import * as Y from 'yjs';
import { HocuspocusProvider } from '@hocuspocus/provider';

export const createProvider = (roomName: string, user?: any) => {
  if (typeof window === 'undefined') return null;

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host; 
  
  // Connect to our custom server endpoint via Next.js proxy
  const wsUrl = `${protocol}//${host}/collab-ws`;

  const doc = new Y.Doc();
  
  const provider = new HocuspocusProvider({
    url: wsUrl,
    name: roomName,
    document: doc,
    onSynced: () => {
        // Set user awareness when connected
        if (user) {
            provider.awareness?.setLocalStateField('user', {
                id: user.id,
                name: user.name,
                color: '#' + Math.floor(Math.random()*16777215).toString(16) // Random color
            });
        }
    }
  });

  return { doc, provider };
};
