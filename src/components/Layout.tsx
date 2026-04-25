import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { MessageCircle, Map, User, LogOut } from 'lucide-react';
import { auth, db } from '@/src/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Basic location tracking
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        if (auth.currentUser) {
          const userRef = doc(db, 'users', auth.currentUser.uid);
          // Simple reverse geocoding would be nice but requires an API key or service
          // For now just save lat/lng
          await updateDoc(userRef, {
            lastLocation: {
              lat: latitude,
              lng: longitude,
              updatedAt: new Date().toISOString()
            }
          });
        }
      }, (error) => {
        console.warn("Location permission denied or unavailable", error);
      }, {
        enableHighAccuracy: true
      });
    }
  }, []);

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/auth');
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 pb-[72px]">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-white px-6 py-4 shadow-sm">
        <h1 className="text-xl font-bold text-blue-500">Your Chats</h1>
        <button 
          onClick={handleLogout}
          className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
        >
          <LogOut size={20} />
        </button>
      </header>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 flex h-18 items-center justify-around bg-white border-t border-gray-100 px-6 safe-area-bottom">
        <NavLink 
          to="/" 
          className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-blue-500' : 'text-gray-400'}`}
        >
          <MessageCircle size={24} />
          <span className="text-[10px] uppercase tracking-wider font-bold">Chats</span>
        </NavLink>
        
        <NavLink 
          to="/discover" 
          className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-blue-500' : 'text-gray-400'}`}
        >
          <Map size={24} />
          <span className="text-[10px] uppercase tracking-wider font-bold">Conoce</span>
        </NavLink>

        <NavLink 
          to="/profile" 
          className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-blue-500' : 'text-gray-400'}`}
        >
          <User size={24} />
          <span className="text-[10px] uppercase tracking-wider font-bold">Perfil</span>
        </NavLink>
      </nav>
    </div>
  );
}
