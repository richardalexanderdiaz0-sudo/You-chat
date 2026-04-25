import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/src/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useState, useEffect } from 'react';
import { User, Calendar, Mail, MapPin } from 'lucide-react';
import { motion } from 'motion/react';

export default function Profile() {
  const [user] = useAuthState(auth);
  const [extraData, setExtraData] = useState<any>(null);

  useEffect(() => {
    if (user) {
      const fetchExtra = async () => {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          setExtraData(snap.data());
        }
      };
      fetchExtra();
    }
  }, [user]);

  if (!user) return null;

  const formatDate = (date: any) => {
    if (!date) return 'Cargando...';
    const d = date.toDate ? date.toDate() : new Date(date);
    return new Intl.DateTimeFormat('es-ES', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }).format(d);
  };

  return (
    <div className="p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="overflow-hidden rounded-3xl bg-white shadow-sm"
      >
        <div className="relative h-32 bg-gradient-to-r from-blue-400 to-blue-600">
          <div className="absolute -bottom-12 left-6 h-24 w-24 rounded-2xl border-4 border-white bg-white shadow-lg overflow-hidden">
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.displayName || ''} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gray-100 text-blue-500">
                <User size={40} />
              </div>
            )}
          </div>
        </div>

        <div className="mt-16 p-8">
          <h2 className="text-2xl font-bold text-gray-900">{user.displayName || 'Usuario'}</h2>
          <p className="text-gray-500">{user.email}</p>

          <div className="mt-8 space-y-6">
            <div className="flex items-center gap-4 rounded-2xl bg-gray-50 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Calendar size={20} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Se unió el</p>
                <p className="font-medium text-gray-700">{formatDate(extraData?.createdAt)}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl bg-gray-50 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-600">
                <MapPin size={20} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Ubicación</p>
                <p className="font-medium text-gray-700">
                  {extraData?.lastLocation ? `${extraData.lastLocation.lat.toFixed(2)}, ${extraData.lastLocation.lng.toFixed(2)}` : 'No compartida'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl bg-gray-50 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                <Mail size={20} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Estado de Cuenta</p>
                <p className="font-medium text-gray-700">{user.emailVerified ? 'Verificada' : 'Pendiente de verificación'}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
