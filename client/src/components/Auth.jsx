import './Auth.css';
import { useState } from 'react';
import { apiRequest } from '../services/api';
import {
    Leaf,
    Mail,
    Lock,
    User,
    ArrowRight,
    TreePine,
    Sprout,
    Globe2
} from 'lucide-react';

function Auth({ onLogin }) {
    const [isRegister, setIsRegister] = useState(false);

    const [form, setForm] = useState({
        name: '',
        email: '',
        password: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setMessage('');
        setLoading(true);

        try {
            const endpoint = isRegister
                ? '/auth/register'
                : '/auth/login';

            const payload = isRegister
                ? form
                : {
                    email: form.email,
                    password: form.password
                };

            const data = await apiRequest(endpoint, {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            if (isRegister) {
                setMessage('Registration successful! Please log in.');

                setIsRegister(false);

                setForm({
                    name: '',
                    email: form.email,
                    password: ''
                });
            } else {
                localStorage.setItem('token', data.token);
                localStorage.setItem(
                    'user',
                    JSON.stringify(data.user)
                );

                onLogin(data.user);
            }

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">

            {/* BRAND PANEL */}
            <section className="auth-brand">

                <div className="auth-brand-decoration">
                    <TreePine className="decor-tree decor-tree-one" />
                    <TreePine className="decor-tree decor-tree-two" />
                    <Leaf className="decor-leaf decor-leaf-one" />
                    <Leaf className="decor-leaf decor-leaf-two" />
                </div>

                <div className="auth-brand-content">

                    <div className="brand-icon">
                        <Leaf size={30} />
                    </div>

                    <span className="brand-kicker">
                        GROWING A SUSTAINABLE FUTURE
                    </span>

                    <h1>TerraSync</h1>

                    <p className="brand-tagline">
                        Synchronizing Projects.
                        <br />
                        Sustaining Earth.
                    </p>

                    <div className="brand-description">
                        Manage environmental initiatives,
                        monitor real-world impact and
                        build a greener tomorrow.
                    </div>

                    <div className="brand-features">

                        <div className="brand-feature">
                            <TreePine size={19} />
                            <span>Greener Communities</span>
                        </div>

                        <div className="brand-feature">
                            <Sprout size={19} />
                            <span>Sustainable Growth</span>
                        </div>

                        <div className="brand-feature">
                            <Globe2 size={19} />
                            <span>Environmental Impact</span>
                        </div>

                    </div>

                    <div className="brand-bottom">
                        <Leaf size={17} />
                        <span>Small actions. Lasting impact.</span>
                    </div>

                </div>
            </section>

            {/* AUTHENTICATION CARD */}
            <section className="auth-card">

                <div className="auth-heading">

                    <span className="eyebrow">
                        ENVIRONMENTAL PROJECT MANAGEMENT
                    </span>

                    <h2>
                        {isRegister
                            ? 'Create your account'
                            : 'Welcome back'}
                    </h2>

                    <p>
                        {isRegister
                            ? 'Join TerraSync and start making an impact.'
                            : 'Sign in to continue to your workspace.'}
                    </p>

                </div>

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="auth-success">
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    {isRegister && (
                        <div className="form-group">
                            <label htmlFor="auth-name">
                                Full name
                            </label>

                            <div className="input-wrapper">
                                <User size={18} />

                                <input
                                    id="auth-name"
                                    type="text"
                                    name="name"
                                    placeholder="Enter your name"
                                    value={form.name}
                                    onChange={handleChange}
                                    minLength="2"
                                    maxLength="100"
                                    autoComplete="name"
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="auth-email">
                            Email address
                        </label>

                        <div className="input-wrapper">
                            <Mail size={18} />

                            <input
                                id="auth-email"
                                type="email"
                                name="email"
                                placeholder="Enter your email"
                                value={form.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="auth-password">
                            Password
                        </label>

                        <div className="input-wrapper">
                            <Lock size={18} />

                            <input
                                id="auth-password"
                                type="password"
                                name="password"
                                placeholder="Enter your password"
                                value={form.password}
                                onChange={handleChange}
                                minLength="8"
                                maxLength="72"
                                autoComplete={
                                    isRegister
                                        ? 'new-password'
                                        : 'current-password'
                                }
                                required
                            />
                        </div>
                    </div>

                    <button
                        className="auth-submit"
                        type="submit"
                        disabled={loading}
                    >
                        {loading
                            ? 'Please wait...'
                            : isRegister
                                ? 'Create Account'
                                : 'Sign In'}

                        {!loading && <ArrowRight size={18} />}
                    </button>

                </form>

                <div className="auth-switch">

                    {isRegister
                        ? 'Already have an account?'
                        : "Don't have an account?"}

                    <button
                        type="button"
                        onClick={() => {
                            setIsRegister(!isRegister);
                            setError('');
                            setMessage('');
                        }}
                    >
                        {isRegister ? 'Sign In' : 'Register'}
                    </button>

                </div>

                <div className="auth-footer">
                    <Leaf size={14} />
                    <span>
                        © 2026 TerraSync · Building a greener future
                    </span>
                </div>

            </section>

        </div>
    );
}

export default Auth;