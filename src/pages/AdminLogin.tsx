import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Mail, User, Phone, ChevronRight, ArrowLeft } from 'lucide-react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection, addDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';

export default function AdminLogin() {
    const [isSignup, setIsSignup] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const navigate = useNavigate();
    const location = useLocation();
    const { signInWithGoogle, user, role } = useAuth();

    // Automatic redirection logic
    useEffect(() => {
        const processRedirect = async () => {
            if (user && role) {
                if (role === 'admin') {
                    navigate('/admin/dashboard');
                } else if (location.pathname !== '/admin/login' && location.pathname !== '/login') {
                    // Only auto-redirect non-admins if they are NOT on a login page
                    const state = location.state as any;
                    if (state?.action === 'add_to_cart' && state?.product) {
                        try {
                            const product = state.product;
                            await addDoc(collection(db, "carts"), {
                                userId: user.uid,
                                userEmail: user.email,
                                productId: product.id,
                                productTitle: product.title,
                                price: product.priceOnRequest ? 'On Request' : product.price,
                                imageUrl: product.images?.[0] || '',
                                status: 'active',
                                createdAt: new Date().toISOString()
                            });
                            alert("Successfully added to cart!");
                        } catch (err) {
                            console.error("Error adding to cart after login:", err);
                        }
                    }

                    const from = state?.from?.pathname || state?.returnTo || "/";
                    navigate(from);
                }
            }
        };
        processRedirect();
    }, [user, role, navigate, location]);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            if (isSignup) {
                if (formData.password !== formData.confirmPassword) {
                    throw new Error("Passwords do not match.");
                }
                const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
                const newUser = userCredential.user;
                const isAdminEmail = ['aadityas.aura.web@gmail.com', 'adityas.aura.web@gmail.com', 'aadityasaura@gmail.com', 'laksxhya@gmail.com'].includes(formData.email.trim().toLowerCase());
                const newRole = isAdminEmail ? 'admin' : 'user';

                await setDoc(doc(db, "users", newUser.uid), {
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                    role: newRole,
                    createdAt: new Date().toISOString()
                });
            } else {
                // Check if it's the special admin bypass
                const isSpecialAdmin = formData.email.trim().toLowerCase() === 'admin' && formData.password === '1246';
                const finalEmail = isSpecialAdmin ? 'aadityas.aura.web@gmail.com' : formData.email;
                const finalPassword = isSpecialAdmin ? 'admin123' : formData.password;

                await signInWithEmailAndPassword(auth, finalEmail, finalPassword);
            }
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Authentication failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[85vh] bg-[#f5f5f5] flex items-center justify-center p-5 py-14">
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-[440px] bg-white rounded-[20px] shadow-xl border border-[#e6e6e6] overflow-hidden"
            >
                <div className="h-1.5 w-full bg-[#0a0a0a]" />

                <div className="p-8 sm:p-10">
                    <div className="text-center mb-8">
                        <img
                            src="/logo.png"
                            alt="Aaditya's Aura"
                            className="w-16 h-16 mx-auto mb-4 rounded-full object-contain border border-[#e6e6e6] p-1 bg-white"
                        />
                        <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight text-[#0a0a0a] mb-1">
                            {isSignup ? 'Create Account' : 'Welcome Back'}
                        </h1>
                        <p className="text-[12px] text-[#6b6b6b] font-semibold uppercase tracking-[0.16em]">
                            {isSignup ? "Join Aaditya's Aura" : "Sign in to Aaditya's Aura"}
                        </p>
                    </div>

                    {user && role !== 'admin' && (
                        <div className="mb-6 p-4 bg-[#f5f5f5] border border-[#e6e6e6] rounded-[12px] text-center">
                            <p className="text-xs text-[#6b6b6b] mb-2">
                                Signed in as <span className="text-[#0a0a0a] font-bold">{user.email}</span>
                            </p>
                            <button
                                onClick={() => auth.signOut()}
                                className="text-[11px] font-bold uppercase tracking-widest text-[#ff6900] hover:underline cursor-pointer bg-transparent border-0"
                            >
                                Logout to switch account
                            </button>
                        </div>
                    )}

                    <form onSubmit={handleAuth} className="space-y-4">
                        <AnimatePresence mode="wait">
                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="bg-red-50 text-red-600 p-3.5 rounded-[12px] text-xs font-semibold border border-red-200 text-center"
                                >
                                    {error}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="space-y-3.5">
                            <AnimatePresence mode="popLayout">
                                {isSignup && (
                                    <motion.div
                                        key="name-field"
                                        initial={{ opacity: 0, x: -16 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 16 }}
                                        className="relative"
                                    >
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6b6b6b]" size={18} />
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full bg-[#f5f5f5] border border-[#e6e6e6] rounded-[12px] py-3.5 pl-12 pr-4 text-[14px] text-[#0a0a0a] focus:outline-none focus:border-[#0a0a0a] focus:bg-white transition-all"
                                            placeholder="Full Name"
                                            required={isSignup}
                                        />
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6b6b6b]" size={18} />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full bg-[#f5f5f5] border border-[#e6e6e6] rounded-[12px] py-3.5 pl-12 pr-4 text-[14px] text-[#0a0a0a] focus:outline-none focus:border-[#0a0a0a] focus:bg-white transition-all"
                                    placeholder="Email Address"
                                    required
                                />
                            </div>

                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6b6b6b]" size={18} />
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="w-full bg-[#f5f5f5] border border-[#e6e6e6] rounded-[12px] py-3.5 pl-12 pr-4 text-[14px] text-[#0a0a0a] focus:outline-none focus:border-[#0a0a0a] focus:bg-white transition-all"
                                    placeholder="Password"
                                    required
                                />
                            </div>

                            <AnimatePresence mode="popLayout">
                                {isSignup && (
                                    <motion.div
                                        key="confirm-password"
                                        initial={{ opacity: 0, x: -16 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 16 }}
                                        className="relative"
                                    >
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6b6b6b]" size={18} />
                                        <input
                                            type="password"
                                            value={formData.confirmPassword}
                                            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                            className="w-full bg-[#f5f5f5] border border-[#e6e6e6] rounded-[12px] py-3.5 pl-12 pr-4 text-[14px] text-[#0a0a0a] focus:outline-none focus:border-[#0a0a0a] focus:bg-white transition-all"
                                            placeholder="Confirm Password"
                                            required={isSignup}
                                        />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-4 bg-[#0a0a0a] hover:bg-[#ff6900] text-white font-bold text-[13px] uppercase tracking-[0.1em] rounded-full flex items-center justify-center gap-2 group disabled:opacity-50 transition-colors cursor-pointer border-0"
                        >
                            {loading ? (isSignup ? 'Creating Account...' : 'Signing In...') : (isSignup ? 'Create Account' : 'Sign In')}
                            {!loading && <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />}
                        </button>

                        <div className="relative my-6 text-center">
                            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#e6e6e6]" /></div>
                            <span className="relative px-4 bg-white text-[11px] font-bold uppercase tracking-widest text-[#6b6b6b]">Or continue with</span>
                        </div>

                        <button
                            type="button"
                            onClick={signInWithGoogle}
                            className="w-full py-3.5 bg-white border border-[#e6e6e6] hover:border-[#0a0a0a] rounded-full flex items-center justify-center gap-3 transition-colors font-bold text-[#0a0a0a] text-[14px] cursor-pointer"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            Continue with Google
                        </button>

                        <div className="mt-6 pt-6 border-t border-[#e6e6e6] text-center">
                            <button
                                type="button"
                                onClick={() => setIsSignup(!isSignup)}
                                className="text-[13px] text-[#6b6b6b] hover:text-[#0a0a0a] transition-colors cursor-pointer bg-transparent border-0"
                            >
                                {isSignup ? 'Already have an account? ' : "Don't have an account? "}
                                <span className="text-[#ff6900] font-bold hover:underline">
                                    {isSignup ? 'Sign In' : 'Create Account'}
                                </span>
                            </button>
                        </div>
                    </form>
                </div>
            </motion.div>
        </div>
    );
}
