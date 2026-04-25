import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/src/lib/firebase';
import { collection, query, getDocs, doc, setDoc, serverTimestamp, where } from 'firebase/firestore';
import { UserProfile } from '@/src/types';
import { UserPlus, Navigation, Map as MapIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Fix for leaflet icons in React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function RecenterMap({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position);
  }, [position, map]);
  return null;
}

export default function Discover() {
  const [user] = useAuthState(auth);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [myPos, setMyPos] = useState<[number, number] | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMyPos([pos.coords.latitude, pos.coords.longitude]);
        },
        (err) => {
          console.error("Discovery Location Error:", err);
          // Si hay error (bloqueo o timeout), mostramos un aviso
          if (err.code === 1) {
            alert("Permiso de ubicación denegado. Por favor, actívalo para usar el mapa.");
          } else {
            alert("No se pudo obtener tu ubicación. Verifica tu GPS.");
          }
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    } else {
      alert("Tu navegador no soporta geolocalización.");
    }

    const fetchUsers = async () => {
      try {
        const q = query(collection(db, 'users'));
        const snap = await getDocs(q);
        const fetched: UserProfile[] = [];
        snap.forEach((docSnap) => {
          if (docSnap.id !== user?.uid) {
            fetched.push(docSnap.data() as UserProfile);
          }
        });
        setUsers(fetched);
      } catch (err) {
        console.error("Error al obtener usuarios:", err);
      }
    };

    fetchUsers();
  }, [user]);

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(1);
  };

  const startChat = async (otherUser: UserProfile) => {
    if (!user) return;
    const chatId = [user.uid, otherUser.uid].sort().join('_');
    const chatRef = doc(db, 'chats', chatId);
    await setDoc(chatRef, {
      participants: [user.uid, otherUser.uid],
      updatedAt: serverTimestamp(),
      lastMessage: 'Chat iniciado'
    }, { merge: true });
    
    navigate(`/chat/${chatId}`);
  };

  return (
    <div className="relative w-full bg-gray-100" style={{ height: 'calc(100vh - 144px)' }}>
      {!myPos ? (
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <div className="mb-4 animate-bounce rounded-full bg-blue-100 p-4 text-blue-500">
            <Navigation size={40} />
          </div>
          <h3 className="text-lg font-bold">Buscando tu ubicación...</h3>
          <p className="mt-2 text-sm text-gray-500">Por favor permite el acceso a la ubicación para ver personas cerca de ti.</p>
        </div>
      ) : (
        <div className="h-full w-full relative">
          <MapContainer 
            center={myPos} 
            zoom={13} 
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            <RecenterMap position={myPos} />
            
            {users.map((u) => u.lastLocation && (
              <Marker key={u.uid} position={[u.lastLocation.lat, u.lastLocation.lng]}>
                <Popup>
                  <div className="min-w-[160px] p-2 text-center font-sans">
                    <div className="mx-auto mb-2 h-12 w-12 overflow-hidden rounded-full border border-gray-100">
                      <img 
                        src={u.photoURL || `https://ui-avatars.com/api/?name=${u.displayName}`} 
                        alt={u.displayName} 
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <h4 className="font-bold text-gray-900">{u.displayName}</h4>
                    <p className="text-[10px] text-gray-500 italic">
                      {u.lastLocation.city || 'Ubicación remota'}
                    </p>
                    <div className="my-2 text-xs font-semibold text-blue-500">
                      A {calculateDistance(myPos[0], myPos[1], u.lastLocation.lat, u.lastLocation.lng)} km de ti
                    </div>
                    <button
                      onClick={() => startChat(u)}
                      className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg bg-blue-500 py-2 text-white transition-colors hover:bg-blue-600 active:scale-95"
                    >
                      <UserPlus size={14} />
                      <span>Agregar</span>
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          <div className="absolute top-6 left-6 z-[1000] flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 shadow-lg backdrop-blur-sm">
            <MapIcon size={16} className="text-blue-500" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-600">Explorar Nexus</span>
          </div>
        </div>
      )}
    </div>
  );
}
