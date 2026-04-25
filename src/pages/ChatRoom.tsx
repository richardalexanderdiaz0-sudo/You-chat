import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/src/lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { Message, UserProfile } from '@/src/types';
import { ChevronLeft, Send, User, MoreVertical } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ChatRoom() {
  const { chatId } = useParams();
  const [user] = useAuthState(auth);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!chatId || !user) return;

    // Fetch messages
    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const msgs: Message[] = [];
      snap.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as Message);
      });
      setMessages(msgs);
    });

    // Fetch other user info
    const otherId = chatId.split('_').find(id => id !== user.uid);
    if (otherId) {
      onSnapshot(doc(db, 'users', otherId), (snap) => {
        if (snap.exists()) setOtherUser(snap.data() as UserProfile);
      });
    }

    return () => unsubscribe();
  }, [chatId, user]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !chatId || !user) return;

    const data = {
      senderId: user.uid,
      text: inputText,
      timestamp: serverTimestamp(),
    };

    setInputText('');

    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), data);
      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: inputText,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error sending message", error);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#f3f4f6]">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center h-16 bg-white px-4 shadow-sm border-b border-gray-100">
        <button 
          onClick={() => navigate('/')} 
          className="p-2 text-gray-500 hover:bg-gray-100 rounded-full"
        >
          <ChevronLeft size={24} />
        </button>
        <div className="flex flex-1 items-center gap-3 ml-2">
          <div className="h-10 w-10 shrink-0 rounded-xl bg-blue-100 overflow-hidden">
            {otherUser?.photoURL ? (
              <img src={otherUser.photoURL} alt={otherUser.displayName} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-blue-500">
                <User size={20} />
              </div>
            )}
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-900 truncate">{otherUser?.displayName || 'Cargando...'}</h1>
            <p className="text-[10px] text-green-500 font-bold uppercase tracking-wider">En línea</p>
          </div>
        </div>
        <button className="p-2 text-gray-400">
          <MoreVertical size={20} />
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto pt-20 pb-24 px-4 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isMe = msg.senderId === user?.uid;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[75%] rounded-2xl p-4 shadow-sm ${
                    isMe 
                      ? 'bg-blue-500 text-white rounded-tr-none' 
                      : 'bg-white text-gray-800 rounded-tl-none'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                  <p className={`mt-1 text-[9px] ${isMe ? 'text-blue-100' : 'text-gray-400'} text-right`}>
                    {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 bg-white p-4 border-t border-gray-100 safe-area-bottom">
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Escribe un mensaje..."
            className="flex-1 rounded-2xl bg-gray-50 px-4 py-3 text-sm focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500 text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-blue-600 active:scale-90 disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
          >
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}
