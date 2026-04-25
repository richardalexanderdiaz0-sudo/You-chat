import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/src/lib/firebase';
import { collection, query, where, onSnapshot, orderBy, doc } from 'firebase/firestore';
import { useState, useEffect } from 'react';
import { Chat, UserProfile } from '@/src/types';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Search, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Chats() {
  const [user] = useAuthState(auth);
  const [chats, setChats] = useState<Chat[]>([]);
  const [participants, setParticipants] = useState<Record<string, UserProfile>>({});
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const chatList: Chat[] = [];
      snap.forEach((doc) => {
        chatList.push({ id: doc.id, ...doc.data() } as Chat);
      });
      setChats(chatList);

      // Fetch participants data
      chatList.forEach(chat => {
        const otherId = chat.participants.find(p => p !== user.uid);
        if (otherId && !participants[otherId]) {
          onSnapshot(doc(db, 'users', otherId), (userSnap) => {
            if (userSnap.exists()) {
              setParticipants(prev => ({ ...prev, [otherId]: userSnap.data() as UserProfile }));
            }
          });
        }
      });
    });

    return () => unsubscribe();
  }, [user]);

  return (
    <div className="p-6">
      <div className="mb-6 relative">
        <Search className="absolute top-3 left-4 text-gray-400" size={20} />
        <input 
          type="text" 
          placeholder="Buscar chats..." 
          className="w-full rounded-2xl border-none bg-white py-3 pr-4 pl-12 shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
        />
      </div>

      <div className="space-y-3">
        <AnimatePresence>
          {chats.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="mb-4 rounded-full bg-gray-100 p-6 text-gray-300">
                <MessageCircle size={64} />
              </div>
              <h3 className="text-gray-500 font-medium">No tienes chats activos</h3>
              <p className="text-xs text-gray-400 mt-1">¡Ve a "Conoce" para encontrar personas!</p>
            </motion.div>
          ) : (
            chats.map((chat) => {
              const otherId = chat.participants.find(p => p !== user?.uid);
              const otherUser = otherId ? participants[otherId] : null;

              return (
                <motion.div
                  key={chat.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  onClick={() => navigate(`/chat/${chat.id}`)}
                  className="flex cursor-pointer items-center gap-4 rounded-2xl bg-white p-4 shadow-sm transition-all hover:bg-gray-50 active:scale-[0.98]"
                >
                  <div className="relative h-14 w-14 shrink-0 rounded-2xl bg-gray-100 overflow-hidden">
                    {otherUser?.photoURL ? (
                      <img src={otherUser.photoURL} alt={otherUser.displayName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-blue-100 text-blue-500">
                        <User size={24} />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 overflow-hidden">
                    <div className="flex items-center justify-between">
                      <h4 className="truncate font-bold text-gray-900">{otherUser?.displayName || 'Cargando...'}</h4>
                      <span className="text-[10px] text-gray-400">
                        {chat.updatedAt?.toDate ? chat.updatedAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <p className="truncate text-sm text-gray-500">{chat.lastMessage}</p>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
