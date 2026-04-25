import React, { useState } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Mail, Lock, User, LogIn } from 'lucide-react';
import { motion } from 'motion/react';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleUserCreation = async (user: any) => {
    const userRef = doc(db, 'users', user.uid);
    try {
      const userSnap = await getDoc(userRef);
      
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || name,
          photoURL: user.photoURL || null,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await handleUserCreation(result.user);
      navigate('/');
    } catch (err: any) {
      console.error("Google Auth Error:", err);
      // More descriptive error for debugging
      if (err.code === 'auth/popup-blocked') {
        setError('El navegador bloqueó la ventana emergente. Por favor, permite pop-ups.');
      } else if (err.code === 'auth/unauthorized-domain') {
        setError('Este dominio no está autorizado en Firebase. Verifica la consola de Firebase.');
      } else {
        setError(`Error: ${err.code || 'al iniciar sesión con Google'}`);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(result.user, { displayName: name });
        await handleUserCreation(result.user);
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message.includes('auth/invalid-credential') ? 'Credenciales inválidas' : 'Error en la autenticación');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="bg-blue-500 p-8 text-center text-white">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20">
            <MessageSquare size={32} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Your Chats</h1>
          <p className="mt-2 text-blue-100 italic">Conecta con personas cerca de ti</p>
        </div>

        <div className="p-8">
          <div className="mb-8 flex rounded-lg bg-gray-100 p-1">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-all ${
                isLogin ? 'bg-white shadow-sm' : 'text-gray-500'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-all ${
                !isLogin ? 'bg-white shadow-sm' : 'text-gray-500'
              }`}
            >
              Registrarse
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="relative">
                <User className="absolute top-3 left-3 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Nombre completo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-3 pr-4 pl-10 focus:border-blue-500 focus:outline-none"
                  required
                />
              </div>
            )}
            <div className="relative">
              <Mail className="absolute top-3 left-3 text-gray-400" size={20} />
              <input
                type="email"
                placeholder="Correo electrónico"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-gray-200 py-3 pr-4 pl-10 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
            <div className="relative">
              <Lock className="absolute top-3 left-3 text-gray-400" size={20} />
              <input
                type="password"
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-gray-200 py-3 pr-4 pl-10 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-500 py-3 font-semibold text-white transition-colors hover:bg-blue-600 active:scale-95"
            >
              {isLogin ? <LogIn size={20} /> : <User size={20} />}
              {isLogin ? 'Entrar' : 'Crear Cuenta'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-4 text-gray-400">
            <div className="h-[1px] flex-1 bg-gray-200"></div>
            <span className="text-sm">o</span>
            <div className="h-[1px] flex-1 bg-gray-200"></div>
          </div>

          <button
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-gray-200 py-3 font-medium transition-all hover:bg-gray-50 active:scale-95"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="h-5 w-5" />
            Continuar con Google
          </button>
        </div>
      </motion.div>
    </div>
  );
}
